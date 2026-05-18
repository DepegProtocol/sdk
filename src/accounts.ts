import { Connection, PublicKey, GetProgramAccountsFilter } from "@solana/web3.js";
import { Program } from "@coral-xyz/anchor";
import bs58 from "bs58";
import { PROGRAM_ID } from "./constants";
import { configPda, stakingPoolPda, userPoolStatePda } from "./pdas";
import type { Config, StakingPool, StakePosition, UserPoolState } from "./types";

/* Lazy lookup tables: account discriminator → name. We pull these from the
 * IDL at first call. */
function discriminatorByName(program: Program, name: string): Buffer {
  const acct = (program.idl.accounts ?? []).find((a) => a.name === name);
  if (!acct?.discriminator) {
    throw new Error(`account "${name}" missing discriminator in IDL`);
  }
  return Buffer.from(acct.discriminator);
}

/* -------------------------- Single-account reads ------------------------ */

export async function fetchConfig(program: Program, coinMint: PublicKey): Promise<Config | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (await (program.account as any).config.fetch(configPda(coinMint))) as Config;
  } catch {
    return null;
  }
}

export async function fetchStakingPool(
  program: Program,
  coinMint: PublicKey,
): Promise<StakingPool | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (await (program.account as any).stakingPool.fetch(stakingPoolPda(coinMint))) as StakingPool;
  } catch {
    return null;
  }
}

export async function fetchUserPoolState(
  program: Program,
  coinMint: PublicKey,
  owner: PublicKey,
): Promise<UserPoolState | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (await (program.account as any).userPoolState.fetch(userPoolStatePda(coinMint, owner))) as UserPoolState;
  } catch {
    return null;
  }
}

export async function fetchPosition(
  program: Program,
  positionPda: PublicKey,
): Promise<StakePosition | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (await (program.account as any).stakePosition.fetch(positionPda)) as StakePosition;
  } catch {
    return null;
  }
}

/* --------------------------- Bulk enumerations -------------------------- */

/** All `StakePosition` accounts owned by `owner` for `coinMint`. Uses memcmp
 *  filters against the position discriminator + the `owner` and `coin_mint`
 *  fields at fixed offsets in the account data. */
export async function fetchUserPositions(
  program: Program,
  connection: Connection,
  coinMint: PublicKey,
  owner: PublicKey,
): Promise<{ pubkey: PublicKey; data: StakePosition }[]> {
  const filters: GetProgramAccountsFilter[] = [
    { memcmp: { offset: 0, bytes: bs58.encode(discriminatorByName(program, "StakePosition")) } },
    { memcmp: { offset: 8, bytes: owner.toBase58() } },     // StakePosition.owner
    { memcmp: { offset: 40, bytes: coinMint.toBase58() } }, // StakePosition.coin_mint
  ];
  const accounts = await connection.getProgramAccounts(PROGRAM_ID, { filters });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const coder = (program.account as any).stakePosition.coder.accounts;
  return accounts.map((a) => ({
    pubkey: a.pubkey,
    data: coder.decode("StakePosition", a.account.data) as StakePosition,
  }));
}

/** Enumerate every DEPEG pool — returns the `Config` for each coin. */
export async function fetchAllPools(
  program: Program,
  connection: Connection,
): Promise<{ pubkey: PublicKey; data: Config }[]> {
  const filters: GetProgramAccountsFilter[] = [
    { memcmp: { offset: 0, bytes: bs58.encode(discriminatorByName(program, "Config")) } },
  ];
  const accounts = await connection.getProgramAccounts(PROGRAM_ID, { filters });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const coder = (program.account as any).config.coder.accounts;
  return accounts.map((a) => ({
    pubkey: a.pubkey,
    data: coder.decode("Config", a.account.data) as Config,
  }));
}
