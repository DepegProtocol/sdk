import {
  PublicKey,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { Program } from "@coral-xyz/anchor";
import BN from "bn.js";
import {
  METAPLEX_METADATA_PROGRAM,
  MIN_SEED_USDC,
  MIN_STAKING_BPS,
  MIN_VAULT_BPS,
  PLATFORM_ADMIN,
} from "../constants";
import {
  configPda,
  globalStatePda,
  metaplexMetadataPda,
  stablecoinMintPda,
  stakingPoolPda,
  stakingVaultPda,
  usdcVaultAta,
} from "../pdas";

export interface InitializeUserPoolArgs {
  /** Deployer of the new pool. Signs the tx, pays rent + seed USDC. */
  creator: PublicKey;
  /** The pump.fun coin mint to wrap. */
  coinMint: PublicKey;
  /** USDC mint to use as collateral (mainnet or devnet). */
  usdcMint: PublicKey;
  /** Metadata for the new stablecoin (Token-2022, 6 decimals). */
  stablecoinName: string;
  stablecoinSymbol: string;
  stablecoinUri: string;
  /** Initial USDC seed (raw u64, 6 decimals). Must be ≥ MIN_SEED_USDC. */
  seedAmount: BN | bigint | number;
  /** Vault share of trade fees, in bps. Must be ≥ MIN_VAULT_BPS (500). */
  vaultBps: number;
  /** Staking share of trade fees, in bps. Must be ≥ MIN_STAKING_BPS (500). */
  stakingBps: number;
}

/**
 * Build an unsigned `initialize_user_pool` instruction.
 *
 * The instruction requires both the **creator** and **PLATFORM_ADMIN** as
 * signers. This builder produces the ix with PLATFORM_ADMIN as a non-signer
 * `Signer` slot — the caller is expected to route the resulting tx through
 * DEPEG's co-sign endpoint (or supply the admin keypair if they hold it,
 * e.g. on devnet for testing).
 *
 * @returns a single `TransactionInstruction` that wraps the launch + scoin
 *          init + USDC seed transfer in one atomic call.
 */
export async function initializeUserPool(
  program: Program,
  args: InitializeUserPoolArgs,
): Promise<TransactionInstruction> {
  if (toBN(args.seedAmount).lt(new BN(MIN_SEED_USDC.toString()))) {
    throw new Error(`seedAmount must be at least ${MIN_SEED_USDC} (${Number(MIN_SEED_USDC) / 1e6} USDC)`);
  }
  if (args.vaultBps < MIN_VAULT_BPS) {
    throw new Error(`vaultBps must be at least ${MIN_VAULT_BPS}`);
  }
  if (args.stakingBps < MIN_STAKING_BPS) {
    throw new Error(`stakingBps must be at least ${MIN_STAKING_BPS}`);
  }

  const stablecoinMint = stablecoinMintPda(args.coinMint);
  const config = configPda(args.coinMint);
  const stakingPool = stakingPoolPda(args.coinMint);
  const stakingVault = stakingVaultPda(args.coinMint);
  const globalState = globalStatePda();
  const usdcVault = usdcVaultAta(args.coinMint, args.usdcMint);
  const scoinVault = getAssociatedTokenAddressSync(stablecoinMint, config, true, TOKEN_PROGRAM_ID);
  const creatorUsdcAta = getAssociatedTokenAddressSync(args.usdcMint, args.creator, false, TOKEN_PROGRAM_ID);
  const metadata = metaplexMetadataPda(stablecoinMint, METAPLEX_METADATA_PROGRAM);

  return program.methods
    .initializeUserPool(
      args.stablecoinName,
      args.stablecoinSymbol,
      args.stablecoinUri,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      toBN(args.seedAmount) as any,
      args.vaultBps,
      args.stakingBps,
    )
    .accounts({
      admin: PLATFORM_ADMIN,
      creator: args.creator,
      coinMint: args.coinMint,
      globalState,
      config,
      usdcMint: args.usdcMint,
      scoinMint: stablecoinMint,
      usdcVault,
      scoinVault,
      creatorUsdcAta,
      metadata,
      stakingPool,
      stakingVault,
      usdcTokenProgram: TOKEN_PROGRAM_ID,
      scoinTokenProgram: TOKEN_PROGRAM_ID,
      metadataProgram: METAPLEX_METADATA_PROGRAM,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
      rent: SYSVAR_RENT_PUBKEY,
    })
    .instruction();
}

function toBN(v: BN | bigint | number): BN {
  return v instanceof BN ? v : new BN(v.toString());
}
