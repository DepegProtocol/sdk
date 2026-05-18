import { PublicKey } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from "@solana/spl-token";
import BN from "bn.js";
import { PROGRAM_ID } from "./constants";

const seed = (s: string) => Buffer.from(s);

function programPda(seeds: (Buffer | Uint8Array)[], programId = PROGRAM_ID): PublicKey {
  return PublicKey.findProgramAddressSync(seeds, programId)[0];
}

/* ------------------------------- Per-coin ------------------------------- */

/** Per-coin config PDA: `[b"config", coin_mint]`. */
export const configPda = (coinMint: PublicKey): PublicKey =>
  programPda([seed("config"), coinMint.toBuffer()]);

/** Per-coin stablecoin mint PDA (Token-2022, 6 decimals).
 *  On-chain seed is `[b"scoin_mint", coin_mint]` for legacy reasons. */
export const stablecoinMintPda = (coinMint: PublicKey): PublicKey =>
  programPda([seed("scoin_mint"), coinMint.toBuffer()]);

/** Per-coin staking pool PDA: `[b"staking_pool", coin_mint]`. */
export const stakingPoolPda = (coinMint: PublicKey): PublicKey =>
  programPda([seed("staking_pool"), coinMint.toBuffer()]);

/** Per-coin staking vault PDA (Token-2022 account, holds staked stablecoin). */
export const stakingVaultPda = (coinMint: PublicKey): PublicKey =>
  programPda([seed("staking_vault"), coinMint.toBuffer()]);

/** Per-coin buyback vault (system PDA holding SOL from booster purchases). */
export const buybackVaultPda = (coinMint: PublicKey): PublicKey =>
  programPda([seed("buyback_vault"), coinMint.toBuffer()]);

/** Per-coin pump_creator PDA — receives pump.fun creator fees. */
export const pumpCreatorPda = (coinMint: PublicKey): PublicKey =>
  programPda([seed("pump_creator"), coinMint.toBuffer()]);

/** Per-coin USDC vault (ATA owned by `config`). */
export const usdcVaultAta = (coinMint: PublicKey, usdcMint: PublicKey): PublicKey =>
  getAssociatedTokenAddressSync(usdcMint, configPda(coinMint), true, TOKEN_PROGRAM_ID);

/** Per-coin stablecoin vault (ATA owned by `config`, Token-2022). */
export const stablecoinVaultAta = (coinMint: PublicKey): PublicKey =>
  getAssociatedTokenAddressSync(
    stablecoinMintPda(coinMint),
    configPda(coinMint),
    true,
    TOKEN_PROGRAM_ID,
  );

/** Singleton global state PDA: `[b"global"]`. */
export const globalStatePda = (): PublicKey =>
  programPda([seed("global")]);

/** Metaplex metadata PDA for any mint: `[b"metadata", METADATA_PROGRAM, mint]`. */
export const metaplexMetadataPda = (
  mint: PublicKey,
  metadataProgram: PublicKey,
): PublicKey => PublicKey.findProgramAddressSync(
  [seed("metadata"), metadataProgram.toBuffer(), mint.toBuffer()],
  metadataProgram,
)[0];

/* ------------------------------- Per-user ------------------------------- */

/** Per-(user, coin) state PDA: `[b"user_pool_state", coin_mint, owner]`. */
export const userPoolStatePda = (coinMint: PublicKey, owner: PublicKey): PublicKey =>
  programPda([seed("user_pool_state"), coinMint.toBuffer(), owner.toBuffer()]);

/** Per-position PDA: `[b"position", coin_mint, owner, position_id_le_u64]`. */
export const positionPda = (
  coinMint: PublicKey,
  owner: PublicKey,
  positionId: BN | bigint | number,
): PublicKey => {
  const idBuf = Buffer.alloc(8);
  const idBn = positionId instanceof BN ? positionId : new BN(positionId.toString());
  idBn.toArrayLike(Buffer, "le", 8).copy(idBuf);
  return programPda([seed("position"), coinMint.toBuffer(), owner.toBuffer(), idBuf]);
};
