# Caching Strategy

Document: TDR-009.

Last updated: 2026-11-25.

## Approved

Selective caching is required. Shortlist question 4 approved @nestjs/cache-manager with cache-manager. Placement, TTL, and store are designed per feature; Redis is not approved.

## Timing

The general tool is settled. Design cache boundaries/keys/invalidation before enabling a cache, implement selected placements with measurement, and do not postpone all design until the end or cache every response from the outset. Select a store such as Redis only for actual needs under the [decision-scope review](018-general-decisions-review.md).

First verify query correctness, indexing, and pagination. Retain before/after measurements to demonstrate benefit and detect correctness impact.

## Packages and Store Options

Approved packages: `@nestjs/cache-manager` with Keyv-based `cache-manager`. Additional stores are not implicitly approved. Compatible `@keyv/redis` can provide shared Redis storage.

Local memory suits development or limited single-process uses. Redis is a candidate for sharing across processes/replicas, with operational/monitoring cost assessed during deployment design. Cache approval alone does not approve Redis.

## Candidate Placements and Correctness

| Data | Initial recommendation |
| --- | --- |
| Categories and infrequently changing public book metadata | Candidate with defined TTL and invalidation after edits |
| Public search results | Measure first; bounded keys include query/filter/page |
| Public book HTML | After rendering/indexing design, only if the whole response is public |
| Displayed available-copy count | Possible bounded staleness under a defined policy; handover rechecks database transactionally |
| Eligibility, fines, balances, permissions | Never authorize writes from stale data; initially avoid shared caching |
| Member/admin pages and data | User-private; no public/shared CDN cache |
| Activation/reset tokens and passwords | Never enter a public response cache |

## Proposed Controls

- Define source of truth, key, TTL, invalidation event, and outage behavior for each placement.
- Keys cover interface/requested language, actual book/category translation, D-033 fallback, and representation factors. Translation edits, `default_locale` changes, and hiding a book invalidate affected results; cache must not re-enable a deleted book.
- Invalidate affected book/loan/return data after successful transactions. Test fill/invalidation races.
- Public-read cache failure may fall back to source with measured impact; rate-limit counters and sessions have different semantics.
- Do not embed member identity, eligibility, or balance in cached public pages. Personalized responses are entirely private.
- Review frontend HTML and nested route-data headers so private data cannot enter shareable responses.
- Treat backend cache, HTML cache, and client storage as distinct layers with explicit policies.
- Keep cache dependencies in integration code, outside borrowing rules.

## Measurement and Tests

Test expiry, invalidation, user/language isolation, and store failure. Measure response time, hit ratio, and database query count. Compare cold/warm states in [load tests](011-load-testing.md).

## Open Decisions

Final placements, TTLs, shared-store package, race policy, and failure behavior remain unapproved.

## Reference

[NestJS caching, Keyv, Redis, and keys](https://docs.nestjs.com/techniques/caching), reviewed on 2026-11-24.
