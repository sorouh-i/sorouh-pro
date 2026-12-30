/**
 * Reusable optimistic mutation loop. The mutation is re-applied to a fresh
 * snapshot after a compare-and-swap conflict; it must not perform side effects.
 */
export class OptimisticWriteConflict extends Error {
  constructor(message = "Optimistic write conflict") {
    super(message);
    this.name = "OptimisticWriteConflict";
  }
}

export interface OptimisticMutationOptions {
  attempts?: number;
  isRetryable?: (error: unknown) => boolean;
  wait?: (attempt: number) => Promise<void>;
}

export async function runOptimisticMutation<TState, TResult>(
  readFresh: () => Promise<TState>,
  compareAndSwapWrite: (state: TState) => Promise<void>,
  mutation: (state: TState) => TResult | Promise<TResult>,
  options: OptimisticMutationOptions = {},
): Promise<TResult> {
  const attempts = Math.max(1, Math.floor(options.attempts ?? 8));
  const isRetryable = options.isRetryable ?? ((error: unknown) => error instanceof OptimisticWriteConflict);
  const wait = options.wait ?? (async (attempt: number) => {
    const delay = Math.min(1000, 40 * 2 ** attempt) + Math.floor(Math.random() * 40);
    await new Promise((resolve) => setTimeout(resolve, delay));
  });

  let lastConflict: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const state = await readFresh();
    const result = await mutation(state);
    try {
      await compareAndSwapWrite(state);
      return result;
    } catch (error) {
      if (!isRetryable(error)) throw error;
      lastConflict = error;
      if (attempt < attempts - 1) await wait(attempt);
    }
  }

  const detail = lastConflict instanceof Error ? lastConflict.message : String(lastConflict ?? "unknown conflict");
  throw new OptimisticWriteConflict(`Optimistic mutation failed after ${attempts} attempts: ${detail}`);
}
