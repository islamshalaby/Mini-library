# Input Validation and Data Contract Boundaries

Document: TDR-012.

Last updated: 2026-11-29.

## Approved

Backend input validation is an explicit requirement. The owner approved Zod on 2026-11-25. The class-validator comparison explains the choice; it does not authorize adding an alternative automatically.

## Comparison

| Option | Project benefit | Cost and boundaries |
| --- | --- | --- |
| class-validator with class-transformer | Common documented NestJS DTO/ValidationPipe path and tooling | Runtime classes/decorators belong at HTTP boundaries, not the domain; shared frontend classes are not the selected plan |
| Zod | NestJS-independent schemas, inferred types, and useful shared transport contracts | Requires documented version-specific integration and explicit separation of shared, form-only, and backend-only data |
| Valibot | Independent schemas compatible with Standard Schema | No current requirement favors it over the main options |

Both main options can provide the required checks. A library name guarantees neither route coverage nor correct business rules.

Sharing code is not exclusive to Zod: class-validator classes can also be shared with appropriate configuration. Zod was chosen for independent schema style, not because the alternative cannot reject extra properties or validate strings. Monorepo, Zod, and a small public-contract package are approved; design each contract with its operation under [repository organization](016-repository-organization.md).

## Astra 6 Discussion

The agents recommended Zod for small public transport contracts; the owner subsequently approved it. Verify documented/tested integration with the selected NestJS version. Reviewed NestJS docs describe StandardSchemaValidationPipe alongside class-based ValidationPipe, plus OpenAPI generation from supported schemas. Do not assume these features exist in every older release.

class-validator/class-transformer remains a valid historical alternative, but Zod is selected. An integration problem must be documented/resolved, not silently used to replace the approved library. DTO classes at web boundaries do not themselves violate Clean Architecture.

Zod approval does not require sharing all backend schemas. Keep shared contracts small and safe rather than building a large reuse package by default.

## Approved HTTP Integration — TD-068

Owner answer, 2026-12-01 conversation: use Nest's built-in `StandardSchemaValidationPipe` with Zod, registered as an `APP_PIPE` provider in the owning HTTP module. The lead verified installed `@nestjs/common` 12.6.3 supports schemas through `@Body({ schema })`, `@Query({ schema })` and `@Param(..., { schema })`. Do not implement a replacement Zod pipe or add class-validator. Each route still needs its explicit schema; global registration alone does not validate unspecified contracts.

[T006](../Engineering/Tasks/backend/T006-http-foundation.md) implemented this integration (Completed 2026-12-07), URI-versioned `/api/v1/...` and a global `APP_FILTER` returning RFC 9457 Problem Details (`application/problem+json`; type/title/status/detail/instance), with requestId and validation errors extensions. Never disclose internal details/stacks for 5xx or sensitive input values in issues. Bootstrap invokes named HTTP setup; global enhancers belong to modules, not `app.useGlobal*` in main. Health is excluded from prefix/versioning.

Refined by owner answers, 2026-12-07 conversation (T006 readiness): versioning uses `defaultVersion: '1'`. `type` is `about:blank` with the HTTP reason phrase as title, except validation failures (`urn:mini-library:problem:validation-error`, "Validation Failed"); `instance` is `urn:uuid:<requestId>`, never URL-derived. The pipe keeps Nest's StandardSchemaValidationPipe with a custom `exceptionFactory`: `errors` items are `{ path, code, message }` with a dot path, a closed code allowlist mapped from Zod issue codes and a fixed message per code (raw Zod messages, unrecognized keys, record keys and patterns are never echoed), capped at 25 items/16 segments/128 characters with `errorsTruncated: true` when issues are dropped; route schemas use object shapes, including `@Param({ schema: z.object(...) })`. `detail` is fixed per status; only a project `ProblemDetailsException` (4xx) may carry a custom safe detail. The full value list lives in [T006](../Engineering/Tasks/backend/T006-http-foundation.md#error-wire-contract-approved-2026-12-07).

Refined 2026-12-28 (owner answer, [T009](../Engineering/Tasks/backend/T009-health.md) grooming): every 503 has the fixed `detail` "The service is temporarily unavailable. Please try again later."; every other 5xx keeps "An unexpected internal error occurred." Planned for T009, not yet implemented. The text names no failed component, and exception messages are still never echoed.

Public business contracts and the contracts package are still deferred; none of this HTTP foundation is implemented by planning.

## Shared and Private Responsibilities

TD-060 approves Zod with @nestjs/config for backend runtime configuration in an owning module. These environment schemas stay backend-private and do not trigger creation of the public contracts package. Approved setting/loading/failure rules are in [TDR-020](020-backend-foundation-setup.md); public route contracts remain designed with their operations.

- Share operation-specific public transport schemas when useful, independent of NestJS, Prisma, and React.
- Compose form-only fields, such as password confirmation, in the frontend rather than automatically extending the API contract.
- Derive roles, actors, and self-service member identity from trusted context, not as authority supplied in a member's request body.
- Separate input/output contracts. Database models and authentication records are not public response schemas.
- Domain rules such as the three-copy limit and outstanding debt stay in the backend and run in the proper operation/transaction context. Input schemas do not replace them.

## Proposed Validation Policy

- Cover untrusted body/query/params/headers and integration boundaries requiring defined trust.
- Define types, lengths, bounds, shapes, allowed properties, nesting, arrays, and item counts.
- Reject extra properties on sensitive writes; never pass request bodies or filter objects directly into Prisma.
- Use strict Zod objects where extra properties must be rejected. Ordinary schemas strip them by default rather than reject; configure nested objects too.
- Historically, class-validator required whitelist, forbidNonWhitelisted, forbidUnknownValues, and nested checks. Do not add its packages/settings to Zod merely because they appear in the comparison.
- Keep coercion explicit and narrow: the string `false` must not become true through general Boolean conversion. Validate dates/page numbers against defined formats.
- Reject repeated scalar parameters instead of one layer taking the first value and another the last. Intentional arrays belong in the contract.
- Never silently trim, lowercase, or normalize passwords. Define email/search normalization separately.
- Return bounded errors with stable codes/field paths for localized display, without password values, internal schemas, or database details.
- Validation does not replace output encoding, parameterized SQL, or authorization.

## Coverage and Tests

A global pipe does not protect handlers lacking the correct schema/DTO. Inventory routes and inputs; test rejection of extra properties, wrong types, duplicates, bounds, and nested violations.

Test administrator-role injection and another user's ID. Backend checks remain effective when frontend validation is bypassed. Review public responses independently of input-validation success.

## Status

Validation, Zod, and a small internal public-contract package are approved. TD-068 settles the planned NestJS integration; define individual contracts and reverify release compatibility during implementation. No public-contract package, request DTOs, or public transport schemas exist yet. The only delivered executable Zod schema is the backend-private runtime configuration schema from T002 (`apps/backend/src/platform/config/runtime-config.validation.ts`), which is not a public contract.

## References

Reviewed on 2026-11-24:

- [NestJS class/schema validation](https://docs.nestjs.com/techniques/validation).
- [NestJS Standard Schema documentation](https://docs.nestjs.com/openapi/introduction#standard-schema-zod-valibot).
- [class-validator upstream](https://github.com/typestack/class-validator).
- [Zod schemas, strictness, and coercion](https://zod.dev/api).
- [OWASP input validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html).
