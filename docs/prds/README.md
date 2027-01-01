# Mini-library Product Requirements

This directory is the continuing reference for product requirements and project decisions. It records owner-approved agreements and grows as new decisions are made.

Established: 2026-11-24.

## Product Objective

Let visitors search books and check availability. Let users register, verify email, sign in, borrow, and return under the agreed duration, concurrent-loan limit, and overdue fine. The library administrator confirms physical handover and receipt.

## Documents

| Document | Scope |
| --- | --- |
| [Decision register](decisions.md) | Approved decisions and change history |
| [User accounts](001-user-accounts.md) | Registration and sign-in |
| [Book catalog](002-book-catalog.md) | Search and availability |
| [Borrowing and returns](003-borrowing-and-returns.md) | Duration, limits, and return |
| [Overdue fines](004-overdue-fines.md) | Daily per-book fine |
| [Languages and SEO](005-localization-and-seo.md) | Arabic/English interface, multilingual metadata, and indexing |

## Current Approved Rules

- Register with name, email, and password; sign in with email/password; verify email before borrowing.
- Password recovery uses a time-limited, single-use emailed link.
- A sign-in ends after 1 day without activity or 7 days for members, and after 30 minutes or 8 hours for library and super administrators (D-036, D-040).
- Public title/author search supports partial matches without requiring an account.
- Book metadata includes title, short description, one or more authors, one category, optional cover, and available-copy count.
- Titles support multiple identifiable copies, each borrowed independently.
- Roles are member, library administrator and super administrator. Library administrators manage books and confirm handover/return. The super administrator only adds library administrators and stops or restores their accounts (D-039, D-040).
- The member requests a title; the loan starts at confirmed physical handover.
- Loans last 14 Cairo-local calendar days, with on-time return allowed through the due date's end.
- At most three copies may remain unreturned per member.
- At the limit, return at least one before borrowing again, subject to all other eligibility rules.
- An overdue copy or unsettled debt blocks new borrowing even below three; return remains allowed.
- Fines are EGP 5 per overdue calendar day per book, without a business cap, starting the day after the due date.
- Confirmed return stops accrual; unsettled debt remains.
- Each loan receives one cash payment for its full remaining amount after return, without grouping or installments. Record amount and date. Full/partial waivers require reason, actor, and time.

## Version-One Scope

Renewals, reservations, waiting lists, and electronic payment are deferred.

The interface initially supports Arabic/English. Book/category metadata is multilingual under D-032, and public book SEO is required. Security, caching, and testing are documented in [technical decisions](../tdrs/README.md).

## Approved Data Design

The [ERD](../Engineering/database/database.md) is approved in TD-055. D-033 approves at least one complete translation and fallback. D-034 approves soft deletion while preserving returns/history. D-035 approves multiple authors, one category, and search across translations. Add translations to extend metadata languages; the initial interface remains Arabic/English.

## Recording Future Decisions

1. Do not treat proposals or open questions as approved decisions.
2. Add approved decisions to the register with sequential ID, date, and source.
3. Update the related requirements document, or create a sequentially numbered document for a new topic.
4. Preserve superseded decisions and link replacements; update current requirements.
5. Update affected acceptance examples and keep this index consistent.
6. Keep unresolved details explicitly open rather than silently deciding them during implementation.

## Document Status

The original 18 questions were resolved: all recommendations were accepted except question 16's fine cap, replaced with no cap. The register connects answers to documents.

No question from that original list remains unanswered. Further detailed decisions may emerge and require owner approval. Documentation does not mean the system is implemented or technical design is complete.
