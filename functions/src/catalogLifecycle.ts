// Application dates use Indian calendar days: the listed deadline is inclusive.
export function indiaToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function validIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
export type DeadlineMode = 'rolling' | 'varies';
export type CatalogTiming = { deadline: string; deadline_mode?: DeadlineMode; application_status: string; isExpired?: boolean; last_verified_at?: string };
export function isActiveScholarship(item: CatalogTiming, day = indiaToday()): boolean {
  if (item.application_status !== 'Open' || item.isExpired) return false;
  if (item.deadline_mode === 'rolling' || item.deadline_mode === 'varies') {
    if (!item.last_verified_at || !validIsoDate(item.last_verified_at) || item.last_verified_at > day) return false;
    const age = (Date.parse(day) - Date.parse(item.last_verified_at)) / 86400000;
    return age <= 7;
  }
  return validIsoDate(item.deadline) && item.deadline >= day;
}
export function deadlineOrder(a: { deadline: string }, b: { deadline: string }): number {
  return (a.deadline || '9999-12-31').localeCompare(b.deadline || '9999-12-31');
}
