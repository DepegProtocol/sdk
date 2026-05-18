/* DEPEG_PROTOCOL on-chain log parser. Every successful instruction emits
   `Program log: DEPEG_PROTOCOL [depeg::<ix_name>] <body>` — this module
   regex-extracts those lines into a typed event shape. */

/** Regex applied to each line of `getTransaction(...).meta.logMessages`. */
export const DEPEG_LOG_PATTERN =
  /^Program log: DEPEG_PROTOCOL \[depeg::([a-z_]+)\] (.+)$/;

export interface DepegLogEvent {
  /** Instruction name, e.g. `stake`, `swap_usdc_to_stablecoin`, `buy_booster`. */
  ixName: string;
  /** Human-readable body — amounts pre-formatted as decimal strings, pubkeys in base58. */
  body: string;
  /** Source log line (full `Program log: ...` text). */
  raw: string;
}

/** Parse a single log line. Returns `null` if it's not a DEPEG_PROTOCOL log. */
export function parseDepegLog(line: string): DepegLogEvent | null {
  const m = line.match(DEPEG_LOG_PATTERN);
  if (!m) return null;
  return { ixName: m[1], body: m[2], raw: line };
}

/** Filter `logMessages` to the DEPEG_PROTOCOL events only. */
export function parseDepegLogs(lines: readonly string[]): DepegLogEvent[] {
  const out: DepegLogEvent[] = [];
  for (const line of lines) {
    const ev = parseDepegLog(line);
    if (ev) out.push(ev);
  }
  return out;
}

/** Convenience type-guard predicates for filtering events by ix name. */
export const isStake          = (e: DepegLogEvent) => e.ixName === "stake";
export const isUnstake        = (e: DepegLogEvent) => e.ixName === "unstake";
export const isClaimRewards   = (e: DepegLogEvent) => e.ixName === "claim_rewards";
export const isBuyBooster     = (e: DepegLogEvent) => e.ixName === "buy_booster";
export const isSwapUsdcIn     = (e: DepegLogEvent) => e.ixName === "swap_usdc_to_stablecoin";
export const isSwapStablecoinIn = (e: DepegLogEvent) => e.ixName === "swap_stablecoin_to_usdc";
