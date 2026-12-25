export function pickRandom<T>(items: readonly T[], rand: () => number = Math.random): T {
  if (items.length === 0) throw new Error("pickRandom: no items");
  return items[Math.floor(rand() * items.length)]!;
}
