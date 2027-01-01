# Approved Database Design

Status: ERD approved on 2026-11-26 in TD-055, including documented tables, fields, relationships, and rules. Payment traceability follows D-030/D-031; localization/deletion/catalog follows D-032 through D-035. TD-081 extended it on 2027-01-01 with the `sessions` table and account fields. Explicitly deferred choices remain unresolved.

Prepared: 2026-11-26.

The owner explicitly approved the current ERD and requested synchronized product/technical documents. Approval is for design, not a created database or executed migrations.

Prepared from approved requirements after high-effort Astra 6 discussion. No database, executable Prisma schema, or migrations were created.

## 1. Approved Requirements and Design Decisions

**Requirements the design must preserve:**

- Name/email/password accounts with member, library administrator and super administrator roles (D-039).
- Sign-in sessions with limits for each role (D-036, D-040).
- Verified email before borrowing and time-limited, single-use recovery links.
- Titles, identifiable physical copies, and requests before administrator-confirmed handover.
- At most three unreturned loans, with overdue/debt blockers.
- Fourteen Cairo calendar days; EGP 5 per overdue day per book, with no business cap.
- Derive active fines; freeze gross fine at confirmed return.
- Cash payments and full/partial waivers with reason/actor/time. Returns do not require payment.
- Each payment traces to a specific loan fine, copy, and book; unallocated member-level deductions are insufficient.
- Extensible multilingual books/categories; initially Arabic/English interface.
- One full-remaining payment per loan after return, in the direct financial table. Waivers remain distinct from cash.
- PostgreSQL, Prisma, exact decimal money, and explicit select.
- Separate book/category translation tables under TD-054; current fields/relationships approved in TD-055.

**Approved ERD decisions:**

- Thirteen tables without duplicate derived balances/counters: twelve under TD-055 and `sessions` under TD-081.
- One or more authors and one category per book.
- Text locale codes, not one column per language; one complete translation minimum and a default data language with an existing translation. Design executable validation later.
- Soft deletion preserves copy/loan/financial history and return/settlement while blocking new requests/handovers.
- Derive borrower identity from the loan's request without duplicating the member ID.
- Documented concurrency constraints/transaction protocol are approved as design; review executable syntax when creating the schema.

See the [glossary](../../GLOSSARY.md).

## 2. Tables and Ownership

| Table | Meaning | Owning module |
| --- | --- | --- |
| `users` | Account, identity, role | `identity` |
| `account_tokens` | Email-verification/password-reset links | `identity` |
| `sessions` | Signed-in browsers | `identity` |
| `categories` | Category identity/default data language | `catalog` |
| `category_translations` | Category name per locale | `catalog` |
| `books` | Title identity/shared metadata/soft deletion | `catalog` |
| `book_translations` | Title/description per locale | `catalog` |
| `authors` | Author metadata | `catalog` |
| `book_authors` | Book-author relationships | `catalog` |
| `book_copies` | Physical copies/unique codes | `catalog` |
| `borrow_requests` | Member request for a title | `circulation` |
| `loans` | Handed-over copy, dates, return, gross final fine | `circulation` |
| `financial_operations` | Per-loan payment/waiver, amount, actor, time | `circulation` |

Ownership concerns code/writes, not three separate databases.

## 3. Reading the Diagrams

- All ERDs live here in five views of one schema. Catalog/cover_ref are in section 5; discussion documents explain decisions without duplicate diagrams.
- Repeated table names refer to the same table.
- Reference-only occurrences show keys; full fields appear in their primary view.
- PK/FK/UK mean primary key, foreign key, and uniqueness.
- Zero-or-many relationships permit a parent before related rows exist.
- nullable marks optional fields; other displayed fields are required in this design.
- PostgreSQL types and UUID identifiers are selected, except `sessions.id`, which is a hash. Email normalization follows D-042. Review money precision and Prisma type mapping before implementation.

## 4. Accounts, Verification, and Recovery

