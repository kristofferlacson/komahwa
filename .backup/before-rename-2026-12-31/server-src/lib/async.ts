/** Lets pending requests run before a long, main-thread-heavy job takes its next step. */
export const breathe = () => new Promise<void>((resolve) => setImmediate(resolve));

/**
 * Runs `work` for every item, at most `limit` at a time. Items are pulled only as slots free up,
 * so a source that produces large buffers never gets far ahead of its consumers.
 * The first failure stops the pulling and is rethrown once the running work has settled.
 */
export async function forEachConcurrent<Item>(
  items: AsyncIterable<Item> | Iterable<Item>,
  limit: number,
  work: (item: Item) => Promise<void>,
): Promise<void> {
  const running = new Set<Promise<void>>();
  let failed = false;
  let failure: unknown;

  for await (const item of items) {
    if (failed) break;
    const task: Promise<void> = work(item)
      .catch((error: unknown) => {
        if (!failed) failure = error;
        failed = true;
      })
      .finally(() => running.delete(task));
    running.add(task);
    if (running.size >= limit) await Promise.race(running);
  }

  await Promise.all(running);
  if (failed) throw failure;
}
