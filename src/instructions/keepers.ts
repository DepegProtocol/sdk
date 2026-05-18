/* Permissionless keeper instructions. Anyone can call these and pay gas.
   Useful for indexer bots that want to materialise expired-boost cleanup
   or periodically claim accumulated fees on behalf of stakers. */

import {
  AccountMeta,
  PublicKey,
  TransactionInstruction,
} from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { Program } from "@coral-xyz/anchor";
import {
  stablecoinMintPda,
  stakingPoolPda,
  stakingVaultPda,
  userPoolStatePda,
} from "../pdas";

export interface DeactivateExpiredBoostArgs {
  /** Owner whose booster has expired and needs settling. */
  owner: PublicKey;
  /** Who pays the tx fees (keeper / bot wallet). Doesn't need to be `owner`. */
  feePayer: PublicKey;
  coinMint: PublicKey;
  /** Every StakePosition PDA the user holds in this pool, all writable. */
  positions: PublicKey[];
}

/** Settle a user's positions at their now-expired boost and zero out their
 *  `boost_bps`. Run for each pool/user **before** the next fee-accumulating
 *  event for that pool, after `boostExpiresAt`. */
export async function deactivateExpiredBoost(
  program: Program,
  args: DeactivateExpiredBoostArgs,
): Promise<TransactionInstruction> {
  if (args.positions.length === 0) {
    throw new Error("deactivate_expired_boost requires at least one position");
  }
  const stablecoinMint = stablecoinMintPda(args.coinMint);
  const ownerStablecoinAta = getAssociatedTokenAddressSync(
    stablecoinMint, args.owner, false, TOKEN_PROGRAM_ID,
  );

  const remaining: AccountMeta[] = args.positions.map((pk) => ({
    pubkey: pk,
    isSigner: false,
    isWritable: true,
  }));

  return program.methods
    .deactivateExpiredBoost()
    .accounts({
      admin: args.feePayer,
      coinMint: args.coinMint,
      scoinMint: stablecoinMint,
      stakingPool: stakingPoolPda(args.coinMint),
      stakingVault: stakingVaultPda(args.coinMint),
      ownerScoinAta: ownerStablecoinAta,
      userPoolState: userPoolStatePda(args.coinMint, args.owner),
      scoinTokenProgram: TOKEN_PROGRAM_ID,
    })
    .remainingAccounts(remaining)
    .instruction();
}
