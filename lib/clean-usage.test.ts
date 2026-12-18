import assert from "node:assert/strict";
import test from "node:test";
import source from "../data/service-usage.json";
import { cleanUsage } from "./clean-usage";
import { errorShare, metrics, worsening } from "./metrics";

const { rows, issues } = cleanUsage(source);
test("deduplicates and preserves canonical payments regardless of order", () => {
  assert.equal(rows.length, 240);
  assert.equal(issues.length, 6);
  assert.deepEqual(cleanUsage(source.slice().reverse()).rows, rows);
  assert.equal(
    rows.find((r) => r.date === "2026-10-19" && r.service === "payments-api")
      ?.requests,
    95398,
  );
});
test("missing observations and invalid fields stay missing", () => {
  const gateway = rows.filter(
    (r) => r.date === "2026-10-19" && r.service === "web-gateway",
  );
  assert.equal(gateway.length, 1);
  assert.deepEqual(
    metrics(gateway).map((m) => m.value),
    [null, null, null],
  );
  assert.equal(rows.filter((r) => r.p95_ms === null).length, 3);
  const search = rows.filter((r) => r.service === "search");
  assert.equal(search[8].cost_usd, null);
  assert.equal(search[8].requests, 273809);
  assert.ok(worsening(search));
});
test("daily totals use weighted rates and mark partial coverage", () => {
  const [rate, peak, cost] = metrics(rows.slice(-8));
  assert.equal(rate.value, (12884 * 100) / 1693167);
  assert.equal(peak.value, 1389);
  assert.equal(cost.value?.toFixed(2), "638.99");
  assert.equal(
    metrics(rows.filter((r) => r.date === "2026-10-09"))[2].count,
    7,
  );
});
test("search alert compares daily averages and attributes errors across services", () => {
  const search = rows.filter((r) => r.service === "search");
  const trend = worsening(search);
  assert.equal(trend?.prior.toFixed(2), "1.73");
  assert.equal(trend?.recent.toFixed(2), "3.10");
  assert.equal(worsening(search.slice(-9)), null);
  assert.equal(errorShare(rows.slice(-8), "search"), 77);
  assert.equal(
    errorShare(
      rows.filter((r) => r.date === "2026-10-19"),
      "search",
    ),
    null,
  );
});
