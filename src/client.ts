import {
  Connection,
  PublicKey,
  TransactionInstruction,
} from "@solana/web3.js";
import { AnchorProvider, Program, Wallet } from "@coral-xyz/anchor";
import { DEPEG_IDL } from "./idl";
import { PROGRAM_ID, USDC_MAINNET, USDC_DEVNET } from "./constants";
import * as pdas from "./pdas";
import * as accounts from "./accounts";
import { swapUsdcToStablecoin, swapStablecoinToUsdc, type SwapArgs } from "./instructions/swap";
import { stake, type StakeArgs } from "./instructions/stake";
import { claimRewards, type ClaimRewardsArgs } from "./instructions/claim";
import { unstake, type UnstakeArgs } from "./instructions/unstake";
import { buyBooster, type BuyBoosterArgs } from "./instructions/buyBooster";
import {
  deactivateExpiredBoost,
  type DeactivateExpiredBoostArgs,
} from "./instructions/keepers";
import {
  initializeUserPool,
  type InitializeUserPoolArgs,
} from "./instructions/initializePool";
import { parseDepegLogs, parseDepegLog, type DepegLogEvent } from "./logs";

export interface DepegClientOptions {
  connection: Connection;
  /** Optional wallet for `.rpc()` convenience helpers. If omitted, only
   *  instruction-building (`.ix.*`) and read methods work. */
  wallet?: Wallet;
  /** Override the program ID (defaults to mainnet/devnet shared ID). */
  programId?: PublicKey;
  /** USDC mint for swaps. Defaults to mainnet USDC. Use `USDC_DEVNET`
   *  for devnet testing. */
  usdcMint?: PublicKey;
}

/** Stub `Wallet` for read-only clients. Anchor's AnchorProvider requires
 *  a Wallet even when you only build instructions. This one throws on sign. */
class ReadOnlyWallet implements Wallet {
  publicKey = PublicKey.default;
  async signTransaction<T>(): Promise<T> { throw new Error("read-only wallet"); }
  async signAllTransactions<T>(): Promise<T[]> { throw new Error("read-only wallet"); }
  // anchor expects a `payer` field that satisfies Keypair shape; we never sign
  // so a never cast is fine for instruction-building.
  payer = undefined as unknown as never;
}

/** Top-level DEPEG client. Wraps an Anchor Program with the public IDL plus
 *  convenience methods for PDA derivation, account reads, instruction builders,
 *  and DEPEG_PROTOCOL log parsing. */
export class DepegClient {
  readonly connection: Connection;
  readonly programId: PublicKey;
  readonly usdcMint: PublicKey;
  readonly program: Program;

  /** PDA derivation helpers — re-exported from `./pdas`. */
  readonly pdas = pdas;

  constructor(opts: DepegClientOptions) {
    this.connection = opts.connection;
    this.programId = opts.programId ?? PROGRAM_ID;
    this.usdcMint = opts.usdcMint ?? USDC_MAINNET;
    const provider = new AnchorProvider(
      opts.connection,
      opts.wallet ?? new ReadOnlyWallet(),
      { commitment: "confirmed", preflightCommitment: "confirmed" },
    );
    // The IDL ships with the program address baked in, so we pass two-arg form.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.program = new Program(DEPEG_IDL as any, provider);
  }

  /* ----------------------------- account reads --------------------------- */

  fetchConfig         = (coinMint: PublicKey) =>
    accounts.fetchConfig(this.program, coinMint);
  fetchStakingPool    = (coinMint: PublicKey) =>
    accounts.fetchStakingPool(this.program, coinMint);
  fetchUserPoolState  = (coinMint: PublicKey, owner: PublicKey) =>
    accounts.fetchUserPoolState(this.program, coinMint, owner);
  fetchPosition       = (positionPda: PublicKey) =>
    accounts.fetchPosition(this.program, positionPda);
  fetchUserPositions  = (coinMint: PublicKey, owner: PublicKey) =>
    accounts.fetchUserPositions(this.program, this.connection, coinMint, owner);
  fetchAllPools       = () =>
    accounts.fetchAllPools(this.program, this.connection);

  /* ------------------------- instruction builders ------------------------ */

  readonly ix = {
    swapUsdcToStablecoin: (args: Omit<SwapArgs, "usdcMint"> & { usdcMint?: PublicKey; createAtaIfMissing?: boolean }) =>
      swapUsdcToStablecoin(this.program, { usdcMint: this.usdcMint, ...args }),

    swapStablecoinToUsdc: (args: Omit<SwapArgs, "usdcMint"> & { usdcMint?: PublicKey; createAtaIfMissing?: boolean }) =>
      swapStablecoinToUsdc(this.program, { usdcMint: this.usdcMint, ...args }),

    stake: (args: StakeArgs) => stake(this.program, args),

    claimRewards: (args: ClaimRewardsArgs) => claimRewards(this.program, args),

    unstake: (args: UnstakeArgs) => unstake(this.program, args),

    buyBooster: (args: BuyBoosterArgs) => buyBooster(this.program, args),

    /** Permissionless keeper: settle a user's expired boost across all their
     *  positions in this pool, then zero out `boost_bps`. */
    deactivateExpiredBoost: (args: DeactivateExpiredBoostArgs) =>
      deactivateExpiredBoost(this.program, args),

    /** Launch a new DEPEG pool wrapping a pump.fun coin. Builds the unsigned
     *  ix; PLATFORM_ADMIN must co-sign before submission (see DEPEG's
     *  co-sign endpoint, or supply the admin keypair on devnet). */
    initializeUserPool: (args: InitializeUserPoolArgs) =>
      initializeUserPool(this.program, args),
  };

  /* -------------------------- log parsing helpers ------------------------ */

  readonly logs = {
    parse: parseDepegLog,
    parseAll: parseDepegLogs,

    /** Subscribe to live DEPEG_PROTOCOL events via `connection.onLogs`.
     *  Returns the subscription ID — pass it to `connection.removeOnLogsListener`
     *  to unsubscribe. */
    subscribe: (
      onEvent: (event: DepegLogEvent, signature: string) => void,
      commitment: "processed" | "confirmed" | "finalized" = "confirmed",
    ): number => {
      return this.connection.onLogs(this.programId, ({ logs, signature, err }) => {
        if (err) return;
        for (const ev of parseDepegLogs(logs)) {
          onEvent(ev, signature);
        }
      }, commitment);
    },
  };
}
