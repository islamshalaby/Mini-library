# Load and Performance Testing

Document: TDR-011.

Last updated: 2026-11-25.

## Approved Requirement

Load testing is important before release readiness. The owner does not know expected concurrency/request volume. No acceptance load or capacity claim is approved.

## Approved Tool

Shortlist question 7 approved Grafana k6 for repeatable scenarios, measurements, and automated pass/fail thresholds. It generates/measures load; it is not an application request-path dependency or a substitute for functional tests.

## When to Start

Design measurement with the first testable flow. Run a small baseline when public search/read is available, then expand to critical paths. Repeat on a representative deployment environment before handover; do not wait until everything is complete for the first measurement.

## Proposed Scenarios

- Catalog/search/detail reads with declared traffic ratios and representative datasets, not an unrealistically tiny sample.
- Arabic/English frontend SSR book pages, measuring the full path through API/database.
- Cold/warm cache and book-edit invalidation effects.
- Concurrent sign-in using distinct test accounts to measure hashing cost.
- Controlled handover/return/payment scenarios with post-load integrity checks.
- Focused copy/loan-limit contention in addition to integration tests.

## Execution and Metrics

Start with gradually increasing small load, then define expected-load testing. Stress, spike, and soak extensions need environment/goal-specific intensity and duration.

Record environment/resources/versions, dataset size, application revision, security/cache settings, and load-generator resources for interpretable comparisons.

Suggested metrics: p95/p99 latency, throughput/error rate, CPU/memory/event-loop delay, database connections/slow queries, transaction conflicts, and cache hit ratio. Mean latency alone is insufficient.

Distinguish successful work from expected rejections. Many rate-limit responses do not prove useful-operation capacity. Test protection separately and choose a realistic account/load mix rather than disabling security for better numbers.

## Pass/Fail Thresholds

k6 supports automated latency/error thresholds, but project numbers are not approved. Define usage scale, environment resources, and accepted thresholds before final acceptance. Until then report exploratory curves/bottlenecks, not "production load passed."

## Operational Controls and Reporting

- Use a dedicated/agreed test environment and disposable data; avoid real-email floods or user-data changes.
- Set resource budgets/stop conditions and ensure the generator is not the bottleneck.
- Report scenario, load, resources, results, errors, integrity checks, and recommendations; retain reproducible configuration.
- Capacity findings apply to the measured environment/data, not every other server.

## Reference

[Grafana k6 thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/), reviewed on 2026-11-24.
