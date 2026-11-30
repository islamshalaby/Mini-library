# User Account Requirements

Document: PRD-001.

Last updated: 2026-11-24.

Status: All decisions raised in this document are approved.

Related decisions: D-001, D-009, D-010, D-011, D-012, and D-016.

## Objective

Give each user an account linked to their loans and fines.

## Approved Requirements

- A new user can register with a name, email address, and password.
- Existing account holders sign in with email and password.
- Email verification through an activation link is required before borrowing.
- Visitors can browse and search without an account; borrowing requires sign-in and verified email.
- Password recovery sends a time-limited, single-use reset link to the account's email address.
- Version one has two user roles: member and library administrator. Self-registration does not grant administrator privileges.
- Each user's loans and fines are associated with their account so the borrowing rules can be enforced.

## Acceptance Criteria

- A new user can register with the approved fields and sign in with email and password.
- An unverified user can browse but cannot borrow until verification.
- A visitor can browse and search; requesting a loan prompts sign-in.
- An account holder can reset their password using a valid link sent to their email.
- A used or expired reset link is rejected.
- Borrowing limits and fines apply to the borrower, with users' records kept separate.

## Earlier Questions

Registration, activation, account recovery, and visitor browsing were resolved in answers to questions 1 through 4. Record future decisions in the [decision register](decisions.md).
