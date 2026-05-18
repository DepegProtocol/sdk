import { PublicKey, TransactionInstruction } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { Program } from "@coral-xyz/anchor";
import {
  configPda,
  stablecoinMintPda,
  stakingPoolPda,
  stakingVaultPda,
  userPoolStatePda,
} from "../pdas";

export interface ClaimRewardsArgs {
  owner: PublicKey;
  coinMint: PublicKey;
  /** PDA of the StakePosition to claim from. Derive via `positionPda`. */
  position: PublicKey;
}

/** Build a `claim_rewards` instruction for a single position. */
export async function claimRewards(
  program: Program,
  args: ClaimRewardsArgs,
): Promise<TransactionInstruction> {
  const stablecoinMint = stablecoinMintPda(args.coinMint);
  const ownerStablecoinAta = getAssociatedTokenAddressSync(
    stablecoinMint, args.owner, false, TOKEN_PROGRAM_ID,
  );

  return program.methods
    .claimRewards()
    .accounts({
      owner: args.owner,
      coinMint: args.coinMint,
      config: configPda(args.coinMint),
      scoinMint: stablecoinMint,
      ownerScoinAta: ownerStablecoinAta,
      stakingPool: stakingPoolPda(args.coinMint),
      stakingVault: stakingVaultPda(args.coinMint),
      userPoolState: userPoolStatePda(args.coinMint, args.owner),
      position: args.position,
      scoinTokenProgram: TOKEN_PROGRAM_ID,
    })
    .instruction();
}
