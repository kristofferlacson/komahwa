const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/**
 * Natural order for file paths: numbers compare by value, so "page2" comes before "page10",
 * and folders compare one segment at a time, so "ch2/01" comes before "ch10/01".
 */
export function compareNatural(a: string, b: string): number {
  const left = a.split(/[\\/]+/);
  const right = b.split(/[\\/]+/);
  const shared = Math.min(left.length, right.length);
  for (let i = 0; i < shared; i += 1) {
    const order = collator.compare(left[i] ?? '', right[i] ?? '');
    if (order !== 0) return order;
  }
  if (left.length !== right.length) return left.length - right.length;
  // Same under natural rules (for example "A.png" and "a.png"): keep the order stable.
  return a < b ? -1 : a > b ? 1 : 0;
}
