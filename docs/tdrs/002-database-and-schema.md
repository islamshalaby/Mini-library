# Database and Model File Organization

Document: TDR-002.

Last updated: 2026-12-26.

## Status

PostgreSQL and Prisma are approved. Explanations of questions 5/6/9 led to approval of specific safe SQL where needed, functional model groups, and date-derived fines finalized at return. Split oversized group files under the 500-line limit. Related decisions: TD-005, TD-009, TD-010, TD-045.

Exact decimal money is approved; see [financial data](017-financial-data-and-fine-calculation.md).

Explicit select is tool-independent and covers records, nested relations, and write-returned records under [data-selection policy](013-data-selection-and-query-bounds.md).

## Why PostgreSQL

Accounts, titles, copies, loans, payments, and waivers have clear relationships. Related writes must succeed together, and concurrency must not double-lend a copy or exceed three loans.

Relational constraints, transactions, and concurrency controls fit these needs. A library does not inherently require SQL, but PostgreSQL is a justified choice here.

## Prisma Benefits and Boundaries

- Types derived from the schema source and migration tools. Prisma 8 calls that source the contract.
- Native multi-file schema support with cross-file relationships.
- No automatic solution to every loan race: design transactions, constraints, and retries correctly.
- Some constraints/locking may require explicit SQL in migrations or transactions; SQL is allowed when appropriate.

Explicit SQL is not a PostgreSQL defect: PostgreSQL executes SQL, while Prisma generates/accesses it. If the selected Prisma version cannot express a needed operation, use specific SQL through documented migration/query mechanisms. Parameterize untrusted values and select columns explicitly; never assemble SQL from client text.

## File-Splitting Alternatives

| Approach | Benefit | Cost |
| --- | --- | --- |
| One file per model | Direct location and small files | Many files for a small related group |
| One file per functional group | Read local relationships together | Split when the group grows too large |

Approved: functional grouping, splitting a model later if necessary under 500 lines.

For example, books/copies/authorship can share a catalog file, loans another, and identity/verification a third. Cross-file loan-user-copy relationships remain valid. Relationships do not require every transitively connected model in one giant file. These grouping examples do not define a final schema.

## Proposed Initial File Layout

| Backend path | Responsibility |
| --- | --- |
| `prisma/contract.prisma` | Required database capabilities, not all product models (Prisma 8; was `schema.prisma` with generator/data-source setup under Prisma 7) |
| `prisma/models/accounts.prisma` | Accounts and authentication/verification data |
| `prisma/models/catalog.prisma` | Books, copies, categories, authorship under the data design |
| `prisma/models/loans.prisma` | Requests, handovers, and returns |
| `prisma/models/billing.prisma` | Payments, waivers, and required fine facts |
| `prisma/models/audit.prisma` | Business operation history and actors |
| `prisma/migrations/` | One migration history |

These are proposed code-file names. TD-055 approves ERD table names/fields/relationships; filenames do not alter them. TDR-017 derives active fines and freezes gross fines at return, separately from payment/waiver.

Use Prisma's native multi-file feature, not a manual merge script. In Prisma 8, `apps/backend/prisma.config.ts` sets `contract` to a glob over `prisma/`, and every contract file starts with `// use prisma-8`. `prisma contract emit` turns those files into one `contract.json` and one `contract.d.ts`. Reviewed on 2026-12-26 against the Prisma ORM 8 documentation; reverify against the installed release.

## Product-Derived Requirements

- Copy exclusivity and the three-copy limit need concurrency protection; reading a count before writing is insufficient.
- Preserve payment/waiver amounts, actors, and history.
- Due dates/fines use Cairo calendar days, not 14 multiplied by elapsed hours per day.
- No business fine cap. Use exact decimals, avoiding floating-point money; precision/transport remain for design.
- Document locking, isolation, constraints, and indexes before implementing circulation.

## Translation Tables

TD-054 approved separate book/category translation tables with direct owner relationships. All diagrams are in the [single ERD](../Engineering/database/database.md). TD-055 later approved current fields, relationships, deletion, and fallback rules.

## Approved Data Design

TD-055 approved the current ERD on 2026-11-26. It is the diagram source of truth, not a created database/schema/migration.

- Thirteen tables owned by identity/catalog/circulation (TD-081 added `sessions`), with the keys, relationships, and nullable fields shown.
- Book translations contain title/description; category translations contain name. Compound owner/language keys and real owner FKs.
- Extensible text locale codes rather than one column per language. `default_locale` identifies fallback metadata; at least one complete translation must exist.
- One or more authors and one category per book. Physical copies are distinct from metadata translations.
- Administrator `deleted_at`/`deleted_by` soft deletion preserves history and blocks new requests/handovers without disabling returns/settlement.
- Optional shared `cover_ref` identifies a file, not image bytes or a relational key. Provider/reference format remain deferred.
- Borrower derives from the request. Request ID is unique in loans. A copy cannot have two open loans; protect counts/debt/availability using documented transactions/constraints.
- Direct per-loan financial records retain payments/waivers. One full-remaining payment after return; gross fine stays separate.
- Derive availability/balances from their facts, without duplicate counters or daily fine rows.

