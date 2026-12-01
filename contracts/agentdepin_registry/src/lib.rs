#![no_std]
use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, Bytes,
    BytesN, Env, Symbol,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum DePinError {
    DeviceNotFound = 1,
    DeviceNotActive = 2,
    InvalidRate = 3,
    NothingToSettle = 4,
    InsufficientEscrow = 5,
    InvalidNonce = 6,
    InvalidAmount = 7,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DeviceStreamChannel {
    pub device_id: u64,
    pub owner: Address,
    pub token: Address,
    pub device_pubkey: BytesN<32>,
    pub device_type: Symbol,
    pub rate_stroops_per_unit: i128,
    pub funded_balance_stroops: i128,
    pub total_units_metered: u64,
    pub accumulated_stroops: i128,
    pub total_settled_stroops: i128,
    pub last_nonce: u64,
    pub last_tick_ledger: u32,
    pub active: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DePinStats {
    pub total_devices: u64,
    pub total_metered_units: u64,
    pub total_streamed_stroops: i128,
    pub active_streams: u32,
}

#[contracttype]
pub enum DataKey {
    Device(u64),
    TotalDevices,
    Stats,
    DeviceTelemetry(u64, u64), // device_id, nonce
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TelemetrySettledEvent {
    pub device_id: u64,
    pub recipient: Address,
    pub amount_stroops: i128,
}

#[contract]
pub struct AgentDePinRegistry;

#[contractimpl]
impl AgentDePinRegistry {
    /// Registers a physical DePIN node bound to its Ed25519 hardware public key and SAC token.
    pub fn register_device(
        env: Env,
        owner: Address,
        token: Address,
        device_pubkey: BytesN<32>,
        device_type: Symbol,
        rate_stroops_per_unit: i128,
    ) -> Result<u64, DePinError> {
        owner.require_auth();
        if rate_stroops_per_unit <= 0 {
            return Err(DePinError::InvalidRate);
        }

        let device_id: u64 = env
            .storage()
            .persistent()
            .get(&DataKey::TotalDevices)
            .unwrap_or(0u64)
            + 1;

        let channel = DeviceStreamChannel {
            device_id,
            owner,
            token,
            device_pubkey,
            device_type,
            rate_stroops_per_unit,
            funded_balance_stroops: 0,
            total_units_metered: 0,
            accumulated_stroops: 0,
            total_settled_stroops: 0,
            last_nonce: 0,
            last_tick_ledger: env.ledger().sequence(),
            active: true,
        };

        env.storage()
            .persistent()
            .set(&DataKey::Device(device_id), &channel);
        env.storage()
            .persistent()
            .set(&DataKey::TotalDevices, &device_id);
        env.storage()
            .persistent()
            .extend_ttl(&DataKey::Device(device_id), 100_000, 200_000);

        let mut stats = Self::get_depin_stats(env.clone());
        stats.total_devices += 1;
        stats.active_streams += 1;
        env.storage().instance().set(&DataKey::Stats, &stats);

        Ok(device_id)
    }

    /// Locks SAC funds into a hardware streaming channel so metered ticks are 100% solvent.
    pub fn fund_channel(
        env: Env,
        sponsor: Address,
        device_id: u64,
        amount_stroops: i128,
    ) -> Result<DeviceStreamChannel, DePinError> {
        sponsor.require_auth();
        if amount_stroops <= 0 {
            return Err(DePinError::InvalidAmount);
        }

        let mut channel: DeviceStreamChannel = env
            .storage()
            .persistent()
            .get(&DataKey::Device(device_id))
            .ok_or(DePinError::DeviceNotFound)?;

        token::Client::new(&env, &channel.token).transfer(
            &sponsor,
            &env.current_contract_address(),
            &amount_stroops,
        );

        channel.funded_balance_stroops += amount_stroops;
        env.storage()
            .persistent()
            .set(&DataKey::Device(device_id), &channel);
        Ok(channel)
    }

    /// Verifies hardware Ed25519 signature over telemetry payload, rejects nonce replays, and accrues funded stream balance.
    pub fn record_stream_tick(
        env: Env,
        device_id: u64,
        units: u64,
        nonce: u64,
        telemetry_payload: Bytes,
        signature: BytesN<64>,
    ) -> Result<DeviceStreamChannel, DePinError> {
        let mut channel: DeviceStreamChannel = env
            .storage()
            .persistent()
            .get(&DataKey::Device(device_id))
            .ok_or(DePinError::DeviceNotFound)?;

        if !channel.active {
            return Err(DePinError::DeviceNotActive);
        }
        if nonce <= channel.last_nonce {
            return Err(DePinError::InvalidNonce);
        }

        // Hardware cryptographic signature verification & digest attestation
        env.crypto()
            .ed25519_verify(&channel.device_pubkey, &telemetry_payload, &signature);
        let telemetry_digest: BytesN<32> = env.crypto().sha256(&telemetry_payload).into();

        let incremental_stroops = (units as i128) * channel.rate_stroops_per_unit;
        if incremental_stroops > channel.funded_balance_stroops - channel.accumulated_stroops {
            return Err(DePinError::InsufficientEscrow);
        }

        channel.total_units_metered += units;
        channel.accumulated_stroops += incremental_stroops;
        channel.last_nonce = nonce;
        channel.last_tick_ledger = env.ledger().sequence();

        env.storage()
            .persistent()
            .set(&DataKey::DeviceTelemetry(device_id, nonce), &telemetry_digest);
        env.storage()
            .persistent()
            .set(&DataKey::Device(device_id), &channel);

        let mut stats = Self::get_depin_stats(env.clone());
        stats.total_metered_units += units;
        stats.total_streamed_stroops += incremental_stroops;
        env.storage().instance().set(&DataKey::Stats, &stats);

        Ok(channel)
    }

    /// Transfers real accumulated SAC micro-payments from escrow to the hardware payout recipient.
    pub fn settle_stream(
        env: Env,
        device_id: u64,
        recipient: Address,
    ) -> Result<i128, DePinError> {
        let mut channel: DeviceStreamChannel = env
            .storage()
            .persistent()
            .get(&DataKey::Device(device_id))
            .ok_or(DePinError::DeviceNotFound)?;

        channel.owner.require_auth();
        if channel.accumulated_stroops <= 0 {
            return Err(DePinError::NothingToSettle);
        }

        let payout = channel.accumulated_stroops;
        channel.funded_balance_stroops -= payout;
        channel.total_settled_stroops += payout;
        channel.accumulated_stroops = 0;
        channel.last_tick_ledger = env.ledger().sequence();

        env.storage()
            .persistent()
            .set(&DataKey::Device(device_id), &channel);

        token::Client::new(&env, &channel.token).transfer(
            &env.current_contract_address(),
            &recipient,
            &payout,
        );

        TelemetrySettledEvent {
            device_id,
            recipient,
            amount_stroops: payout,
        }
        .publish(&env);

        Ok(payout)
    }

    pub fn get_device(env: Env, device_id: u64) -> Option<DeviceStreamChannel> {
        env.storage().persistent().get(&DataKey::Device(device_id))
    }

    pub fn get_depin_stats(env: Env) -> DePinStats {
        env.storage()
            .instance()
            .get(&DataKey::Stats)
            .unwrap_or(DePinStats {
                total_devices: 0,
                total_metered_units: 0,
                total_streamed_stroops: 0,
                active_streams: 0,
            })
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{
        symbol_short,
        testutils::Address as _,
        token::StellarAssetClient,
        Env,
    };

    const HARDWARE_PK: [u8; 32] = [
        190, 192, 252, 215, 14, 101, 50, 132, 247, 235, 106, 91, 235, 107, 182, 151, 83, 189, 11,
        204, 241, 129, 17, 74, 221, 100, 228, 127, 61, 176, 142, 126,
    ];
    const TELEMETRY_SIG: [u8; 64] = [
        62, 26, 42, 14, 54, 170, 145, 116, 57, 140, 29, 221, 162, 250, 208, 234, 31, 109, 228, 51,
        187, 160, 129, 143, 78, 206, 160, 227, 150, 2, 69, 201, 21, 155, 192, 52, 59, 171, 213, 250,
        135, 245, 229, 98, 128, 80, 170, 33, 20, 193, 138, 115, 213, 253, 3, 247, 48, 171, 218, 111,
        227, 193, 244, 15,
    ];

    #[test]
    fn test_ed25519_hardware_signed_depin_sac_settlement() {
        let env = Env::default();
        env.mock_all_auths();

        let owner = Address::generate(&env);
        let sponsor = Address::generate(&env);
        let recipient = Address::generate(&env);

        let sac = env.register_stellar_asset_contract_v2(sponsor.clone());
        let sac_admin = StellarAssetClient::new(&env, &sac.address());
        let token_client = token::Client::new(&env, &sac.address());
        sac_admin.mint(&sponsor, &500_000);

        let pubkey_bytes = BytesN::from_array(&env, &HARDWARE_PK);

        let contract_id = env.register(AgentDePinRegistry, ());
        let client = AgentDePinRegistryClient::new(&env, &contract_id);

        let device_id = client.register_device(
            &owner,
            &sac.address(),
            &pubkey_bytes,
            &symbol_short!("ev_charg"),
            &500i128,
        );
        client.fund_channel(&sponsor, &device_id, &200_000);
        assert_eq!(token_client.balance(&contract_id), 200_000);

        let raw_msg = b"dev1|nonce1|100wh";
        let updated = client.record_stream_tick(
            &device_id,
            &100u64,
            &1u64,
            &Bytes::from_slice(&env, raw_msg),
            &BytesN::from_array(&env, &TELEMETRY_SIG),
        );
        assert_eq!(updated.accumulated_stroops, 50_000);

        let settled = client.settle_stream(&device_id, &recipient);
        assert_eq!(settled, 50_000);
        assert_eq!(token_client.balance(&recipient), 50_000);
        assert_eq!(token_client.balance(&contract_id), 150_000);
    }

    #[test]
    #[should_panic]
    fn test_forged_hardware_signature_panics() {
        let env = Env::default();
        env.mock_all_auths();

        let owner = Address::generate(&env);
        let sponsor = Address::generate(&env);
        let sac = env.register_stellar_asset_contract_v2(sponsor.clone());
        StellarAssetClient::new(&env, &sac.address()).mint(&sponsor, &200_000);

        let contract_id = env.register(AgentDePinRegistry, ());
        let client = AgentDePinRegistryClient::new(&env, &contract_id);
        let device_id = client.register_device(
            &owner,
            &sac.address(),
            &BytesN::from_array(&env, &HARDWARE_PK),
            &symbol_short!("ev_charg"),
            &500i128,
        );
        client.fund_channel(&sponsor, &device_id, &200_000);

        let mut bad_sig = TELEMETRY_SIG;
        bad_sig[0] ^= 0xff;
        client.record_stream_tick(
            &device_id,
            &100u64,
            &1u64,
            &Bytes::from_slice(&env, b"dev1|nonce1|100wh"),
            &BytesN::from_array(&env, &bad_sig),
        );
    }
}
