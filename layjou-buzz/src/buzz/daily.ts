/** Pure: the local calendar day of a date, as YYYY-MM-DD. */
export function localDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Pure: which of `count` presents a day gives (it changes every day, the same for a given day). */
export function dayIndex(day: string, count: number): number {
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return count > 0 ? h % count : 0;
}
