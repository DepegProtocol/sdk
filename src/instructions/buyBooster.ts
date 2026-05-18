import {
  AccountMeta,
  PublicKey,
  SystemProgram,
  TransactionInstruction,
} from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { Program } from "@coral-xyz/anchor";
import {
  buybackVaultPda,
  configPda,
  stablecoinMintPda,
  stakingPoolPda,
  stakingVaultPda,
  userPoolStatePda,
} from "../pdas";

export interface BuyBoosterArgs {
  user: PublicKey;
  coinMint: PublicKey;
  /** Booster tier index 0..5. Higher tier = bigger multiplier and bigger price.
   *  See `BOOSTER_TIERS` for the table. */
  tier: number;
  /** EVERY one of the user's StakePosition PDAs in this pool, in any order.
   *  Length MUST equal `UserPoolState.positionCount` exactly — off-by-one
   *  fails on-chain with `PositionCountMismatch`. */
  positions: PublicKey[];
}

/** Build a `buy_booster` instruction. The user pays SOL into the per-coin
 *  buyback vault; the ix iterates every passed position to settle rewards
 *  at the OLD boost and reset reward_debt at the NEW boost. */
export async function buyBooster(
  program: Program,
  args: BuyBoosterArgs,
): Promise<TransactionInstruction> {
  if (args.tier < 0 || args.tier > 5) {
    throw new Error(`invalid booster tier ${args.tier} (must be 0..5)`);
  }
  if (args.positions.length === 0) {
    throw new Error("buy_booster requires at least one position in `positions`");
  }

  const stablecoinMint = stablecoinMintPda(args.coinMint);
  const userStablecoinAta = getAssociatedTokenAddressSync(
    stablecoinMint, args.user, false, TOKEN_PROGRAM_ID,
  );

  const remaining: AccountMeta[] = args.positions.map((pk) => ({
    pubkey: pk,
    isSigner: false,
    isWritable: true,
  }));

  return program.methods
    .buyBooster(args.tier)
    .accounts({
      user: args.user,
      coinMint: args.coinMint,
      config: configPda(args.coinMint),
      scoinMint: stablecoinMint,
      userScoinAta: userStablecoinAta,
      stakingPool: stakingPoolPda(args.coinMint),
      stakingVault: stakingVaultPda(args.coinMint),
      userPoolState: userPoolStatePda(args.coinMint, args.user),
      buybackVault: buybackVaultPda(args.coinMint),
      scoinTokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .remainingAccounts(remaining)
    .instruction();
}