```mermaid
erDiagram
    direction TB
    USERS ||--o{ ACCOUNT_TOKENS : owns
    USERS ||--o{ SESSIONS : "is signed in through"
    USERS {
        uuid id PK
        text name
        text email UK
        text password_hash
        user_role role
        timestamptz email_verified_at "nullable"
        timestamptz created_at
        timestamptz disabled_at "nullable"
        timestamptz temporary_password_expires_at "nullable"
    }
    ACCOUNT_TOKENS {
        uuid id PK
        uuid user_id FK
        token_purpose purpose
        text token_hash UK
        timestamptz created_at
        timestamptz expires_at
        timestamptz consumed_at "nullable"
    }
    SESSIONS {
        text id PK "SHA-256 of the identifier"
        uuid user_id FK
        timestamptz created_at
        timestamptz expires_at
        timestamptz last_active_at
        text mfa "nullable"
        jsonb metadata "nullable"
    }
```

- A user keeps the same role for the life of the account (D-038).
- Self-registration creates MEMBER, not LIBRARIAN. These logical role values are approved; map them in the executable schema. A seed creates the one starting SUPER_ADMIN (D-039, TD-081).
- `disabled_at` is set while a library administrator's account is stopped. `temporary_password_expires_at` is set while the password is temporary and says until when it works (D-039 through D-041). Both stay empty for the other roles.
- password_hash contains Argon2id output, never the raw password.
- Token purposes distinguish EMAIL_VERIFICATION and PASSWORD_RESET; these logical values are approved.
- Store only a random token's protected fingerprint; never persist/log the raw link token.
- A token is valid only if unconsumed/unexpired. Consume it and update the account atomically, preventing concurrent reuse.
- Before storing or looking up an email, the application trims it, applies Unicode NFC and lowercases it (D-042). Passwords are not trimmed/modified.
- `sessions` stores a hash of the identifier, never the identifier (TD-076). The official package's storage contract needs `mfa` and `metadata`; the project leaves them empty. See [TDR-023](../../tdrs/023-sessions-and-sign-in.md#tables--td-081).

## 5. Catalog, Copies, and Translations

TD-054 approves separate translation tables. TD-055 and D-033 through D-035 approve current fields/deletion/fallback. See [catalog details](catalog-localization-and-lifecycle.md).

```mermaid
erDiagram
    direction TB
    CATEGORIES ||--o{ BOOKS : classifies
    BOOKS ||--|{ BOOK_AUTHORS : credits
    AUTHORS ||--o{ BOOK_AUTHORS : contributes
    BOOKS ||--o{ BOOK_COPIES : has
    CATEGORIES {
        uuid id PK
        text default_locale
    }
    BOOKS {
        uuid id PK
        uuid category_id FK
        text default_locale
        text cover_ref "nullable"
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at "nullable"
        uuid deleted_by FK "nullable"
    }
    AUTHORS {
        uuid id PK
        text name
    }
    BOOK_AUTHORS {
        uuid book_id PK,FK
        uuid author_id PK,FK
    }
    BOOK_COPIES {
        uuid id PK
        uuid book_id FK
        text copy_code UK
        timestamptz created_at
    }
```

`cover_ref` optionally identifies a cover file, such as a storage path/key. It is neither a primary/foreign key nor image bytes stored in the row. Storage provider/reference format remain unresolved. An absent cover can display a default placeholder.

```mermaid
erDiagram
    direction TB
    BOOKS ||--|{ BOOK_TRANSLATIONS : translations
    CATEGORIES ||--|{ CATEGORY_TRANSLATIONS : translations
    BOOKS {
        uuid id PK
        text default_locale
    }
    BOOK_TRANSLATIONS {
        uuid book_id PK,FK
        text locale PK
        text title
        text description
    }
    CATEGORIES {
        uuid id PK
        text default_locale
    }
    CATEGORY_TRANSLATIONS {
        uuid category_id PK,FK
        text locale PK
        text name
    }
```

- Book title/description belong to its translation; category name belongs to its translation. No fixed column per language.
- Multiple authors, one category, soft deletion, and fallback are approved; details are in the linked catalog document.

## 6. Requests, Handover, and Return

