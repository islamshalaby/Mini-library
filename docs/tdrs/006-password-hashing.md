# Password Storage

Document: TDR-006.

Last updated: 2027-01-01.

Related decision: TD-019, approved through shortlist question 1 on 2026-11-25.

## Owner's Question

The owner suggested Argon and asked about an alternative they remembered. bcrypt is the likely comparison, without asserting that it was the intended name.

## Correct Terminology

Store passwords using a password-specific hash, not encoding such as Base64 or reversible encryption. At sign-in, verify the supplied password against the stored hash; do not recover the original password.

## Approved Choice

Use Argon2id on the backend with an independent random salt for each password, retaining the encoded hash and its parameters. Adjustable memory as well as computation cost raises the expense of bulk guessing after hash leakage. OWASP recommends it for new projects. bcrypt remains used in existing systems and is not broken merely because a newer alternative exists.

bcrypt commonly limits inputs to 72 bytes, which differs from character count, particularly with Arabic text. Argon2id does not remove the need for an input-length policy and protection against repeated sign-in attempts.

## Proposed Implementation Requirements

- Benchmark memory, time, and parallelism on the target server under expected concurrency; higher values are not automatically suitable.
- One OWASP minimum starting profile is 19 MiB, two iterations, and parallelism 1. This is not the project's final approved configuration.
- Use a trusted library for hashing, verification, and salts; allow cost upgrades after successful sign-in when needed.
- Isolate hashing/verification behind a contract used by authentication logic, consistent with Clean Architecture.
- Never store raw passwords or log them; protect transport during operation.
- Reset creates a fresh hash for the new password. Hash selection does not settle recovery-token design. [TDR-023](023-sessions-and-sign-in.md) settles sessions and keeps Argon2id.

## Approved Settings — TD-083

Owner answer, 2027-01-01 conversation:

| Setting | Value |
| --- | --- |
| Memory | 64 MiB |
| Passes | 3 |
| Hashes at once | 2; others wait |

- Approved with [T019](../Engineering/Tasks/backend/T019-password-hashing-and-super-admin-seed.md) the same day: parallelism 1, and `crypto.argon2`, built into Node since 24.7.0, so no package is added. The stored text names the algorithm and its cost, so the cost can change later without new passwords.
- The memory is used only while a hash is computed, at sign-in or when a password is set. The stored text is about 100 characters.
- Measured for one hash on the development machine with Node 26.15.1: about 205 ms. 19 MiB with 2 passes, the OWASP minimum and the alternative, took about 41 ms.
- Measure again under simultaneous sign-ins on the real server before production. If its memory is too small, ask the owner before choosing the lighter setting.

## References

Reviewed on 2026-11-24:

- [OWASP password storage and algorithm comparison](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
- [RFC 9106: Argon2 design and parameter selection](https://www.rfc-editor.org/rfc/rfc9106.html).
