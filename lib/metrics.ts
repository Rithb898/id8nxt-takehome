import type { Row } from "./clean-usage";
export function metrics(rows: Row[]) {
  const paired = rows.filter((r) => r.requests !== null && r.errors !== null);
  const requests = paired.reduce((sum, r) => sum + Number(r.requests), 0);
  const costs = rows.flatMap((r) => r.cost_usd ?? []);
  const latency = rows.flatMap((r) => r.p95_ms ?? []);
  return [
    requests
      ? (paired.reduce((sum, r) => sum + Number(r.errors), 0) * 100) / requests
      : null,
    latency.length ? Math.max(...latency) : null,
    costs.length ? costs.reduce((a, b) => a + b) : null,
  ].map((value, i) => ({
    value,
    count: [paired.length, latency.length, costs.length][i],
  }));
}
export function worsening(rows: Row[]) {
  if (rows.length < 10) return null;
  const rates = rows.slice(-10).map((row) => metrics([row])[0].value);
  const valid = rates.filter((v) => v !== null);
  if (valid.length !== 10) return null;
  const average = (values: number[]) =>
    values.reduce((a, b) => a + b) / values.length;
  const prior = average(valid.slice(0, 7));
  const recent = average(valid.slice(7));
  return recent >= Math.max(prior * 1.5, prior + 0.5)
    ? { prior, recent }
    : null;
}

export function errorShare(day: Row[], service: string) {
  if (day.some((row) => row.errors === null)) return null;
  const total = day.reduce((sum, row) => sum + Number(row.errors), 0);
  const errors = day.find((row) => row.service === service)?.errors;
  return total && errors != null ? Math.round((100 * errors) / total) : null;
}
