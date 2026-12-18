export type Row = {
  date: string;
  service: string;
  region: string;
  requests: number | null;
  errors: number | null;
  p95_ms: number | null;
  cost_usd: number | null;
};
export type Report = ReturnType<typeof cleanUsage>;

export function cleanUsage(source: Row[]) {
  const issues: string[] = [];
  const records = new Map<string, Row>();
  const dates = new Set<string>(),
    services = new Set<string>();
  // Prefer canonical spelling when two rows claim the same slot.
  for (const raw of source
    .slice()
    .sort(
      (a, b) =>
        Number(a.service !== a.service.toLowerCase()) -
        Number(b.service !== b.service.toLowerCase()),
    )) {
    const service = raw.service.toLowerCase();
    const key = `${raw.date} ${service}`;
    dates.add(raw.date);
    services.add(service);
    const previous = records.get(key);
    if (previous) {
      issues.push(
        key +
          (JSON.stringify(previous) === JSON.stringify(raw)
            ? " · exact duplicate removed"
            : ` · conflicting ${raw.service} excluded`),
      );
      continue;
    }
    const row = { ...raw, service };
    for (const field of ["requests", "errors", "p95_ms", "cost_usd"] as const) {
      const value = row[field];
      if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < 0 ||
        (field === "p95_ms" && value === 0) ||
        (field === "errors" && row.requests !== null && value > row.requests)
      ) {
        row[field] = null;
        issues.push(`${key} · ${field} missing or invalid`);
      }
    }
    records.set(key, row);
  }
  const rows = [...dates].sort().flatMap((date) =>
    [...services].sort().map((service) => {
      const key = `${date} ${service}`;
      const row = records.get(key);
      if (row) return row;
      issues.push(`${key} · no record`);
      return {
        date,
        service,
        region: "—",
        requests: null,
        errors: null,
        p95_ms: null,
        cost_usd: null,
      };
    }),
  );
  return { rows, issues };
}
