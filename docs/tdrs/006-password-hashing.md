# Password Storage

Document: TDR-006.

Last updated: 2026-11-25.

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
- Reset creates a fresh hash for the new password. Hash selection does not settle sessions or recovery-token design.

## Remaining Design

Argon2id is approved. Select the Node.js package/version and final parameters during authentication implementation and environment review. Comparison values are not final settings.

## References

Reviewed on 2026-11-24:

- [OWASP password storage and algorithm comparison](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
- [RFC 9106: Argon2 design and parameter selection](https://www.rfc-editor.org/rfc/rfc9106.html).
