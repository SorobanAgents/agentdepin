import {
  Contract,
  Networks,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";

export const SOROBAN_TESTNET_DEPLOYMENT = {
  repo: "agentdepin",
  network: "Stellar Testnet",
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: Networks.TESTNET,
  contractId: "CB52ZC6RL7ZVJSZSCANYVCK7T5LDU7C724GBYE3UIKZAGYFQQOGYNGCE",
  tokenAddress: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  wasmHashHex: "558c01bab41ef53b4572f68e40a26206378ea5e4f8f5aa0e0b7c855a60bab562",
  explorerUrl: "https://stellar.expert/explorer/testnet/contract/CB52ZC6RL7ZVJSZSCANYVCK7T5LDU7C724GBYE3UIKZAGYFQQOGYNGCE",
  verifiedTxs: {
  "registerTx": "bf12f01b8d6598d87599d429aa83c8db9287ee5c8cf8c39bd00da13756b7218e",
  "fundChannelTx": "29e7dcca9582842c34957d33b01aa2ec237bd6ba2612b5d84587986ab1b6c22a",
  "verifiedTickTx": "e8a45111bba2b55c7f7eb753d7e903b60aac2196f5d8a1079828c19abcf717ad",
  "settleStreamTx": "968c4bb624d31b631974b8f8ceb21a017c686287e0c7b735dc60c4447dce2cd9"
},
} as const;

export class SorobanModuleClient {
  public readonly server: rpc.Server;
  public readonly contract: Contract;
  public readonly networkPassphrase: string;

  constructor(
    contractId: string = SOROBAN_TESTNET_DEPLOYMENT.contractId,
    rpcUrl: string = SOROBAN_TESTNET_DEPLOYMENT.rpcUrl,
    networkPassphrase: string = SOROBAN_TESTNET_DEPLOYMENT.networkPassphrase
  ) {
    this.server = new rpc.Server(rpcUrl);
    this.contract = new Contract(contractId);
    this.networkPassphrase = networkPassphrase;
  }

  public buildCallOperation(method: string, ...args: xdr.ScVal[]): xdr.Operation {
    return this.contract.call(method, ...args);
  }

  public async simulateRead<T = unknown>(
    callerPublicKey: string,
    method: string,
    ...args: xdr.ScVal[]
  ): Promise<T> {
    const account = await this.server.getAccount(callerPublicKey);
    const tx = new TransactionBuilder(account, {
      fee: "100000",
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(this.contract.call(method, ...args))
      .setTimeout(30)
      .build();

    const sim = await this.server.simulateTransaction(tx);
    if (rpc.Api.isSimulationError(sim)) {
      throw new Error(`Soroban simulation failed for ${method}: ${sim.error}`);
    }
    const retval = sim.result?.retval;
    return (retval ? scValToNative(retval) : undefined) as T;
  }

  public static address(addr: string): xdr.ScVal {
    return nativeToScVal(addr, { type: "address" });
  }
}
