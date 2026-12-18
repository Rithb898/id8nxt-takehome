"use client";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ClockIcon,
  CurrencySignDollarIcon,
  ServerIcon,
} from "@pikaicons/core-free";
import { PikaIcon } from "@pikaicons/react";
import { useEffect, useState } from "react";
import type { Report } from "@/lib/clean-usage";
import { errorShare, metrics, worsening } from "@/lib/metrics";
import { DatePicker, ServicePicker } from "./dropdown";
import { Sparkline } from "./sparkline";

const columns = [
  "Service",
  "Region",
  "Requests",
  "Errors",
  "Error rate",
  "p95 latency",
  "Spend",
];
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
  const [range, setRange] = useState<number | string>(30);
  const [sort, setSort] = useState({ column: -1, direction: 1 });
  const [hover, setHover] = useState<string>();
  const [focusedDate, setFocusedDate] = useState<string>();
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
  const history =
    typeof range === "number"
      ? days.slice(-range)
      : days.filter((day) => day.date >= range);
  const active = history.findIndex(
    (day) => day.date === (hover ?? focusedDate),
  );
  const preview = history[active];
  const reading = preview ?? today;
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
  const share = worst
    ? errorShare(
        report.rows.filter((row) => row.date === today.date),
        worst.service,
      )
    : null;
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
          <time dateTime={today.date}>
            Report ·{" "}
            {new Date(today.date).toLocaleDateString("en-US", {
              dateStyle: "medium",
              timeZone: "UTC",
            })}
          </time>
        </div>
      </header>
      <main>
        <div className="toolbar">
          <h1>Service overview</h1>
          <ServicePicker
            services={services}
            value={service}
            onChange={select}
          />
          <DatePicker
            start={history[0].date}
            end={today.date}
            min={days[0].date}
            max={report.rows[report.rows.length - 1].date}
            onApply={(start, end) => {
              setRange(start);
              setEnd(end);
            }}
          />
        </div>
        {worst?.alert && (
          <aside>
            <PikaIcon icon={AlertTriangleIcon} size={18} />
            <div>
              <strong>{worst.service} needs attention</strong>
              <p>
                Average error rate rose from {format(worst.alert.prior, 0)} over
                the prior 7 days to {format(worst.alert.recent, 0)} over the
                last 3 days.
                {share !== null && (
                  <>
                    {" "}
                    On Oct {today.date.slice(8)}, {worst.service} accounted for{" "}
                    <strong>{share}% of all errors</strong>.
                  </>
                )}
              </p>
            </div>
            {!service && (
              <button type="button" onClick={() => select(worst.service)}>
                Investigate {worst.service}{" "}
                <PikaIcon icon={ArrowRightIcon} size={16} />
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
              Oct {reading.date.slice(8)}{" "}
              <strong>{format(reading.stats[metric].value, metric)}</strong>{" "}
              {reading.stats[metric].count}/{reading.records.length} services
            </output>
            <div className="periods">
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
                  onFocus={() => {
                    setHover(undefined);
                    setFocusedDate(date);
                  }}
                  onBlur={() => setFocusedDate(undefined)}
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
                  {index === active && (
                    <span
                      className="chart-tip"
                      aria-hidden="true"
                      style={{
                        transform: `translateX(-${(100 * (index + 0.5)) / history.length}%)`,
                        bottom: `clamp(12px, ${(100 * (value ?? 0)) / peak}% + 8px, 78%)`,
                      }}
                    >
                      Oct {date.slice(8)} ·{" "}
                      <strong>{format(value, metric)}</strong>
                      <small>
                        {count}/{records.length} services
                      </small>
                    </span>
                  )}
                  <span className="tick">
                    {index % Math.ceil(history.length / 6) === 0
                      ? date.slice(8)
                      : ""}
                  </span>
                </button>
              );
            })}
          </div>
          <small>
            Select a bar to change the report date.{" "}
            <span className="legend">
              <span className="partial" />
              Partial coverage
            </span>
          </small>
        </section>
        <section>
          <div className="toolbar">
            <h2>
              Services <small className="count">{table.length}</small>
            </h2>
            <select
              className="mobile-sort"
              aria-label="Sort services"
              value={sort.column < 0 ? "" : `${sort.column},${sort.direction}`}
              onChange={(event) => {
                const [column, direction] = event.target.value
                  .split(",")
                  .map(Number);
                setSort(
                  event.target.value
                    ? { column, direction }
                    : { column: -1, direction: 1 },
                );
              }}
            >
              <option value="">Priority</option>
              {columns.map((name, index) => (
                <optgroup key={name} label={name}>
                  <option value={`${index},1`}>{name} ↑</option>
                  <option value={`${index},-1`}>{name} ↓</option>
                </optgroup>
              ))}
            </select>
          </div>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {columns.map((s, column) => (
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
                    <td>
                      <span className="cell-label">{columns[2]}</span>
                      {r.requests?.toLocaleString("en-US") ?? "—"}
                    </td>
                    <td>
                      <span className="cell-label">{columns[3]}</span>
                      {r.errors?.toLocaleString("en-US") ?? "—"}
                    </td>
                    <td>
                      <span className="cell-label">{columns[4]}</span>
                      {format(r.rate, 0)}
                    </td>
                    <td>
                      <span className="cell-label">{columns[5]}</span>
                      {format(r.p95_ms, 1)}
                    </td>
                    <td>
                      <span className="cell-label">{columns[6]}</span>
                      {format(r.cost_usd, 2)}
                    </td>
                    <td>
                      <span className="cell-label">
                        {["Error rate", "p95", "Spend"][metric]} ·{" "}
                        {history.length}d
                      </span>
                      <Sparkline
                        active={preview ? active : undefined}
                        values={rows
                          .filter((row) => row.service === r.service)
                          .slice(-history.length)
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
