export type WearHistory = Record<string, number>;

export const ACCESSORY_CATEGORIES = ["hat", "hair", "face", "neck", "shoulder", "front", "back", "waist", "gear"] as const;
export const CLOTHES_CATEGORIES = ["shirt", "pants", "tshirt"] as const;
export const BODY_CATEGORIES = ["head", "torso", "arm", "leg"] as const;

export function readWearHistory(value: string | null): WearHistory {
  try {
    const parsed: unknown = JSON.parse(value ?? "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, number] =>
      typeof entry[1] === "number" && Number.isFinite(entry[1]) && entry[1] > 0));
  } catch {
    return {};
  }
}

export function recordWear(history: WearHistory, id: string, now: number): WearHistory {
  const latest = Math.max(0, ...Object.values(history));
  return { ...history, [id]: Math.max(now, latest + 1) };
}

export function sortByRecentWear<T extends { id: string }>(items: readonly T[], history: WearHistory): T[] {
  return [...items].sort((a, b) => (history[b.id] ?? 0) - (history[a.id] ?? 0));
}