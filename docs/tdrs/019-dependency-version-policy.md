# Library and Tool Version Policy

Document: TDR-019.

Approved: 2026-11-27. Related decision: TD-058.

## Approved Requirement

Use the latest stable releases of selected libraries/tools and verify compatibility before setup/upgrades. This applies to backend, frontend, contracts, tests, and build tooling, not just UI components.

Do not default to older releases or treat an old documentation example as the project version. Prereleases do not satisfy "latest stable."

## Project Setup

- Verify current stable versions against official registry/release notes/docs; record verification dates.
- Review the whole compatibility set: `peerDependencies`, `engines`, Node, package manager, framework, React, build tooling, and generators.
- Pin direct dependencies exactly; record/pin the package manager and retain `pnpm-lock.yaml` for transitive resolution/reproducible builds.
- Lockfiles do not replace source/version/security review. Do not force past incompatibilities merely to complete installation.
- If latest stable conflicts with another choice, document package/version/conflict/alternative/upgrade path and review the exception before selecting older software. No silent downgrades.
- Select actual numbers at setup, not by guesses or assuming today's observed version remains current forever.

## Builds and Updates

- Build/CI/deploy with locked versions, installing without changing the lockfile, such as `--frozen-lockfile` for the chosen tool.
- Do not automatically resolve latest during deployment. Upgrade deliberately, verify, and commit the resulting lockfile.
- Review related dependencies together and run impact-appropriate checks; prioritize security updates.
- Record NestJS/shadcn generator versions, commands, and options. Copied shadcn source/customizations need independent upstream-update review, not merely updating a similarly named npm package.
- Every future library decision follows this policy. Runtime-specific policy remains in [TDR-015](015-node-runtime-version.md).

## Required Setup Record

| Item | Record |
| --- | --- |
| Package/tool | Name and official source |
| Latest stable at verification | Version and verification date |
| Selected release | Actually installed version |
| Compatibility | Relevant engine/peer constraints |
| Exception | Reason, alternative, upgrade path if applicable |
| Verification | Relevant build/type/test results |

No packages or actual version pins were created during design-system documentation. This policy binds future setup.

## Approved Setup Exception

On 2026-11-30 the owner approved TypeScript `6.0.3` instead of latest stable `7.0.2`: Nest CLI `12.0.15` depends on `~6.0.2` and schematics `12.0.17` requires `^6.0.0`. Upgrade to TypeScript 7 when both support it. See the [backend setup record](../Engineering/setup/backend-scaffold.md#tdr-019-exception) for compatibility, alternatives and verification evidence.

## Approved Frontend Exception

On 2026-12-29 the owner approved TypeScript `6.0.3` for the frontend instead of latest stable `7.1.2`. The workspace lints TypeScript with `typescript-eslint`, whose latest release (`8.79.0`) accepts only versions below `6.1.0`. React Router, Vite, Vitest and Storybook all accept 6.0.3. The alternative was to change the lint tool. Upgrade the frontend when `typescript-eslint` supports TypeScript 7.

## References

- [npm package metadata](https://docs.npmjs.com/cli/v11/commands/npm-view/).
- [pnpm install and lockfile behavior](https://pnpm.io/cli/install).
- [shadcn introduction/source ownership](https://ui.shadcn.com/docs).
