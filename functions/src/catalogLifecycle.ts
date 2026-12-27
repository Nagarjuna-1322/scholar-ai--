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
export function isActiveScholarship(item: { deadline: string; application_status: string; isExpired?: boolean }, day = indiaToday()): boolean {
  return validIsoDate(item.deadline) && item.application_status === 'Open' &&
    !item.isExpired && item.deadline >= day;
}
