# Interface Languages, Catalog Localization, and Book SEO

Document: PRD-005.

Last updated: 2026-11-26.

Status: Approved, including fallback rules approved with the ERD.

Related decisions: D-027, D-028, D-032, and D-033. D-029 preserves the superseded decision.

## Approved Requirements

- The initial interface supports Arabic and English. Arabic is the default interface language; an explicit route language is respected.
- Book titles/descriptions and category names are multilingual and extensible to additional languages. Metadata is not restricted to its original language or two fixed Arabic/English columns.
- Every book and category requires at least one complete translation. Both Arabic and English are not mandatory for every record.
- Each record has a default data language with an existing complete translation; it can differ from the default interface language.
- Show the requested translation when present; otherwise show the default-data-language translation in full. Do not combine a title in one language with a description in another because a translation is incomplete.
- Public book-page SEO is required in version one.
- Visitors can access catalog and book pages, excluding soft-deleted books. Member data and administrator functions remain protected.

## Acceptance Criteria

- Core interface functions, messages, labels, and errors work in Arabic and English.
- A book with both translations displays the requested language without changing its identity or copies.
- An Arabic-default book without English metadata displays its complete Arabic metadata when English is requested, without pretending an English translation exists.
- Categories follow the same fallback policy.
- Reject a book/category without a complete translation, a default data language without its translation, or deletion of a translation that violates either invariant.
- Adding a metadata language does not change database columns. Enabling that interface language additionally requires interface translation and configuration.
- Test Arabic, English, and mixed-language text directions. Borrowing and fine rules do not vary by language.
- Serve the actual public metadata in indexable pages; remove soft-deleted books from sitemaps and catalog links.

## Boundaries

Localization concerns metadata, not translation of the book's contents or a physical edition in every language. No automatic translation is assumed. Arabic/English is the initial interface scope, not a permanent limit on metadata languages.

Canonical URLs, language tags, duplicate-content indexing, and exact direct-URL responses for deleted books remain for book-page design. SEO work does not promise search ranking.

D-032 superseded D-029's original-language-only metadata rule. D-033 approved completeness and fallback. TD-054 approved separate translation tables; TD-055 approved the full ERD.

## References

- [Frontend rendering and localization](../tdrs/004-frontend.md).
- [Approved ERD](../Engineering/database/database.md).
- [Catalog localization and deletion](../Engineering/database/catalog-localization-and-lifecycle.md).
