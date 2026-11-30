# Book Catalog Requirements

Document: PRD-002.

Last updated: 2026-11-26.

Status: All decisions raised in this document are approved.

Current related decisions: D-012, D-013, D-014, D-015, D-016, and D-032 through D-035. See the register for the superseded scope of D-002.

## Objective

Help users find a book and determine whether they can borrow it.

## Approved Requirements

- The catalog is publicly browsable and searchable without an account.
- Search supports book titles and author names, including partial matches.
- Show the title, author, short description, category, optional cover, and available-copy count.
- Users can determine whether a title exists in the catalog.
- Distinguish catalog presence from current availability; a listed title is not necessarily available to borrow.
- A title can have multiple physical copies. Each has a unique copy code, and a loan references a specific copy.
- Availability reflects borrowable copies. For example, three copies with two on loan leave one available.
- A user can proceed from an available book to a borrow request, subject to sign-in, verified email, and the [borrowing rules](003-borrowing-and-returns.md).
- Only library administrators may add or edit books.
- Books and categories have multilingual metadata under the [localization requirements](005-localization-and-seo.md), with at least one complete translation and a default data language.
- A book has one or more authors and exactly one category. Duplicate author-book links are prohibited.
- Search registered title translations without duplicating the book in results. Author-name and partial-name search remain required.
- The cover is optional and shared by the book record; a default cover may be shown when absent.

## Acceptance Criteria

- A matching book can be found and its availability identified.
- No matching results produce a clear no-results message.
- Users can distinguish an absent title from a listed but currently unavailable title.
- Partial title or author-name matches return the book.
- Three copies with two on loan show one available.
- A missing cover does not prevent display.
- A multi-author book remains one catalog title.
- Matching multiple translations of one book does not duplicate its result.
- A soft-deleted book is hidden and cannot accept new requests or handovers; its existing loans remain returnable and financially settleable.
- Ordinary members cannot add or edit books.

## Approved Book Deletion

- A library administrator soft-deletes a book; record the timestamp and actor.
- Hide it from the catalog, search, category results, and sitemap. Block new requests and handovers for all its copies.
- Hiding is allowed while loans remain active. Authorized users can still process returns, assess fines, record payments and waivers, and access history.
- A request created before deletion cannot be handed over afterward; recheck the book at handover.
- The book-deletion operation does not cascade-delete copies, translations, requests, loans, or financial records.
- An unborrowed copy does not make a deleted book borrowable again.
- Restoration, permanent purging, and lost or maintenance copy states are outside this decision.

These rules were approved in D-034 with the ERD in TD-055. See the [design explanation](../Engineering/database/catalog-localization-and-lifecycle.md).

## Earlier Questions

Search, displayed data, physical copies, and catalog management were resolved in questions 5 through 8. Visitor browsing was approved in question 4.
