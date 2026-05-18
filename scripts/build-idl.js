#!/usr/bin/env node
/* Builds the SDK's IDL JSON from the project's compiled Anchor IDL.
   Selects the instructions, accounts, events, and types that this SDK
   supports and writes them to src/idl.json. Run from the SDK package root. */

const fs = require("fs");
const path = require("path");

const SOURCE = path.resolve(__dirname, "../../target/idl/scape_stable.json");
const DEST   = path.resolve(__dirname, "../src/idl.json");

const IXS = new Set([
  "swap_usdc_to_scoin",
  "swap_scoin_to_usdc",
  "stake",
  "claim_rewards",
  "unstake",
  "buy_booster",
  "deactivate_expired_boost",
  "sweep_pump_creator",
  "collect_and_distribute_creator_fees",
  "collect_amm_creator_fees",
  "initialize_user_pool",
  "inject_yield",
  "record_buyback_and_burn",
  "seed_platform_from_treasury",
]);

const ACCOUNTS = new Set([
  "Config",
  "StakingPool",
  "StakePosition",
  "UserPoolState",
]);

const EVENTS = new Set([
  "Staked",
  "Unstaked",
  "RewardsClaimed",
  "BoosterPurchased",
  "BoosterDeactivated",
  "CreatorFeesCollected",
  "AmmCreatorFeesCollected",
  "BuybackBurned",
  "BuybackInitiated",
  "YieldInjected",
]);

const TYPES = new Set([...ACCOUNTS, ...EVENTS, "LockPeriod"]);

const idl = JSON.parse(fs.readFileSync(SOURCE, "utf8"));

const out = {
  address: idl.address,
  metadata: {
    name: "depeg",
    version: idl.metadata?.version ?? "0.1.0",
    spec: idl.metadata?.spec ?? "0.1.0",
    description: "DEPEG protocol IDL.",
  },
  instructions: idl.instructions.filter((i) => IXS.has(i.name)),
  accounts:     idl.accounts.filter((a) => ACCOUNTS.has(a.name)),
  events:       (idl.events ?? []).filter((e) => EVENTS.has(e.name)),
  types:        (idl.types ?? []).filter((t) => TYPES.has(t.name)),
  errors:       idl.errors ?? [],
};

fs.writeFileSync(DEST, JSON.stringify(out, null, 2));

console.log("wrote " + DEST);
console.log("  instructions:", out.instructions.length);
console.log("  accounts:    ", out.accounts.length);
console.log("  events:      ", out.events.length);
console.log("  types:       ", out.types.length);
