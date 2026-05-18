import { PublicKey, SystemProgram, TransactionInstruction } from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
} from "@solana/spl-token";
import { Program } from "@coral-xyz/anchor";
import BN from "bn.js";
import { configPda, stablecoinMintPda, usdcVaultAta } from "../pdas";

export interface SwapArgs {
  user: PublicKey;
  coinMint: PublicKey;
  usdcMint: PublicKey;
  /** Raw amount in token's smallest unit (USDC = 6 decimals). */
  amount: BN | bigint | number;
}

/** Build a `swap_usdc_to_stablecoin` instruction.
 *  Caller's stablecoin ATA must exist — use `prepareUserStablecoinAta` first
 *  if you're not certain, or pass `createAtaIfMissing: true` to get a pair of
 *  ixs back. */
export async function swapUsdcToStablecoin(
  program: Program,
  args: SwapArgs & { createAtaIfMissing?: boolean },
): Promise<TransactionInstruction[]> {
  const stablecoinMint = stablecoinMintPda(args.coinMint);
  const userUsdcAta = getAssociatedTokenAddressSync(args.usdcMint, args.user, false, TOKEN_PROGRAM_ID);
  const userStablecoinAta = getAssociatedTokenAddressSync(stablecoinMint, args.user, false, TOKEN_PROGRAM_ID);

  const ixs: TransactionInstruction[] = [];
  if (args.createAtaIfMissing) {
    ixs.push(
      createAssociatedTokenAccountIdempotentInstruction(
        args.user, userStablecoinAta, args.user, stablecoinMint, TOKEN_PROGRAM_ID,
      ),
    );
  }

  ixs.push(
    await program.methods
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .swapUsdcToScoin(toBN(args.amount) as any)
      .accounts({
        user: args.user,
        coinMint: args.coinMint,
        config: configPda(args.coinMint),
        usdcMint: args.usdcMint,
        scoinMint: stablecoinMint,
        usdcVault: usdcVaultAta(args.coinMint, args.usdcMint),
        userUsdcAta,
        userScoinAta: userStablecoinAta,
        usdcTokenProgram: TOKEN_PROGRAM_ID,
        scoinTokenProgram: TOKEN_PROGRAM_ID,
      })
      .instruction(),
  );
  return ixs;
}

/** Build a `swap_stablecoin_to_usdc` instruction. Caller's USDC ATA must
 *  exist; pass `createAtaIfMissing` to prepend an idempotent ATA create. */
export async function swapStablecoinToUsdc(
  program: Program,
  args: SwapArgs & { createAtaIfMissing?: boolean },
): Promise<TransactionInstruction[]> {
  const stablecoinMint = stablecoinMintPda(args.coinMint);
  const userUsdcAta = getAssociatedTokenAddressSync(args.usdcMint, args.user, false, TOKEN_PROGRAM_ID);
  const userStablecoinAta = getAssociatedTokenAddressSync(stablecoinMint, args.user, false, TOKEN_PROGRAM_ID);

  const ixs: TransactionInstruction[] = [];
  if (args.createAtaIfMissing) {
    ixs.push(
      createAssociatedTokenAccountIdempotentInstruction(
        args.user, userUsdcAta, args.user, args.usdcMint, TOKEN_PROGRAM_ID,
      ),
    );
  }

  ixs.push(
    await program.methods
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .swapScoinToUsdc(toBN(args.amount) as any)
      .accounts({
        user: args.user,
        coinMint: args.coinMint,
        config: configPda(args.coinMint),
        usdcMint: args.usdcMint,
        scoinMint: stablecoinMint,
        usdcVault: usdcVaultAta(args.coinMint, args.usdcMint),
        userUsdcAta,
        userScoinAta: userStablecoinAta,
        usdcTokenProgram: TOKEN_PROGRAM_ID,
        scoinTokenProgram: TOKEN_PROGRAM_ID,
      })
      .instruction(),
  );
  return ixs;
}

function toBN(v: BN | bigint | number): BN {
  return v instanceof BN ? v : new BN(v.toString());
}
