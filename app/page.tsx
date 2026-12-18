"use client";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  CalendarIcon,
  ClockIcon,
  CurrencySignDollarIcon,
  LayerThreeIcon,
  ServerIcon,
} from "@pikaicons/core-free";
import { PikaIcon } from "@pikaicons/react";
import { useEffect, useState } from "react";
import type { Report } from "@/lib/clean-usage";
import { metrics, worsening } from "@/lib/metrics";
import { Sparkline } from "./sparkline";

const labels = ["Error rate", "Highest p95", "Daily spend"];
function format(value: number | null, i: number) {
  if (value === null) return "—";
  return [
    `${value.toFixed(2)}%`,
    `${Math.round(value).toLocaleString("en-US")} ms`,
    `$${value.toFixed(2)}`,
  ][i];
}
export default function Page() {
  const [report, setReport] = useState<Report>();
  const [failed, setFailed] = useState(false);
  const [service, select] = useState("");
  const [end, setEnd] = useState("");
  const [range, setRange] = useState(30);
  const [sort, setSort] = useState({ column: -1, direction: 1 });
  const [hover, setHover] = useState<string>();
  const [metric, setMetric] = useState(0);
  useEffect(() => {
    fetch("/api/usage")
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then(setReport)
      .catch(() => setFailed(true));
  }, []);
  if (!report)
    return (
      <main>
        {failed
          ? "Report unavailable. Reload to retry."
          : "Loading service data…"}
      </main>
    );
  const services = [...new Set(report.rows.map((r) => r.service))];
  const rows = report.rows.filter(
    (r) => (!service || service === r.service) && (!end || r.date <= end),
  );
  const days = [...new Set(rows.map((r) => r.date))].map((date) => {
    const records = rows.filter((r) => r.date === date);
    return { date, records, stats: metrics(records) };
  });
  const today = days[days.length - 1];
  const previous = days.slice(-8, -1);
  const history = days.slice(-range);
  const active = history.findIndex((day) => day.date === hover);
  const preview = history[active];
  const peak = Math.max(
    ...history.flatMap((d) => d.stats[metric].value ?? []),
    0.01,
  );
  const table = today.records
    .map((row) => ({
      ...row,
      rate: metrics([row])[0].value,
      alert: worsening(rows.filter((r) => r.service === row.service)),
    }))
    .sort(
      (a, b) =>
        Number(b.alert) - Number(a.alert) || (b.rate ?? -1) - (a.rate ?? -1),
    );
  const worst = table.find((r) => r.alert);
  if (sort.column >= 0) {
    const key = (
      [
        "service",
        "region",
        "requests",
        "errors",
        "rate",
        "p95_ms",
        "cost_usd",
      ] as const
    )[sort.column];
    table.sort((a, b) => {
      const x = a[key],
        y = b[key];
      if (x === null || y === null)
        return Number(x === null) - Number(y === null);
      return sort.direction * (x < y ? -1 : x > y ? 1 : 0);
    });
  }
  return (
    <>
      <header>
        <div>
          <PikaIcon icon={ServerIcon} size={23} /> Relay <span>Operations</span>
        </div>
      </header>
      <main>
        <div className="toolbar">
          <h1>Service overview</h1>
          <label>
            <PikaIcon icon={LayerThreeIcon} size={16} />
            <select
              aria-label="Service"
              value={service}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">All services</option>
              {services.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            <PikaIcon icon={CalendarIcon} size={16} />
            <select
              aria-label="Report date"
              value={today.date}
              onChange={(e) => setEnd(e.target.value)}
            >
              {daysFor(report).map((date) => (
                <option key={date} value={date}>
                  {new Date(date).toLocaleDateString("en-US", {
                    dateStyle: "medium",
                    timeZone: "UTC",
                  })}
                </option>
              ))}
            </select>
          </label>
        </div>
        {worst && (
          <aside>
            <PikaIcon icon={AlertTriangleIcon} size={18} />
            <div>
              <strong>{worst.service} is deteriorating</strong> · Error rate
              reached {format(worst.rate, 0)} with p95 at{" "}
              {format(worst.p95_ms, 1)}.
            </div>
            {!service && (
              <button type="button" onClick={() => select(worst.service)}>
                Inspect <PikaIcon icon={ArrowRightIcon} size={16} />
              </button>
            )}
          </aside>
        )}
        <div className="cards">
          {today.stats.map(({ value, count }, i) => {
            const baseline = previous.flatMap((d) =>
              d.stats[i].count === d.records.length
                ? (d.stats[i].value ?? [])
                : [],
            );
            const avg = baseline.reduce((a, b) => a + b, 0) / 7;
            return (
              <button
                type="button"
                key={labels[i]}
                aria-pressed={metric === i}
                onClick={() => setMetric(i)}
              >
                <PikaIcon
                  icon={[AlertCircleIcon, ClockIcon, CurrencySignDollarIcon][i]}
                  size={17}
                />{" "}
                {labels[i]}{" "}
                {i === 1 && value !== null && (
                  <small>
                    {" "}
                    · {table.find((r) => r.p95_ms === value)?.service}
                  </small>
                )}
                <div className="reading">
                  <b>{format(value, i)}</b>
                  <Sparkline
                    active={preview ? active : undefined}
                    values={history.map((d) =>
                      d.stats[i].count === d.records.length
                        ? d.stats[i].value
                        : null,
                    )}
                  />
                </div>
                {count !== table.length ? (
                  <small>
                    Partial · {count}/{table.length} services
                  </small>
                ) : baseline.length === 7 && value !== null && avg > 0 ? (
                  <small>
                    <strong
                      className={
                        i === 2 ? "neutral" : value > avg ? "up" : "down"
                      }
                    >
                      {value >= avg ? "+" : ""}
                      {((value / avg - 1) * 100).toFixed(1)}%
                    </strong>{" "}
                    vs prior 7-day avg
                  </small>
                ) : (
                  <small>Comparison unavailable</small>
                )}
              </button>
            );
          })}
        </div>
        <section>
          <div className="toolbar">
            <h2>{labels[metric]} trend</h2>
            <output>
              {preview &&
                `Oct ${preview.date.slice(8)} · ${format(preview.stats[metric].value, metric)} · ${preview.stats[metric].count}/${preview.records.length} services`}
            </output>
            {[7, 14, 30].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={range === n}
                onClick={() => setRange(n)}
              >
                {n}D
              </button>
            ))}
          </div>
          <div className="plot">
            <div className="axis">
              {[peak, peak / 2, 0].map((v) => (
                <span key={v}>{format(v, metric)}</span>
              ))}
            </div>
            {history.map(({ date, stats, records }, index) => {
              const { value, count } = stats[metric];
              const description =
                date +
                " · " +
                format(value, metric) +
                " · " +
                count +
                "/" +
                records.length +
                " services";
              return (
                <button
                  type="button"
                  key={date}
                  onMouseEnter={() => setHover(date)}
                  onMouseLeave={() => setHover(undefined)}
                  onFocus={() => setHover(date)}
                  onBlur={() => setHover(undefined)}
                  aria-label={description}
                  onClick={() => setEnd(date)}
                >
                  {value === null ? (
                    "—"
                  ) : (
                    <i
                      className={count < records.length ? "partial" : ""}
                      style={{ height: `${(value / peak) * 100}%` }}
                    />
                  )}
                  <span>
                    {index % Math.ceil(history.length / 6) === 0
                      ? date.slice(8)
                      : ""}
                  </span>
                </button>
              );
            })}
          </div>
          <small>
            October 2026 · Select a day to inspect it. Stripes indicate partial
            coverage.
          </small>
        </section>
        <section>
          <h2>
            Services <small> · {table.length}</small>
          </h2>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Service",
                    "Region",
                    "Requests",
                    "Errors",
                    "Error rate",
                    "p95 latency",
                    "Spend",
                  ].map((s, column) => (
                    <th
                      key={s}
                      aria-sort={
                        column === sort.column
                          ? sort.direction === 1
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSort({
                            column,
                            direction:
                              column === sort.column
                                ? -sort.direction
                                : column < 2
                                  ? 1
                                  : -1,
                          })
                        }
                      >
                        {s}{" "}
                        {column === sort.column && (
                          <PikaIcon
                            icon={
                              sort.direction === 1 ? ArrowUpIcon : ArrowDownIcon
                            }
                            size={14}
                          />
                        )}
                      </button>
                    </th>
                  ))}
                  <th>
                    {["Error", "p95", "Spend"][metric]} · {history.length}d
                  </th>
                </tr>
              </thead>
              <tbody>
                {table.map((r) => (
                  <tr
                    key={r.service}
                    className={r.alert ? "rising" : undefined}
                  >
                    <td>
                      <button type="button" onClick={() => select(r.service)}>
                        {r.service}
                      </button>
                      {r.alert && <em>Rising</em>}
                    </td>
                    <td>{r.region}</td>
                    <td>{r.requests?.toLocaleString("en-US") ?? "—"}</td>
                    <td>{r.errors?.toLocaleString("en-US") ?? "—"}</td>
                    <td>{format(r.rate, 0)}</td>
                    <td>{format(r.p95_ms, 1)}</td>
                    <td>{format(r.cost_usd, 2)}</td>
                    <td>
                      <Sparkline
                        active={preview ? active : undefined}
                        values={rows
                          .filter((row) => row.service === r.service)
                          .slice(-range)
                          .map((row) => metrics([row])[metric].value)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <details>
          <summary>
            Data quality · {report.issues.length} issues across the full dataset
          </summary>
          {report.issues.map((issue) => (
            <p key={issue}>{issue}</p>
          ))}
        </details>
      </main>
    </>
  );
}
function daysFor(report: Report) {
  return [...new Set(report.rows.map((r) => r.date))].reverse();
}
