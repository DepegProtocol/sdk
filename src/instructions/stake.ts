import { PublicKey, SystemProgram, TransactionInstruction } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { Program } from "@coral-xyz/anchor";
import BN from "bn.js";
import {
  configPda,
  stablecoinMintPda,
  stakingPoolPda,
  stakingVaultPda,
  userPoolStatePda,
  positionPda,
} from "../pdas";
import { LockPeriod } from "../constants";

export interface StakeArgs {
  owner: PublicKey;
  coinMint: PublicKey;
  /** Caller-chosen ID, must be unique among the user's existing positions in this pool. */
  positionId: BN | bigint | number;
  /** Raw stablecoin amount (6 decimals). Must be ≥ MIN_STAKE_AMOUNT (1_000_000). */
  amount: BN | bigint | number;
  lockPeriod: LockPeriod;
}

/** Build a `stake` instruction. Returns a single ix — the staking vault is
 *  pre-existing per-pool, no ATA prelude needed. */
export async function stake(program: Program, args: StakeArgs): Promise<TransactionInstruction> {
  const stablecoinMint = stablecoinMintPda(args.coinMint);
  const ownerStablecoinAta = getAssociatedTokenAddressSync(
    stablecoinMint, args.owner, false, TOKEN_PROGRAM_ID,
  );

  return program.methods
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .stake(toBN(args.positionId) as any, toBN(args.amount) as any, lockPeriodEnum(args.lockPeriod) as any)
    .accounts({
      owner: args.owner,
      coinMint: args.coinMint,
      config: configPda(args.coinMint),
      scoinMint: stablecoinMint,
      ownerScoinAta: ownerStablecoinAta,
      stakingPool: stakingPoolPda(args.coinMint),
      stakingVault: stakingVaultPda(args.coinMint),
      userPoolState: userPoolStatePda(args.coinMint, args.owner),
      position: positionPda(args.coinMint, args.owner, args.positionId),
      scoinTokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .instruction();
}

/** Translate the `LockPeriod` enum into Anchor's single-property object form. */
export function lockPeriodEnum(lp: LockPeriod): Record<string, Record<string, never>> {
  const variants: Record<LockPeriod, string> = {
    [LockPeriod.OneDay]: "oneDay",
    [LockPeriod.ThreeDays]: "threeDays",
    [LockPeriod.OneWeek]: "oneWeek",
    [LockPeriod.TwoWeeks]: "twoWeeks",
    [LockPeriod.OneMonth]: "oneMonth",
    [LockPeriod.ThreeMonths]: "threeMonths",
    [LockPeriod.SixMonths]: "sixMonths",
    [LockPeriod.OneYear]: "oneYear",
  };
  return { [variants[lp]]: {} };
}

function toBN(v: BN | bigint | number): BN {
  return v instanceof BN ? v : new BN(v.toString());
}
