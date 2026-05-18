import { PublicKey } from "@solana/web3.js";
import BN from "bn.js";

/* Decoded account shapes. Anchor returns these via `program.account.<name>.fetch`. */

export interface Config {
  admin: PublicKey;
  creator: PublicKey;
  coinMint: PublicKey;
  /** stablecoin mint (Token-2022, 6 decimals). IDL/on-chain name: `scoinMint`. */
  scoinMint: PublicKey;
  usdcMint: PublicKey;
  usdcVault: PublicKey;
  /** stablecoin vault. IDL/on-chain name: `scoinVault`. */
  scoinVault: PublicKey;
  paused: boolean;
  isPlatformPool: boolean;
  creatorBps: number;
  vaultBps: number;
  platformBps: number;
  treasuryBps: number;
  stakingBps: number;
  bump: number;
}

export interface StakingPool {
  coinMint: PublicKey;
  /** IDL/on-chain: `scoinMint`. */
  scoinMint: PublicKey;
  stakingVault: PublicKey;
  totalStakedAmount: BN;
  totalEffectiveStake: BN;
  /** MasterChef-style accumulator, ×1e12 fixed-point. */
  accRewardsPerStake: BN;
  bump: number;
}

export interface StakePosition {
  owner: PublicKey;
  coinMint: PublicKey;
  positionId: BN;
  /** Staked stablecoin amount (6 decimals raw u64). */
  amount: BN;
  /** Anchor decodes the enum as a single-property object, e.g. `{ oneMonth: {} }`. */
  lockPeriod: AnchorEnum;
  /** BASE effective stake: amount × lockPeriodBoost / 10000 (booster applied dynamically). */
  effectiveStake: BN;
  /** Unix timestamp. */
  lockedUntil: BN;
  rewardDebt: BN;
  bump: number;
}

export interface UserPoolState {
  owner: PublicKey;
  coinMint: PublicKey;
  positionCount: number;
  /** 0 = no active booster (treat as 10_000 in pending-rewards math). */
  boostBps: number;
  /** Unix timestamp. */
  boostExpiresAt: BN;
  bump: number;
}

/** Anchor encodes Rust enums as single-property objects:
 *  `LockPeriod::OneMonth` → `{ oneMonth: {} }`. */
export type AnchorEnum = Record<string, Record<string, never>>;