```mermaid
erDiagram
    direction TB
    USERS ||--o{ BORROW_REQUESTS : requests
    BOOKS ||--o{ BORROW_REQUESTS : requested_title
    BOOKS ||--o{ BOOK_COPIES : has
    BORROW_REQUESTS ||--o| LOANS : fulfilled_by
    BOOK_COPIES ||--o{ LOANS : loan_history
    USERS ||--o{ LOANS : confirms_handover
    USERS o|--o{ LOANS : confirms_return
    USERS {
        uuid id PK
    }
    BOOKS {
        uuid id PK
    }
    BOOK_COPIES {
        uuid id PK
        uuid book_id FK
    }
    BORROW_REQUESTS {
        uuid id PK
        uuid user_id FK
        uuid book_id FK
        timestamptz requested_at
    }
    LOANS {
        uuid id PK
        uuid request_id FK,UK
        uuid copy_id FK
        uuid handed_over_by FK
        timestamptz borrowed_at
        date due_date
        numeric daily_fine_rate
        timestamptz returned_at "nullable"
        uuid returned_by FK "nullable"
        numeric final_fine_amount "nullable"
    }
```

**Requests and loans are distinct facts:**

- A request identifies member/title.
- A pending request neither reduces availability, starts the duration, nor reserves a copy.
- The administrator selects the physical copy at confirmed handover, creating the loan.
- A request has zero/one loan; unique request_id prevents double fulfillment.
- Loan existence indicates fulfillment. Rejection/cancellation/expiry states need later design; no invented enum implicitly expands product scope.
- Check eligibility at request and again at handover. Earlier acceptance does not guarantee availability later.

**Borrower and immutable references:**

- Derive borrower from the request, avoiding a repeated member ID in loans.
- Request owner/title and a historical copy's book affiliation are immutable.
- Loan request/copy references remain immutable after handover; replacing the request must not transfer debt/history to someone else.
- Final return facts cannot be edited/deleted outside an explicitly designed correction path. Payment/waiver remain separate from frozen gross fine.
- Transactionally verify the selected copy belongs to the requested title.
- Request/copy FKs alone do not prove their book IDs match. Stronger database enforcement needs appropriate composite keys/another mechanism in the executable design; the current FKs do not supply it automatically.
- Administrator references prove account existence, not authority; check permission at operation time.

**Dates and fines:**

- Handover/return are actual timestamps.
- due_date is the Cairo-local handover date plus 14 calendar days.
- Store daily rate EGP 5 from backend policy, not a client-supplied value.
- Before return, returned_at/returned_by/final_fine_amount are all null.
- On return, record all three together; final gross fine is zero or positive.
- Unpaid debt never blocks recording a return.

## 7. One Financial Table for Loan History

D-031/TD-053 approve consolidation and one full-remaining payment after return. TD-055 approves current fields/consistency; review executable syntax during implementation.

```mermaid
erDiagram
    direction TB
    BOOKS ||--o{ BOOK_COPIES : has
    BOOK_COPIES ||--o{ LOANS : loan_history
    LOANS ||--o{ FINANCIAL_OPERATIONS : financial_history
    USERS ||--o{ FINANCIAL_OPERATIONS : recorded_by
    BOOKS {
        uuid id PK
    }
    BOOK_COPIES {
        uuid id PK
        uuid book_id FK
    }
    LOANS {
        uuid id PK
        uuid request_id FK,UK
        uuid copy_id FK
        timestamptz returned_at "nullable"
        numeric final_fine_amount "nullable_until_return"
    }
    USERS {
        uuid id PK
    }
    FINANCIAL_OPERATIONS {
        uuid id PK
        uuid loan_id FK
        settlement_kind kind
        numeric amount
        uuid recorded_by FK
        timestamptz recorded_at
        text reason "nullable_for_payment"
    }
```

### Consolidated Record

financial_operations stores the event and loan reference together. Each row targets exactly one loan. Derive copy/book from that loan and borrower from its request. amount is this operation's amount, not a header total awaiting allocation. Retain actor/time/waiver reason.

There is no allocation table and no payment distributed across multiple loans.

### Record Types

**PAYMENT**

- Cash received for one loan.
- At most one payment per loan.
- Equals the full remaining amount after waivers, recorded after confirmed return/fine finalization.
- No fake cash payment when remaining debt is zero.

**WAIVER**

- Full/partial reduction with amount/reason/actor/time.
- Semantically separate from cash even in the same table.
- Per-loan attribution maintains a clear balance. A member-wide waiver can be represented by targeted loan rows within one transaction, without becoming grouped cash payment.
- Waiver timing before/after return remains explicitly deferred; the approved after-return restriction concerns cash payment.

### Why a Loan Has Multiple Financial Rows

A loan can have waiver history followed by one cash payment. Partial waivers may be recorded at different times under the waiver policy; operational flow details follow feature design. Multiple rows do not authorize installments: distinguish types and prohibit a second PAYMENT.

