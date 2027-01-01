# Product Decision Register

## Approved Decisions

| ID | Approval date | Decision | Document |
| --- | --- | --- | --- |
| D-001 | 2026-11-24 | New users can register; account holders can sign in. | [Accounts](001-user-accounts.md) |
| D-002 | 2026-11-24 | The initial flow described search after sign-in. D-012 supersedes that browsing scope and permits public browsing/search. | [Catalog](002-book-catalog.md) |
| D-003 | 2026-11-24 | The system supports borrowing and returning books. | [Borrowing and returns](003-borrowing-and-returns.md) |
| D-004 | 2026-11-24 | The loan period is 14 days. | [Borrowing and returns](003-borrowing-and-returns.md) |
| D-005 | 2026-11-24 | Each member may have at most three unreturned copies concurrently, not three lifetime loans. | [Borrowing and returns](003-borrowing-and-returns.md) |
| D-006 | 2026-11-24 | At the limit, return at least one of the three before borrowing another. | [Borrowing and returns](003-borrowing-and-returns.md) |
| D-007 | 2026-11-24 | Charge EGP 5 per overdue day per book separately. | [Fines](004-overdue-fines.md) |
| D-008 | 2026-11-24 | Use this directory to continuously record requirements and new project decisions. | [Index](README.md) |
| D-009 | 2026-11-24 | Question 1: Register with name, email, and password; sign in with email and password. | [Accounts](001-user-accounts.md) |
| D-010 | 2026-11-24 | Question 2: Email activation through a link is required before borrowing. | [Accounts](001-user-accounts.md) |
| D-011 | 2026-11-24 | Question 3: Recover a password through an emailed, time-limited, single-use reset link. | [Accounts](001-user-accounts.md) |
| D-012 | 2026-11-24 | Question 4: Browsing/search are public; borrowing requires sign-in. Supersedes the browsing scope of D-002. | [Accounts](001-user-accounts.md) and [Catalog](002-book-catalog.md) |
| D-013 | 2026-11-24 | Question 5: Search book titles and author names, including partial matches. | [Catalog](002-book-catalog.md) |
| D-014 | 2026-11-24 | Question 6: Show title, author, short description, category, optional cover, and available-copy count. | [Catalog](002-book-catalog.md) |
| D-015 | 2026-11-24 | Question 7: Multiple copies per title, each with a unique code; loans reference specific copies. | [Catalog](002-book-catalog.md) |
| D-016 | 2026-11-24 | Question 8: Initial roles are member and library administrator; only administrators add or edit books. D-039 supersedes the two-role scope; the book rule stays. | [Accounts](001-user-accounts.md) and [Catalog](002-book-catalog.md) |
| D-017 | 2026-11-24 | Question 9: Use Cairo-local calendar dates; the due date ends on handover date plus 14 days. December 1 handover is due at the end of December 15. | [Borrowing and returns](003-borrowing-and-returns.md) |
| D-018 | 2026-11-24 | Question 10: A member requests the book; administrator-confirmed physical handover starts the period, and the administrator confirms physical return. | [Borrowing and returns](003-borrowing-and-returns.md) |
| D-019 | 2026-11-24 | Question 11: Renewals are outside version one. | [Borrowing and returns](003-borrowing-and-returns.md) |
| D-020 | 2026-11-24 | Question 12: Reservations and waiting lists are outside version one. | [Borrowing and returns](003-borrowing-and-returns.md) |
| D-021 | 2026-11-24 | Question 13: An overdue copy blocks new borrowing until overdue copies are returned, even below three loans. | [Borrowing and returns](003-borrowing-and-returns.md) |
| D-022 | 2026-11-24 | Question 14: Unsettled debt blocks new borrowing until settlement; returns always remain possible without immediate payment. | [Borrowing and returns](003-borrowing-and-returns.md) and [Fines](004-overdue-fines.md) |
| D-023 | 2026-11-24 | Question 15: Overdue days follow Cairo-local dates; every day after the due date counts, even if return occurs at its beginning. | [Fines](004-overdue-fines.md) |
| D-024 | 2026-11-24 | Question 16: No fine cap. The proposed EGP 100 cap was not approved. | [Fines](004-overdue-fines.md) |
| D-025 | 2026-11-24 | Question 17: Administrators can grant full/partial waivers, recording reason, actor, and time. | [Fines](004-overdue-fines.md) |
| D-026 | 2026-11-24 | Question 18: Collect cash through the administrator and record amount/date; electronic payment is deferred. | [Fines](004-overdue-fines.md) |
| D-027 | 2026-11-24 | The initial interface supports Arabic and English. | [Languages and SEO](005-localization-and-seo.md) |
| D-028 | 2026-11-24 | Public book-page indexing and SEO are required in version one. | [Languages and SEO](005-localization-and-seo.md) |
| D-029 | 2026-11-24 | Historical decision: book metadata stays in its original language. D-032 supersedes this restriction with multilingual book/category metadata. | [Languages and SEO](005-localization-and-seo.md) |
| D-030 | 2026-11-26 | Every payment must trace to a specific loan fine, copy, and book. An unallocated member-level credit is insufficient. Table/allocation mechanics require separate technical approval. | [Fines](004-overdue-fines.md) |
| D-031 | 2026-11-26 | Cash payment occurs after confirmed return, once for the full remaining amount of one loan. Installments and combined multi-loan payments are outside version one; full/partial waivers remain available. | [Fines](004-overdue-fines.md) |
| D-032 | 2026-11-26 | Book/category metadata is multilingual, initially Arabic/English and extensible. Supersedes D-029; D-033 subsequently resolves completeness and fallback. | [Languages and SEO](005-localization-and-seo.md) |
| D-033 | 2026-11-26 | Each book/category requires at least one complete translation and a default data language with an existing translation. Use the requested translation when present, otherwise the complete default translation. Both Arabic and English are not mandatory per record. | [Languages and SEO](005-localization-and-seo.md) |
| D-034 | 2026-11-26 | Administrator soft deletion hides a book and blocks new requests/handovers, including earlier requests, while preserving copies, translations, history, returns, fines, payments, and waivers. Active loans do not prevent hiding. | [Catalog](002-book-catalog.md) and [Borrowing and returns](003-borrowing-and-returns.md) |
| D-035 | 2026-11-26 | A book has one or more authors and one category. Search registered title translations without duplicate results. The optional cover is shared by the book record. | [Catalog](002-book-catalog.md) |
| D-036 | 2027-01-01 | A sign-in ends after a period without activity or at a maximum age, whichever comes first. Members: 1 day and 7 days. Library administrators: 30 minutes and 8 hours. | [Accounts](001-user-accounts.md) |
| D-037 | 2027-01-01 | A user can be signed in from several browsers at once, each with its own session. Signing out ends only the current session. A successful password recovery ends every session of the account, and the user signs in again with the new password. | [Accounts](001-user-accounts.md) |
| D-038 | 2027-01-01 | An account keeps its role. A member account cannot become a library administrator, or the reverse. | [Accounts](001-user-accounts.md) |
| D-039 | 2027-01-01 | A third role, super administrator, manages library administrators from a dashboard: it adds them and stops their accounts. It does no library work, such as books, handovers, returns, payments or waivers. Its account is created by a seed. Supersedes the two-role scope of D-016. | [Accounts](001-user-accounts.md) |
| D-040 | 2027-01-01 | The super administrator has the same sign-in limits as a library administrator: 30 minutes without activity and 8 hours. It can restore a stopped account; the library administrator then signs in again and old sessions stay ended. For now it gives a new library administrator a temporary password and hands it over in person, until email is planned. | [Accounts](001-user-accounts.md) |
| D-041 | 2027-01-01 | The system generates a library administrator's temporary password at random and shows it to the super administrator once. It is valid for 24 hours, and the library administrator must replace it at first sign-in before doing any work; sessions opened with it then end. If a library administrator forgets a password, the super administrator can generate a new temporary one, which cancels the old password and ends all of the account's sessions. This does not restore a stopped account. | [Accounts](001-user-accounts.md) |
| D-042 | 2027-01-01 | Email addresses that differ only in letter case, surrounding spaces or equivalent character forms belong to the same account. | [Accounts](001-user-accounts.md) |
| D-043 | 2027-01-01 | The super administrator's password has at least 15 characters. The rule for members is decided with registration. | [Accounts](001-user-accounts.md) |

