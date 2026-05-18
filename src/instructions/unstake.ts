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

export interface UnstakeArgs {
  owner: PublicKey;
  coinMint: PublicKey;
  /** PDA of the StakePosition to unstake. */
  position: PublicKey;
}

/** Build an `unstake` instruction. Rejects on-chain with `StillLocked` if
 *  `now < position.locked_until`. Position account is closed; rent refunded
 *  to owner. */
export async function unstake(
  program: Program,
  args: UnstakeArgs,
): Promise<TransactionInstruction> {
  const stablecoinMint = stablecoinMintPda(args.coinMint);
  const ownerStablecoinAta = getAssociatedTokenAddressSync(
    stablecoinMint, args.owner, false, TOKEN_PROGRAM_ID,
  );

  return program.methods
    .unstake()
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
