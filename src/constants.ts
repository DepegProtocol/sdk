import { PublicKey } from "@solana/web3.js";

/** DEPEG program ID — same on mainnet and devnet. */
export const PROGRAM_ID = new PublicKey("Be3rdwxjwhoYFvRwm7j8jGKPctgHz2btsuoQSqWvvJzj");

/** Platform admin / co-signer for pool launches and protocol operations. */
export const PLATFORM_ADMIN = new PublicKey("6DVXdb2KGTSERvLaJ732tEaGjp7H32k4tYYH6zd6ECuN");

/** Metaplex Token Metadata program — used for stablecoin metadata at launch. */
export const METAPLEX_METADATA_PROGRAM = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");

/** USDC mint on mainnet-beta. */
export const USDC_MAINNET = new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
/** USDC mint on devnet. */
export const USDC_DEVNET = new PublicKey("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");

/** Minimum USDC seed when launching a new pool (raw, 6 decimals → 5 USDC). */
export const MIN_SEED_USDC = 5_000_000n;
/** Minimum vault_bps / staking_bps when launching (or updating) a pool. */
export const MIN_VAULT_BPS = 500;
export const MIN_STAKING_BPS = 500;

/** Reward accumulator fixed-point scale (×1e12). */
export const REWARDS_SCALE = 1_000_000_000_000n;
/** BPS denominator. 10000 bps = 100%. */
export const BPS_DENOM = 10_000n;

/** Minimum stake = 1 stablecoin (6 decimals). */
export const MIN_STAKE_AMOUNT = 1_000_000n;
/** A user can hold up to 4 simultaneous positions in a single pool. */
export const MAX_POSITIONS_PER_USER_PER_COIN = 4;

/** Booster duration: 7 days. */
export const BOOSTER_DURATION_SEC = 604_800;

/** Lock period enum — index matches on-chain `LockPeriod` repr(u8). */
export enum LockPeriod {
  OneDay = 0,
  ThreeDays = 1,
  OneWeek = 2,
  TwoWeeks = 3,
  OneMonth = 4,
  ThreeMonths = 5,
  SixMonths = 6,
  OneYear = 7,
}

/** Human-readable name per LockPeriod. */
export const LOCK_PERIOD_NAMES: Record<LockPeriod, string> = {
  [LockPeriod.OneDay]: "1 day",
  [LockPeriod.ThreeDays]: "3 days",
  [LockPeriod.OneWeek]: "7 days",
  [LockPeriod.TwoWeeks]: "14 days",
  [LockPeriod.OneMonth]: "30 days",
  [LockPeriod.ThreeMonths]: "90 days",
  [LockPeriod.SixMonths]: "180 days",
  [LockPeriod.OneYear]: "365 days",
};

/** Lock duration in seconds. */
export const LOCK_PERIOD_SECONDS: Record<LockPeriod, number> = {
  [LockPeriod.OneDay]: 86_400,
  [LockPeriod.ThreeDays]: 259_200,
  [LockPeriod.OneWeek]: 604_800,
  [LockPeriod.TwoWeeks]: 1_209_600,
  [LockPeriod.OneMonth]: 2_592_000,
  [LockPeriod.ThreeMonths]: 7_776_000,
  [LockPeriod.SixMonths]: 15_552_000,
  [LockPeriod.OneYear]: 31_536_000,
};

/** Reward boost in bps per LockPeriod. boost = round(days^1.5 × 10000). */
export const LOCK_PERIOD_BOOST_BPS: Record<LockPeriod, number> = {
  [LockPeriod.OneDay]: 10_000,
  [LockPeriod.ThreeDays]: 51_962,
  [LockPeriod.OneWeek]: 185_203,
  [LockPeriod.TwoWeeks]: 523_832,
  [LockPeriod.OneMonth]: 1_643_168,
  [LockPeriod.ThreeMonths]: 8_538_150,
  [LockPeriod.SixMonths]: 24_150_362,
  [LockPeriod.OneYear]: 69_747_419,
};

/** Booster tier definitions, indexed by tier id (0..5). */
export interface BoosterTierDef {
  /** Reward multiplier in bps (e.g. 12500 = 1.25×). */
  boostBps: number;
  /** Price in lamports (e.g. 50_000_000 = 0.05 SOL). */
  priceLamports: bigint;
}

export const BOOSTER_TIERS: readonly BoosterTierDef[] = [
  { boostBps: 12_500, priceLamports: 50_000_000n },   // 1.25× — 0.05  SOL
  { boostBps: 15_000, priceLamports: 90_000_000n },   // 1.5×  — 0.09  SOL — 10% off
  { boostBps: 17_500, priceLamports: 127_500_000n },  // 1.75× — 0.1275 SOL — 15% off
  { boostBps: 20_000, priceLamports: 160_000_000n },  // 2×    — 0.16  SOL — 20% off
  { boostBps: 25_000, priceLamports: 225_000_000n },  // 2.5×  — 0.225 SOL — 25% off
  { boostBps: 30_000, priceLamports: 280_000_000n },  // 3×    — 0.28  SOL — 30% off
] as const;
