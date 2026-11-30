# Multilingual Catalog and Book Deletion Design

Date: 2026-11-26.

Status: Approved with TD-055 ERD. D-032 covers multilingual metadata, D-033 completeness/fallback, D-034 deletion, D-035 authors/categories. Approval is not database implementation.

This belongs to the [database design](database.md), not an independent database/model.

## 1. Identity Versus Translation

- A book is one metadata identity with translations and possibly physical copies. The ERD does not require a copy when creating a title.
- A category is one identity with a name in each available locale.
- Metadata translation creates no physical copy and does not prove the book's contents exist in that language.
- Editions and the printed text's language are separate questions, not automatically merged with title/description translation.
- Cover/category/copy references are shared here. Different covers per edition/language are not approved requirements.

All fields/diagrams are in [ERD section 5](database.md).

- deleted_by references the administrator account in users.
- At least one author is a write invariant, not guaranteed by FKs alone.
- D-035 approves one or more authors and one category; write paths must validate minimum authorship.
- Author names are not unique. Author-name translation and lost/maintenance copy states are outside this change.

## 2. Translation Tables

All fields/diagrams are in [ERD section 5](database.md).

- book_translations owns title/description; category_translations owns category name. Do not duplicate the same text in parent tables.
- Compound keys prevent duplicate owner/locale translations.
- Start with ar/en. Adding fr creates translation rows, not columns. Enabling French interface also needs UI translation/configuration.
- Locale codes are validated/normalized text from supported languages, not a fixed Arabic/English-only enum.
- default_locale selects a record's fallback metadata language, not printed-book language, and does not replace Arabic as default UI language.
- D-033 requires one complete translation minimum; add more gradually, without presumed automatic translation or mandatory bilingual entry.
- Use a complete requested translation when available; otherwise the complete default_locale translation, avoiding mixed title/description languages.
- The fallback translation must exist. Creating a record/translation, changing fallback, or deleting translations requires validation/appropriate transactions. Displayed FKs alone enforce neither minimum translation count nor fallback existence.
- Search registered translations without duplicate book results; design/measure locale-specific indexing later.
- Translation tables are approved for constraints/indexing/projection clarity. JSONB is a valid alternative with suitable validation/queries, not unsupported or inherently unindexed.

## 3. Approved Soft Deletion

Use deleted_at and deleted_by together: both null while active, both set on deletion. Store an actual timestamp and authorized administrator reference.

- Hide from public catalog/search/category results; block new requests/handovers.
- Apply to all copies via book state, without copying deletion timestamps to every copy.
- Earlier requests cannot be fulfilled after deletion; recheck at handover. Request closure/notification mechanics follow request-flow design.
- Existing loans remain returnable; fines/payments/waivers continue. Hiding does not stop overdue status or erase debt.
- Preserve translations/copies/requests/loans/financial records and links. Authorized history can read deleted books.
- Preserving references does not snapshot every past title before edits; metadata-at-operation snapshots are a separate decision if needed.
- Normal deletion never cascade-deletes copies/translations/history. Permanent purge/restoration are outside current scope.
- Active loans do not prevent hiding; new work is blocked while existing returns remain possible.
- Apply filtering to public catalog/new circulation, not indiscriminately to all queries where it could hide history or prevent returns.
- Coordinate deletion/handover using the same book-row lock and consistent lock order with rechecks; review executable details later.
- Availability stays derived; an idle copy does not make a deleted book borrowable.
- Invalidate affected cache and remove sitemap/catalog links. Direct-URL HTTP/indexing behavior follows book-page design.

## 4. Unified Versus Separate Translation Tables

Discussed with high-effort Astra 6 on 2026-11-26; TD-054 approves separation. Preserve these alternatives as rationale.

| Design | Benefit | Tradeoff |
| --- | --- | --- |
| Per-entity translations | Direct FKs, clear required fields, typed relations | Some repeated persistence code; combine results for cross-entity administration |
| Generic entity ID/type | Uniform extensible shape | Ordinary FKs cannot switch parent table based on type; needs additional ownership enforcement |
| One table with book/category FKs | Can retain referential integrity safely | Exactly-one-owner rule, conditional payload shape, and per-owner locale uniqueness |

- Generic book ID 999 does not prove the book exists. Unique type/ID/locale prevents duplicates, not orphan references.
- A unified two-FK table can require exactly one non-null owner. Unification is not inherently invalid/impossible.
- Per-owner locale uniqueness can use ordinary unique pairs under default NULL-distinct behavior. Partial unique indexes are an alternative, not mandatory here.
- Book title/description and category name differ; consolidation needs shared meanings or conditional rules. Nulls alone do not decide the design.
- Share locale validation/fallback/presentation without shared storage. A unified translation-management view can sit above two tables.
- Row count alone does not establish speed. Indexes/query shape/row width/selectivity/cache matter; appropriate indexes permit targeted lookup and the planner selects the actual plan.
- No benchmark was run. Measure real queries/data with EXPLAIN ANALYZE during implementation and explicit projections.
- Approved: separate tables for ownership/constraint/Prisma clarity, without claiming measured performance superiority.
- Revisit if a genuine shared translation workflow/permissions/review system arises. Saving one table or speculative future entities alone is insufficient.

## 5. Approved Decisions

| Topic | Decision |
| --- | --- |
| Storage | Separate book/category translation tables, TD-054 |
| Mandatory bilingual entry? | No; one complete translation minimum, D-033 |
| Missing requested locale | Full default translation for that book/category, D-033 |
| Deletion | Soft deletion blocks new work, preserves history/return, D-034 |
| Active loans block hiding? | No; existing returns/financial work remain possible, D-034 |

## References

- [Languages/SEO](../../prds/005-localization-and-seo.md).
- [Product register](../../prds/decisions.md).
- [PostgreSQL compound keys/constraints](https://www.postgresql.org/docs/current/ddl-constraints.html).
- [JSON types/indexing](https://www.postgresql.org/docs/current/datatype-json.html).
- [Index types](https://www.postgresql.org/docs/current/indexes-types.html).
- [Query plans](https://www.postgresql.org/docs/current/using-explain.html).