## Decision Sources

Owner statements below are translated into English; approval scope and historical dates are unchanged.

- D-001 through D-006 and D-008: the owner's initial Mini-library description.
- D-007: the owner clarified "EGP 5 for each overdue day for each book" after initially naming the amount.
- D-009 through D-026: answers to the original 18 questions: "I agree with your recommendations except question 16; leave it uncapped." Question numbers match the discussion.
- D-027/D-028: the owner required both interface languages and SEO. D-029 followed the clarification "Both interface languages, with book data in its original language."
- D-030: explicit rejection of member-level payment without identifying the loan, copy, and book. The first ERD proposal was never approved.
- D-031: approval of the preceding financial proposal: "The previous part is very good."
- D-032: explicit request for extensible multilingual books/categories. Soft deletion began as a proposal and was later approved in D-034.
- D-033 through D-035: explicit approval of the current ERD and request to synchronize product/technical documents: "Approve the ERD as it is." Choices explicitly left undecided in the ERD were not approved by implication.
- D-036: the owner chose limits for each role, with these values, from the options presented on 2027-01-01.
- D-037: the owner approved the three rules presented together on 2027-01-01.
- D-038: in the same answer the owner rejected changing a user's role, because turning a member into a library administrator makes no sense for the library.
- D-039: the owner proposed a seeded super administrator with a dashboard for adding library administrators, then chose managing them only, including stopping an account.
- D-040: the owner approved the proposed rules for the super administrator, including the seed rules, and replaced the emailed first-password link with a temporary password for now.
- D-041: the owner approved the four rules for temporary passwords presented together on 2027-01-01.
- D-042: the owner approved this rule together with the table design on 2027-01-01.
- D-043: approved together with the migration, hashing and sign-in limit settings on 2027-01-01.

## Decision Changes

| Change date | Previous decision | Current decision | Change and reason |
| --- | --- | --- | --- |
| 2026-11-24 | D-002 | D-012 | Public browsing/search approved through question 4; sign-in is not required for browsing. |
| 2026-11-26 | D-029 | D-032 | Multilingual book/category metadata with extensible languages became required. |
| 2027-01-01 | D-016 | D-039 | A super administrator was added so that library administrators can be added from the site. Registration creates only members, and D-038 rules out promotion. |

The EGP 100 fine-cap proposal was never approved. D-024 has required no cap since question 16 was resolved.