### Example: Fine with Waiver

An EGP 20 gross fine receives an EGP 5 waiver:

| Record | Loan | Kind | Amount |
| --- | --- | --- | --- |
| First | `L101` | `WAIVER` | EGP 5 |
| Second | `L101` | `PAYMENT` | EGP 15 |

EGP 15 settles the full remainder, not a partial payment. Outstanding becomes zero while retaining gross fine and both records. A full waiver creates only a waiver record.

### Example: Two Books

| Loan | Copy | Gross fine | Waiver | Separate payment | Remaining |
| --- | --- | --- | --- | --- | --- |
| `L101` | `C17`, first book | EGP 20 | EGP 5 | EGP 15 | Zero |
| `L102` | `C28`, second book | EGP 10 | Zero | EGP 10 | Zero |

Do not create one EGP 25 operation covering both. Reborrowing the same copy leaves old financial records attached to the old loan.

### Required Guarantees

- Loan reference is mandatory/immutable after recording.
- Operation amounts are positive/exact; waiver reason is mandatory.
- Payment requires returned/finalized loan and the full outstanding remainder at execution.
- Reject a second payment without preventing allowed waivers.
- A waiver cannot exceed current loan debt.
- Recheck/write payment or waiver transactionally under member/loan locking.
- FKs prove loan/actor existence, not balance/authority/return state; operation checks enforce these.
- Never delete/rewrite financial facts outside an explicitly designed correction path.
- Payment uniqueness prevents duplicates; define repeated-request responses before implementing that path.

### Balance Calculation

Before return, derive gross fine from today's date/due date; eligibility blockers remain. After return, use the frozen gross fine. Subtract related waivers/payments per loan; sum loan remainders for member debt. Do not create a parallel balance or daily fine table.

The broader header/allocation alternative is compared in [payment research](payment-workflows-research.md). Revisit if one cash event must cover multiple loans. Partial-payment policy is independent of table count; D-031 excludes it from version one.

## 8. Integrity Constraints

| Rule | Approved design guarantee |
| --- | --- |
| No duplicate account email | Unique normalized email |
| Stopping and temporary passwords only for library administrators | Row constraint: both fields are empty unless the role is LIBRARIAN |
| No session without an account | Mandatory user reference, deleted with the user |
| No duplicate token fingerprint | Unique fingerprint plus expiry/atomic consumption |
| No duplicate copy code | Unique copy code |
| No duplicate book-author link | Composite link-table key |
| No double request fulfillment | Unique request reference in loans |
| No simultaneous loans for one copy | Partial unique index on unreturned copy loans |
| Consistent return/final fine | Row constraint linking return timestamp/actor/final amount |
| Valid money | Exact finite decimals, no special values, at most two fractional places; positive operations/nonnegative fine |
| Payment traceability | Mandatory loan reference, deriving copy/book/borrower |
| One payment per loan | Partial uniqueness for PAYMENT rows only |
| Valid chronology | Token expiry after creation; return not before handover |
| Retained history | Restrict deletion of accounts/requests/copies referenced by loan/settlement history |

Illustrative, not executed:

```sql
CREATE UNIQUE INDEX loans_one_open_per_copy
ON loans (copy_id)
WHERE returned_at IS NULL;
```

The following illustrates payment uniqueness while permitting waiver rows; it implements the approved constraint conceptually, not an executed migration:

```sql
CREATE UNIQUE INDEX financial_operations_one_payment_per_loan
ON financial_operations (loan_id)
WHERE kind = 'PAYMENT';
```

Uniqueness does not prove the amount equals debt or the loan was returned; the transaction checks those. Future reversal/correction design requires explicitly revisiting policy/constraints.

Partial copy uniqueness permits historical loans. Member counts/balances span rows/tables; ordinary CHECK cannot enforce them alone.

Restricted FKs alone do not prevent deleting loans or leaf financial records. Preserving history, reference immutability, and finalized facts also needs permissions/write-path controls and possibly additional executable constraints.

Money is exact EGP. Unbounded-precision numeric is a discussion candidate with fraction/special-value controls; verify Prisma mapping at implementation. Technical storage limits are not a business fine cap.

## 9. Transactions and ACID

PostgreSQL transactions do not automatically enforce product invariants; constraints, transaction scope, and concurrency design are required.

