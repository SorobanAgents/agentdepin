#![no_std]
use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, symbol_short, Address, BytesN, Env, Symbol,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum DePinError {
    DeviceNotFound = 1,
    DeviceNotActive = 2,
    Unauthorized = 3,
    InvalidRate = 4,
    NothingToSettle = 5,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DeviceStreamChannel {
    pub device_id: u64,
    pub owner: Address,
    pub device_type: Symbol,
    pub rate_stroops_per_unit: i128,
    pub total_units_metered: u64,
    pub accumulated_stroops: i128,
    pub total_settled_stroops: i128,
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
    DeviceTelemetry(u64, u32), // device_id, ledger
}

#[contract]
pub struct AgentDePinRegistry;

#[contractimpl]
impl AgentDePinRegistry {
    /// Registers a physical DePIN hardware device (EV charger, solar inverter, weather node, smart meter)
    pub fn register_device(
        env: Env,
        owner: Address,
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

        let current_ledger = env.ledger().sequence();
        let channel = DeviceStreamChannel {
            device_id,
            owner: owner.clone(),
            device_type,
            rate_stroops_per_unit,
            total_units_metered: 0,
            accumulated_stroops: 0,
            total_settled_stroops: 0,
            last_tick_ledger: current_ledger,
            active: true,
        };

        env.storage()
            .persistent()
            .set(&DataKey::Device(device_id), &channel);
        env.storage()
            .persistent()
            .set(&DataKey::TotalDevices, &device_id);

        // Update overall DePIN fleet statistics
        let mut stats: DePinStats = env
            .storage()
            .instance()
            .get(&DataKey::Stats)
            .unwrap_or(DePinStats {
                total_devices: 0,
                total_metered_units: 0,
                total_streamed_stroops: 0,
                active_streams: 0,
            });
        stats.total_devices += 1;
        stats.active_streams += 1;
        env.storage().instance().set(&DataKey::Stats, &stats);

        // Extend TTL
        env.storage().persistent().extend_ttl(
            &DataKey::Device(device_id),
            100_000,
            200_000,
        );

        Ok(device_id)
    }

    /// Records high-frequency streaming telemetry ticks from hardware sensor (e.g. watts, seconds, air quality)
    pub fn record_stream_tick(
        env: Env,
        device_id: u64,
        units: u64,
        telemetry_hash: BytesN<32>,
    ) -> Result<DeviceStreamChannel, DePinError> {
        let mut channel: DeviceStreamChannel = env
            .storage()
            .persistent()
            .get(&DataKey::Device(device_id))
            .ok_or(DePinError::DeviceNotFound)?;

        channel.owner.require_auth();

        if !channel.active {
            return Err(DePinError::DeviceNotActive);
        }

        let incremental_stroops = (units as i128) * channel.rate_stroops_per_unit;
        channel.total_units_metered += units;
        channel.accumulated_stroops += incremental_stroops;
        let current_ledger = env.ledger().sequence();
        channel.last_tick_ledger = current_ledger;

        // Store telemetry hash attestation
        env.storage().persistent().set(
            &DataKey::DeviceTelemetry(device_id, current_ledger),
            &telemetry_hash,
        );

        env.storage()
            .persistent()
            .set(&DataKey::Device(device_id), &channel);

        // Update Fleet Stats
        let mut stats: DePinStats = env
            .storage()
            .instance()
            .get(&DataKey::Stats)
            .unwrap_or(DePinStats {
                total_devices: 1,
                total_metered_units: 0,
                total_streamed_stroops: 0,
                active_streams: 1,
            });
        stats.total_metered_units += units;
        stats.total_streamed_stroops += incremental_stroops;
        env.storage().instance().set(&DataKey::Stats, &stats);

        Ok(channel)
    }

    /// Settles accumulated micro-payments to recipient payout address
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

        let amount_to_settle = channel.accumulated_stroops;
        channel.total_settled_stroops += amount_to_settle;
        channel.accumulated_stroops = 0;
        channel.last_tick_ledger = env.ledger().sequence();

        env.storage()
            .persistent()
            .set(&DataKey::Device(device_id), &channel);

        Ok(amount_to_settle)
    }

    /// Queries a registered DePIN hardware device channel
    pub fn get_device(env: Env, device_id: u64) -> Option<DeviceStreamChannel> {
        env.storage().persistent().get(&DataKey::Device(device_id))
    }

    /// Queries global DePIN network statistics
    pub fn get_depin_stats(env: Env) -> DePinStats {
        env.storage().instance().get(&DataKey::Stats).unwrap_or(DePinStats {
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
    use soroban_sdk::{testutils::Address as _, Env};

    #[test]
    fn test_depin_device_lifecycle() {
        let env = Env::default();
        env.mock_all_auths();

        let contract_id = env.register(AgentDePinRegistry, ());
        let client = AgentDePinRegistryClient::new(&env, &contract_id);

        let owner = Address::generate(&env);
        let recipient = Address::generate(&env);

        // 1. Register EV Charging station: 500 stroops (0.00005 XLM) per watt-hour
        let device_type = symbol_short!("ev_charg");
        let rate_stroops = 500i128;
        let device_id = client.register_device(&owner, &device_type, &rate_stroops);
        assert_eq!(device_id, 1);

        let dev = client.get_device(&device_id).unwrap();
        assert_eq!(dev.owner, owner);
        assert_eq!(dev.rate_stroops_per_unit, 500);
        assert_eq!(dev.accumulated_stroops, 0);

        // 2. Record high-frequency telemetry tick: 100 watt-hours consumed
        let telemetry_hash = BytesN::from_array(&env, &[7u8; 32]);
        let updated_dev = client.record_stream_tick(&device_id, &100u64, &telemetry_hash);
        assert_eq!(updated_dev.total_units_metered, 100);
        assert_eq!(updated_dev.accumulated_stroops, 50_000); // 100 * 500

        // 3. Settle accumulated streaming payments
        let settled_stroops = client.settle_stream(&device_id, &recipient);
        assert_eq!(settled_stroops, 50_000);

        let post_settle_dev = client.get_device(&device_id).unwrap();
        assert_eq!(post_settle_dev.accumulated_stroops, 0);
        assert_eq!(post_settle_dev.total_settled_stroops, 50_000);

        // 4. Verify global DePIN stats
        let stats = client.get_depin_stats();
        assert_eq!(stats.total_devices, 1);
        assert_eq!(stats.total_metered_units, 100);
        assert_eq!(stats.total_streamed_stroops, 50_000);
    }
}
