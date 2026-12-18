# Relay — service overview

Run `bun install && bun run dev` and open http://localhost:3000.
Run `bun test` and `bunx biome check .` for checks.

The report opens on October 30, 2026, the latest observation. Open All services to search by name. Pick a trend start and report date to chart an inclusive range, or use the 7, 14 or 30 day presets. The cards and table show the report date. Trends and sparklines follow the range, while comparisons and alerts keep their full lookback when available. The cards compare that day with the mean of the preceding seven complete daily readings. Error rate uses total errors divided by total requests for matched pairs. Highest p95 is the largest reported service p95. Spend sums reported USD costs.

A rising service has ten valid daily error rates. Its last three days average at least 1.5 times the prior seven-day average and at least 0.5 percentage points higher. This heuristic flags search. Its sustained latency and error increases are retained.

## Data quality

GET /api/usage reads the original server-side JSON and returns rows and issues. The pure cleaner in lib/clean-usage.ts turns 241 inputs into 239 observed service-days plus one gap across eight services and 30 dates.

- Drop the identical payments-api duplicate on Oct 12.
- Normalize service casing. On Oct 19 keep the lowercase payments-api record and exclude conflicting Payments-API. Its traffic resembles web-gateway, but attribution is uncertain. Leave web-gateway missing.
- Keep missing p95 for media-resize on Oct 5 and auth-api on Oct 15. Treat search's negative Oct 9 cost as unknown because no credit convention is documented. Preserve other fields.
- Nulls display as dashes. Partial metrics show coverage and striped bars. Incomplete comparisons are withheld.

Trend previews adapt devl’s [Dashboard Header](https://devl.dev/blocks/dashboard-header), [Sparkline Table](https://devl.dev/components/sparkline-table) and [Status Console](https://devl.dev/screens/status-console). Hover or focus a daily bar to inspect coverage. Each sparkline scales independently and leaves gaps for missing or incomplete readings.

## What I’d change

I’d give each service its own alert threshold based on its reliability target. The current rule can flag a small increase on a low-traffic service while missing a consistently high error rate that affects thousands of requests.