D-033 through D-035 define product behavior. Metadata translation does not create an edition or translate the book's contents.

## Selected Prisma Release — 2026-12-26

Owner answer, 2026-12-26 conversation (T008 grooming): build on Prisma 8. `prisma` 8.0.1 is the first stable release of version 8, published on 2026-12-22, and its PostgreSQL support is Generally Available. It accepts the pinned Node 26.13.1, TypeScript 6.0.3 and the project's ESM setup, so TD-058 selects it without an exception. Prisma 7.10.1 (supported until 2028-06-22) was the considered alternative; choosing it would have meant rewriting every query for a later upgrade.

What changes compared with the Prisma 7 wording used before this date:

| Prisma 7 | Prisma 8 |
| --- | --- |
| Generated `PrismaClient` and `@prisma/adapter-pg` | A client value from `postgres(...)` in `@prisma/orm-postgres`, using `pg` |
| `schema.prisma` | Contract files, such as `contract.prisma` |
| `prisma generate` | `prisma contract emit`, which needs no database |
| `$connect()` / `$disconnect()` | `connect()` / `close()` |

- Contract sources stay in `apps/backend/prisma/` (TD-010/TD-070). Emit into `apps/backend/src/platform/database/generated/`, inside `src/`, so the Nest build ships the files. Commit them; that directory alone is exempt from ESLint/Prettier (TD-065).
- Prisma 8 normally checks a signature stored in the table `prisma.signatures`. TD-070 allows no tables or migrations yet, so the check stays off until the first feature migration, which must turn it on.
- Emitting a contract that has no models is not documented. T008 verified on 2026-12-26 that it works and is reproducible, so no dummy model was added.

## Approved Connectivity Phase — TD-070

Owner answer, 2026-12-01 conversation approves [T008](../Engineering/Tasks/backend/T008-database.md), implemented on 2026-12-26: local PostgreSQL through repo Docker Compose, with separate development and isolated test databases. `DatabaseModule` under `apps/backend/src/platform/database/` exports a shared Prisma client provider per process, consumes ConfigService and uses Nest lifecycle hooks for connection/disconnection. All module imports remain named-only under TD-048; enable shutdown hooks through platform/bootstrap.

`DATABASE_URL` is a required secret with no default. Invalid configuration or an unreachable database must fail startup before listening, using TD-060-style safe diagnostics that never print the URL/credentials or raw driver errors. From T008 onward, real application startup requires reachable Compose PostgreSQL: development uses the development database, while startup tests/E2E use only the isolated test database. Never substitute the development database in tests or silently mock away this integration.

Database impact is Required for infrastructure/connectivity only. Configure the multi-file schema location `apps/backend/prisma/` under TD-010, but create no business models/tables, migrations or seeds. The layout examples above remain future feature examples, not T008 deliverables. No backfills, business transactions, constraint/index changes or retention changes are authorized; TD-055's ERD is implemented with features. Never assume existing developer data is disposable. Prisma 8 is selected as recorded above; reverify the exact releases and model-free contract emission at implementation under TD-058. This planning authorizes no database execution. T009 subsequently adds a read-only readiness ping using the same provider.

## Applying Migrations — TD-082

Owner answer, 2027-01-01 conversation: a person or a deployment step runs one command to apply pending migrations. The server never does it at startup, so a restart cannot change the tables, and two instances cannot start a change together. The end-to-end tests apply migrations to the disposable test database by themselves. Applying them at every startup was the alternative. [T018](../Engineering/Tasks/backend/T018-identity-tables.md) implements it.

## Remaining Implementation

[Current tables, fields, relationships, and consistency rules](../Engineering/database/database.md) are approved. Convert them into implementation after that phase begins, reviewing version-appropriate syntax.

Backend/database questions 1 through 9 are closed. TD-081 later settled email normalization and the session table. Remaining details include monetary precision, providers, compatible versions, and executable constraint/index/locking syntax. File examples are not generated Prisma files; no database was created by approval.

## References

Reviewed on 2026-11-24:

- [Prisma ORM 7 schema location and multiple files](https://docs.prisma.io/docs/orm/v7/prisma-schema/overview/location) (historical; Prisma 8 was selected on 2026-12-26).
- [Functional schema organization](https://www.prisma.io/blog/organize-your-prisma-schema-with-multi-file-support).
- [PostgreSQL transaction isolation](https://www.postgresql.org/docs/18/transaction-iso.html).
- [Prisma ORM 7 transactions and conflicts](https://docs.prisma.io/docs/orm/v7/prisma-client/queries/transactions) (historical).

Reviewed on 2026-12-26:

- [Prisma ORM release status](https://www.prisma.io/docs/orm/release-status) and [supported versions](https://www.prisma.io/docs/orm/supported-versions).
- [Client lifecycle and transactions](https://www.prisma.io/docs/orm/reference/transactions-and-runtime).
- [Splitting the contract across files](https://www.prisma.io/docs/orm/contract-authoring/psl-syntax#split-the-contract-across-several-files) and [the emitted files](https://www.prisma.io/docs/orm/contract-authoring/the-contract-artifact).
