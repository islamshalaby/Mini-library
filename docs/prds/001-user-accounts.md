# User Account Requirements

Document: PRD-001.

Last updated: 2027-01-01.

Status: All decisions raised in this document are approved.

Related decisions: D-001, D-009, D-010, D-011, D-012, D-016, and D-036 through D-043.

## Objective

Give each user an account linked to their loans and fines.

## Approved Requirements

- A new user can register with a name, email address, and password. Addresses that differ only in letter case, surrounding spaces or equivalent character forms are the same account.
- Existing account holders sign in with email and password.
- Email verification through an activation link is required before borrowing.
- Visitors can browse and search without an account; borrowing requires sign-in and verified email.
- Password recovery sends a time-limited, single-use reset link to the account's email address.
- Version one has three user roles: member, library administrator and super administrator. Self-registration creates members only.
- The super administrator manages library administrators from a dashboard: adding them and stopping their accounts. It does no library work, such as books, handovers, returns, payments or waivers.
- A stopped account cannot sign in and its current sessions end at once. Everything it recorded before is kept. The super administrator can restore the account; its old sessions stay ended.
- The system generates temporary passwords at random and shows each one to the super administrator once. A temporary password is valid for 24 hours and must be replaced at first sign-in, before any other work. Replacing it ends the sessions opened with it, and the library administrator signs in again.
- If a library administrator forgets a password, the super administrator can generate a new temporary one. That cancels the old password at once and ends all of the account's sessions. It does not restore a stopped account.
- For now, the super administrator gives a new library administrator a temporary password and hands it over in person. An emailed link may replace this once email is planned.
- A seed creates the super administrator. Its password is never stored in the code or the repository, and running the seed again neither adds an account nor changes the password. The password has at least 15 characters.
- Sign-in refuses further attempts for a while after too many: [TDR-008](../tdrs/008-security-and-rate-limiting.md#sign-in-limits--td-084) holds the numbers.
- A sign-in ends at the first limit reached. A member has 1 day without activity and 7 days at most; library and super administrators have 30 minutes and 8 hours. The maximum counts from sign-in. [TDR-023](../tdrs/023-sessions-and-sign-in.md) holds the technical design.
- A user can be signed in from several browsers at once. Signing out ends only the current session.
- A successful password recovery ends every session of the account. The user then signs in with the new password. Requesting recovery alone ends nothing.
- An account keeps its role; a member account never becomes a library administrator, or the reverse.
- Each user's loans and fines are associated with their account so the borrowing rules can be enforced.

## Acceptance Criteria

- A new user can register with the approved fields and sign in with email and password.
- Registering `Reader@Example.com` after `reader@example.com` is refused as an existing account.
- An unverified user can browse but cannot borrow until verification.
- A visitor can browse and search; requesting a loan prompts sign-in.
- An account holder can reset their password using a valid link sent to their email.
- A used or expired reset link is rejected.
- A member must sign in again once 1 day passes without activity, or 7 days pass since sign-in. For library and super administrators the limits are 30 minutes and 8 hours.
- Signing out in one browser leaves the other browsers signed in.
- After a successful password recovery, every browser that was signed in to the account must sign in again.
- The super administrator can add a library administrator and stop one. Members and library administrators cannot.
- A library administrator with a temporary password can only replace it; any other work is refused. After 24 hours the temporary password no longer works.
- A super administrator who tries library work, such as confirming a handover or recording a payment, is refused.
- Borrowing limits and fines apply to the borrower, with users' records kept separate.

## Earlier Questions

Registration, activation, account recovery, and visitor browsing were resolved in answers to questions 1 through 4. Record future decisions in the [decision register](decisions.md).
