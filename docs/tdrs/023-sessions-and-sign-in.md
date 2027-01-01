# Sessions and Sign-in

Document: TDR-023.

Approved: 2027-01-01, for the decisions below. [Open decisions](#open-decisions) lists the rest.

Related decisions: TD-076 through TD-084 and D-036 through D-043. TD-009, TD-019, TD-048, TD-058, TD-064 and TD-070 remain binding.

Source: owner answers, 2027-01-01 conversation, after consulting the planning Advisor `gpt-6.3-astra` with high effort. This is planning. No package, table or sign-in code exists because of this document.

## Server-Side Sessions — TD-076

After a correct email and password, the backend creates a session row in PostgreSQL and the browser keeps a random identifier in a protected cookie. Only a hash of the identifier is stored. Each request that needs a signed-in user is checked against that row.

Version one serves one website through one backend. Sessions and their cleanup use neither Redis nor a job queue. This does not decide other uses of them.

| Alternative | Why it was not chosen |
| --- | --- |
| Short-lived JWT with a rotating refresh token | Its main benefit is several services that verify users on their own, and the project has one. It needs signing keys, coordinated renewal and extra checks to end access immediately. |
| One long-lived JWT with nothing stored | A copied token keeps working until it expires. |
| The session itself in Redis | Redis deletes expired keys by itself, but sign-in would depend on a new service and its stored data. |

OWASP recommends server-side sessions for traditional web applications unless the architecture specifically needs JWTs. Another mechanism can be added later, for example for a mobile application.

Sessions alone do not end access when something changes. Each flow must do it, as [Ending Sessions](#ending-sessions--d-037) describes.

## Lifetimes — TD-077, D-036 and D-040

| Role | Without activity | Maximum from sign-in |
| --- | --- | --- |
| Member | 1 day | 7 days |
| Library administrator | 30 minutes | 8 hours |
| Super administrator | 30 minutes | 8 hours |

- The first limit reached ends the session. The backend enforces both; the cookie's own lifetime is not the control.
- Administrators record cash and grant waivers, so a misused session costs more.
- A longer member session, 7 days without activity and 30 days at most, was considered. No recorded need supports it, and the values are easy to extend.

## Ending Sessions — D-037

- Each browser has its own session, and a user can have several at once.
- Signing out ends only the current session.
- A successful password recovery ends every session of the account and does not sign the user in. Requesting recovery ends nothing.
- No session ends because of a role change, since an account keeps its role (D-038).
- Stopping a library administrator's account ends all its sessions (D-039). Restoring the account does not bring them back (D-040).
- Generating a new temporary password for a library administrator ends all sessions of the account. Replacing a temporary password ends the sessions opened with it (D-041).
- Apart from replacing a temporary password, changing the password while signed in and signing out of every browser at once are not in the requirements.

## Removing Expired Sessions — TD-077

An expired session is refused on every request, whether or not its row still exists. Deleting rows is housekeeping.

- A scheduled task deletes every session past either limit of its user's role, once a day at 04:00 in the `Africa/Cairo` time zone, written explicitly. It uses `@nestjs/schedule`, whose timers live in the backend process.
- 04:00 is away from midnight, when Egypt's clock changes. If the backend is down at that time, the next run removes everything that has expired since.
- Implementation note, not an owner decision: with several backend instances, each one runs the task. Repeating the deletion does not change the result.
- Considered: deleting at every sign-in, deleting every hour, and one delayed queue job for each session. The proposed queue on Redis needs a way to recover lost jobs, for example a periodic cleanup. Review the daily run if the table grows.

## Official Package — TD-078

Use NestJS's `@nestjs/authentication` for sessions, following TD-064. Writing the same parts ourselves was the alternative.

- Reviewed on 2027-01-01: version 1.1.0, peer range NestJS `^12.0.0`; 1.0.0 was published on 2026-12-04. Verify the release again at implementation under TD-058.
- It provides the session identifier and its hash, the cookie, a guard that requires sign-in unless a route is public, and contract tests for the storage code. It ignores the session cookie on writes from untrusted origins.
- The project writes the PostgreSQL storage through Prisma 8, the limits for each role, the daily deletion, and tests of its own behavior. The package has one pair of limits for every user. [Tables](#tables--td-081) says how the role limits are applied.
- Passwords keep Argon2id (TD-019). The package's default is scrypt, and it accepts another hasher.
- `forRoot()` registrations of this package and of `@nestjs/schedule` live in named registration files (TD-048).
- This choice covers sessions only. The package also offers email verification and password reset, but its token storage differs from the approved `ACCOUNT_TOKENS`: it deletes a used token and keeps the email address. Using that part needs an approved ERD change first.

## Tables — TD-081

The [ERD](../Engineering/database/database.md#4-accounts-verification-and-recovery) shows the fields. No table exists yet, so there is no data to convert.

- `users` gains the `SUPER_ADMIN` role, `disabled_at` and `temporary_password_expires_at`. A row constraint keeps both fields empty unless the role is `LIBRARIAN`.
- `sessions` is new. Deleting a user deletes its sessions; the site has no way to delete a user.
- Email is normalized by one function in the application. The database has the unique constraint but no check for the normalization, because the two sides may normalize differently.

Approved rules for the implementation (owner answer, 2027-01-01 conversation). Another implementation is fine if it passes the same cases. Each item needs a test:

- The storage code returns a session with the current user and the activity time it read. The package changes the activity time in memory before the provider runs, so the original value is kept separately. The provider then refuses a session past its role's limits, a stopped account, or an expired temporary password.
- Recording activity is one conditional update that also requires the session to be within both limits of its role, using the request time the package passes. So a simultaneous request cannot revive an expired session.
- Changing or regenerating a password, or stopping an account, updates the user and deletes the sessions in one transaction that locks the user's row.
- Creating a session is one transaction: it locks the same row, checks that the password hash and the account state are still the ones sign-in verified, and only then inserts the session. The cookie is issued after the commit.
- The package's storage tests use made-up user identifiers. A test adapter creates real users for them, and the foreign key stays.

## Passing the Cookie — TD-079

The browser talks only to the frontend server, whose loaders and actions call the backend.

- The backend creates, changes and clears the session cookie. The frontend server passes it to the browser unchanged, and sends it back to the backend with the requests that need it.
- The frontend server passes only the session cookie, never every cookie it receives.
- A separate cookie made by the frontend server was the alternative. It splits the responsibility and needs extra work to fit the package, which reads the identifier from its own cookie.

## Refusing Forged Requests — TD-080

Another site can make a signed-in visitor's browser send a request to ours, with the session cookie attached. So the frontend server checks where every write request came from, sign-in included.

- `Sec-Fetch-Site` is the main signal and `Origin` the fallback when it is absent. One missing header is acceptable when the other proves the source.
- "Our own site" means the same scheme, host and port. Another subdomain does not count.
- It refuses a request from another site, one with no proof of its source, and one whose headers contradict each other.
- The check targets modern browsers. Some old browsers and tools will be refused.
- A secret token with every write request was the alternative, either added to this check or used while accepting unknown sources. It is a second layer, but each write needs it, and sign-in would need one before a session exists. OWASP accepts the source check with a fallback for sites that target modern browsers.

Measured on 2027-01-01 with the built frontend: React Router refuses a full foreign `Origin`, but lets through a request with no source headers and one with only `Sec-Fetch-Site: cross-site`. Its own check is therefore not enough. No page accepts a submission yet.

### Referrer Policy Kept

TD-075's `Referrer-Policy: no-referrer` stays (owner answer, 2027-01-01 conversation). With it, Chromium sent an explicit `Origin: null`, which is different from a missing header, with a form submitted without the page's JavaScript. React Router refuses that value.

- Accepted effect: a form from our own page can be refused if it is sent before the page's JavaScript has loaded, or with JavaScript turned off. Sign-in may therefore need JavaScript, depending on the browser.
- Alternatives: `strict-origin` sends only the site's name, also to other sites. `same-origin` sends the full address, including a recovery token, to our own servers only.

## Open Decisions

- Email-token storage and the mail tool.
- For deployment: the public address of the site and the address of the frontend server that the backend trusts. Behind an HTTPS proxy or on separate machines, writes are refused or visitors share one limit until both are configured.

## References

Reviewed on 2027-01-01:

- [OWASP JSON Web Tokens](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html).
- [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).
- [NestJS authentication](https://docs.nestjs.com/security/authentication).
- [NestJS task scheduling](https://docs.nestjs.com/techniques/task-scheduling).
