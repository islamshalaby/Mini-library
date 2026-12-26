# Explicit Data Selection and Query Bounds

Document: TDR-013.

Last updated: 2026-11-26.

## Approved Decision

Database records must be fetched with explicit select. Do not fetch every column by default and discard unwanted fields in application code.

This rule applies to any data-access tool. Prisma was subsequently approved in TD-009, but projection policy is tool-independent; pin its exact version at setup.

## Data-Access Rules

- Every single-record/list read explicitly selects fields required by its use case.
- Explicitly select fields inside relations too. Do not implicitly load full relations or substitute a broad include.
- Prisma omit does not replace select; adding a model column must not expose it automatically in responses.
- Writes returning records also select necessary result fields, or use a suitable non-returning operation. Do not fetch complete rows merely to obtain IDs.
- Explicit SQL names required columns/values, forbids SELECT * and RETURNING *, and safely parameterizes values.
- Request counts/aggregates/existence directly instead of fetching rows for in-memory computation. Use the projection/aggregate shape supported by the API; do not require a literal select option on operations that lack it.
- COUNT(*) returns a count; it is not a prohibited all-column SELECT *.
- Row authorization/scope in where is independent of projection; select does not authorize another user's rows.

## Sensitive Data

Select password hashes only in the verification path that needs them; there is no exception permitting a full user fetch. Never expose that internal result to API/SSR/logs/public cache.

Define purpose-specific named projections when actual reuse exists, such as public book display versus internal authentication. A giant shared select containing every column circumvents minimization and is not acceptable.

## Illustration

The following Prisma ORM 8 syntax illustrates the principle only. Model/field names and page size are examples, not approval of a schema or final limit:

```typescript
const books = await db.orm.public.Book.select('id', 'title')
  .where((book) => book.categoryId.eq(categoryId))
  .orderBy((book) => book.id.asc())
  .limit(pageSize)
  .all();
```

Validate pageSize at the application boundary and enforce an agreed maximum before use.

## Proposed Complementary Performance Requirements

- Paginate/bound book, loan, and history lists; two selected columns can still fetch millions of rows.
- Allowlist filtering/sorting fields and bound relation depth/volume. Reject arbitrary client-built query structures.
- Review indexes, plans, repeated queries, N+1 behavior, and response size before introducing cache.
- Evaluate query timeouts and connection-pool size with operations design.

Projection reduces transferred data, application memory, and leakage risk. It does not by itself prevent table scans or fix a slow query.

## Proposed Enforcement

Concentrate database access in persistence adapters, with review and suitable type/static checks for missing projections or unrestricted relations. Test returned fields and sensitive paths. Text search alone can miss composed queries and does not replace review.

Choose version-compatible enforcement tooling at setup. The rule is binding before automation exists.

## Reference

[Prisma ORM 8: reading data and selecting fields](https://www.prisma.io/docs/orm/fundamentals/reading-data), reviewed on 2026-12-26. The illustration used Prisma ORM 7 syntax until TD-009 selected Prisma 8 on that date.
