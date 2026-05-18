/* @depeg/sdk — public DEPEG protocol client. */

export { DepegClient, type DepegClientOptions } from "./client";

// Re-export individual helpers for callers who want to build txs directly.
export * from "./constants";
export * from "./pdas";
export * from "./types";
export * from "./logs";

export {
  swapUsdcToStablecoin,
  swapStablecoinToUsdc,
  type SwapArgs,
} from "./instructions/swap";
export { stake, lockPeriodEnum, type StakeArgs } from "./instructions/stake";
export { claimRewards, type ClaimRewardsArgs } from "./instructions/claim";
export { unstake, type UnstakeArgs } from "./instructions/unstake";
export { buyBooster, type BuyBoosterArgs } from "./instructions/buyBooster";
export {
  deactivateExpiredBoost,
  type DeactivateExpiredBoostArgs,
} from "./instructions/keepers";
export {
  initializeUserPool,
  type InitializeUserPoolArgs,
} from "./instructions/initializePool";

export {
  fetchConfig,
  fetchStakingPool,
  fetchPosition,
  fetchUserPoolState,
  fetchUserPositions,
  fetchAllPools,
} from "./accounts";

export { DEPEG_IDL } from "./idl";