| Property | Library effect |
| --- | --- |
| Atomicity | Return confirmation and gross-fine freezing succeed/fail together |
| Consistency | Keys/uniqueness/checks plus operation rules prevent invalid state |
| Isolation | Competing requests cannot all rely on stale eligibility/copy reads |
| Durability | Reliable commit persistence and backup/restore planning |

**Handover protection:**

- One transaction locks the member, then required request/copy records in a consistent deadlock-avoiding order.
- After locking, re-read account/verification/count/overdue/debt/copy/book and ensure the book is not soft-deleted.
- Reject at three unreturned loans, any overdue loan, or debt.
- Insert loan with due date/rate/administrator; partial uniqueness also protects the copy.

**Return and settlement:**

- Every eligibility-changing write follows the same member-lock/order protocol transactionally.
- Return closes the loan/freezes gross fine without inventing a payment.
- Recalculate loan remainder under lock before a financial write; concurrent operations cannot reuse an old balance.
- Payment verifies return/finalization/no earlier payment, then records the entire remainder. Waivers use a distinct type.
- Protect verification/reset-token consumption against reuse in its account transaction.
- Choose isolation/conflict/retry implementation per path; default isolation is not assumed sufficient for every query pattern.
- All authorized write paths follow this protocol. Count-then-insert outside protected transactions does not enforce three.

Tests: a member with two loans and two concurrent handovers ends with at most three. Two members competing for one copy produce one successful loan only.

## 10. Indexes and Reads

- Index `sessions.user_id` to end every session of an account. The daily cleanup scans the table once; add an index for it only if measurements show a need.
- Index book/copy/request references, member request dates, and per-loan financial history according to actual queries.
- Unique request IDs support loan lookup; partial copy indexes support availability.
- Validate partial-title/author search and normalization against query plans; the ERD does not automatically choose a search extension.
- Compute counts/sums in the database with paginated outputs, not by loading every row.
- Explicit select remains mandatory for records/relations/returned writes. Projection does not replace appropriate indexes/query shapes.

## 11. Project Organization

| Proposed Prisma group | Tables |
| --- | --- |
| `identity.prisma` | Accounts/tokens/sessions |
| `catalog.prisma` | Books/categories/translations/authors/copies/link table |
| `circulation.prisma` | Requests/loans |
| `settlements.prisma` | Direct financial history; still owned by circulation |

Use native multi-file Prisma and one migrations directory. A schema file does not imply a separate NestJS module.

Actor/time/reason fields preserve handover/return/payment/waiver facts. Review any additional general audit design with operations before implementation. Pino is not financial history.

No electronic-payment/reservation/waiting-list/renewal tables exist in this scope. TD-076 and TD-081 approve sessions in PostgreSQL. Do not add Redis or cover providers before their decisions.

## 12. Settled and Deferred Details

| Topic | Decision | Status |
| --- | --- | --- |
| Authors | One or more through a link table | D-035/TD-055 approved |
| Category | One per book | D-035/TD-055 approved |
| Translations | Separate owner tables, compound owner/locale keys | TD-054/TD-055 approved |
| Completeness/fallback | One complete language minimum; full default translation when requested locale is absent | D-033 approved |
| Book deletion | Soft deletion blocks new work, preserves returns/history, allowed with active loans | D-034 approved |

The ERD is approved. Additional request states, waiver timing, financial correction, book restoration/purging, cover provider, money precision, and deployment settings remain explicitly deferred for their features.

## References

External sources reviewed on 2026-11-26; this document pins neither PostgreSQL nor Prisma versions.

- [Accounts](../../prds/001-user-accounts.md).
- [Catalog](../../prds/002-book-catalog.md).
- [Loans/returns](../../prds/003-borrowing-and-returns.md).
- [Fines](../../prds/004-overdue-fines.md).
- [Money/fine calculation](../../tdrs/017-financial-data-and-fine-calculation.md).
- [Backend architecture](../architecture/002-backend-architecture.md).
- [PostgreSQL transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html).
- [Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html).
- [Partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html).
- [Isolation](https://www.postgresql.org/docs/current/transaction-iso.html).
- [Date/time](https://www.postgresql.org/docs/current/datatype-datetime.html).
- [Numeric types](https://www.postgresql.org/docs/current/datatype-numeric.html).
