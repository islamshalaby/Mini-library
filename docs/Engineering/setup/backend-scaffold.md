# Backend scaffold setup — T001

Verified: **2026-11-30** (Africa/Cairo). Scope: one officially generated, strict TypeScript, Express/ESM Nest application in [apps/backend](../../../apps/backend/package.json), in a plain pnpm workspace. No Nest monorepo mode, Nx, Turborepo, frontend, contracts package or database.

## Prerequisites and versions

Use nvm-managed Node **26.13.1** (`nvm use` reads [.nvmrc](../../../.nvmrc)) and pnpm **12.23.0**. The [root manifest](../../../package.json) pins `engines.node` and `packageManager`; all direct application dependencies are exact in the [application manifest](../../../apps/backend/package.json). There is one [root lockfile](../../../pnpm-lock.yaml), including pnpm 12's `packageManagerDependencies` entry. Before scaffolding, with owner approval on 2026-11-30, Node 26.13.1 was installed user-level through nvm (`nvm install 26.13.1`) and pnpm 12.23.0 was installed globally inside that Node only (`npm i -g pnpm@12.23.0`). The nvm default (Node 20) was left unchanged, and the scaffold work made no further host changes.

The table records official registry `latest` metadata fetched on 2026-11-30, except the explicitly approved TypeScript exception. Node release metadata and the official support schedule were also fetched. Registry sources expose the engines and peers reviewed before installation.

| Package/tool | Latest stable | Selected | Official source / compatibility |
| --- | --- | --- | --- |
| Node.js | 26.13.1 | 26.13.1 | [Release metadata](https://nodejs.org/dist/index.json), [support schedule](https://raw.githubusercontent.com/nodejs/Release/main/schedule.json): Lithium, Active LTS, security release; 27 entries are Alpha |
| pnpm | 12.23.0 | 12.23.0 | [Registry](https://registry.npmjs.org/pnpm/latest): Node >=18 |
| @nestjs/cli | 12.0.15 | 12.0.15 | [Registry](https://registry.npmjs.org/@nestjs/cli/latest): Node >=20.11; TypeScript ~6.0.2; optional bundler/SWC peers |
| @nestjs/schematics | 12.0.17 | 12.0.17 | [Registry](https://registry.npmjs.org/@nestjs/schematics/latest): Node ^22.22.3 or ^24.15.0 or >=26; TS ^6.0.0; Prettier peer optional and not selected |
| @nestjs/common | 12.6.3 | 12.6.3 | [Registry](https://registry.npmjs.org/@nestjs/common/latest): rxjs ^7.1.0; reflect-metadata ^0.1.12 or ^0.2.0; validation peers optional |
| @nestjs/core | 12.6.3 | 12.6.3 | [Registry](https://registry.npmjs.org/@nestjs/core/latest): Node >=20; common ^12; rxjs ^7.1; reflect-metadata ^0.1.12 or ^0.2.0 |
| @nestjs/platform-express | 12.6.3 | 12.6.3 | [Registry](https://registry.npmjs.org/@nestjs/platform-express/latest): common/core ^12, rxjs ^7.1; Express adapter retained |
| @nestjs/testing | 12.6.3 | 12.6.3 | [Registry](https://registry.npmjs.org/@nestjs/testing/latest): common/core ^12; optional platform-express ^12 is satisfied |
| TypeScript | 7.0.2 | 6.0.3 | [Latest](https://registry.npmjs.org/typescript/latest), [selected](https://registry.npmjs.org/typescript/6.0.3): Node >=14.17 for selected; exception below |
| Vitest | 5.1.2 | 5.1.2 | [Registry](https://registry.npmjs.org/vitest/latest): Node ^22.12 or ^24 or >=26; required Vite ^6.4 or ^7 or ^8; optional Node types ^22 or >=24 satisfied |
| Vite | 8.4.0 | 8.4.0 | [Registry](https://registry.npmjs.org/vite/latest): Node ^20.19 or >=22.12; optional Node types ^20.19 or >=22.12 satisfied |
| Supertest | 7.3.2 | 7.3.2 | [Registry](https://registry.npmjs.org/supertest/latest): Node >=14.18 |
| reflect-metadata | 0.2.2 | 0.2.2 | [Registry](https://registry.npmjs.org/reflect-metadata/latest): satisfies Nest metadata peer |
| rxjs | 7.8.2 | 7.8.2 | [Registry](https://registry.npmjs.org/rxjs/latest): satisfies Nest ^7.1 |
| @types/node | 26.6.11 | 26.6.11 | [Registry](https://registry.npmjs.org/@types/node/latest): satisfies Vitest/Vite peers |
| @types/express | 5.0.6 | 5.0.6 | [Registry](https://registry.npmjs.org/@types/express/latest): Express 5 typing |
| @types/supertest | 7.2.1 | 7.2.1 | [Registry](https://registry.npmjs.org/@types/supertest/latest): Supertest 7 typing |
| @swc/core | 1.16.22 | 1.16.22 | [Registry](https://registry.npmjs.org/@swc/core/latest): Node >=10; satisfies CLI's optional ^1.15.18 peer and unplugin-swc's ^1.2.108 peer; optional helpers not needed |
| unplugin-swc | 2.0.0 | 2.0.0 | [Registry](https://registry.npmjs.org/unplugin-swc/latest): Node ^20.19.0 or >=22.12.0; @swc/core ^1.2.108; all satisfied |

No additional engine/peer incompatibility was found. Optional peers for unselected features (websockets, microservices, browser environments, coverage, styles and bundlers) were not added. No force or compatibility bypass was used.

## TDR-019 exception

| Package | Latest | Selected | Conflict | Alternative | Upgrade path |
| --- | --- | --- | --- | --- | --- |
| TypeScript | 7.0.2 | 6.0.3 | @nestjs/cli 12.0.15 depends on ~6.0.2; @nestjs/schematics 12.0.17 requires ^6.0.0 | Defer setup until Nest supports TS 7; do not force peers or change the approved framework | Move to TS 7 once Nest CLI and schematics support it; reverify engines/peers, regenerate lockfile and rerun all checks |

Owner approved this exception on 2026-11-30. See [TDR-019](../../tdrs/019-dependency-version-policy.md#approved-setup-exception). This is the only release exception.

## Official generation and review

Pinned CLI help was executed successfully before generation:

```bash
pnpm dlx @nestjs/cli@12.0.15 new --help
```

Exact generator command (executed from the repository root):

```bash
pnpm dlx @nestjs/cli@12.0.15 new backend --directory apps/backend --language TypeScript --type esm --package-manager pnpm --strict --skip-git --skip-install --no-observe --skip-skills --no-interactive
```

The target did not exist. Version-specific help confirmed each flag. `--type esm` selected Vitest; tests were retained (no `--skip-tests`). `--format` was omitted. Monitoring, automatic skills, nested Git and automatic installation were disabled explicitly. The generator exited 0 and generated the standard controller/service/module/bootstrap and unit/E2E tests. Relative imports retain `.js` suffixes for NodeNext/ESM.

Output review and pruning:

- Removed newly generated `.oxlintrc.json` and `.prettierrc`; Oxlint/oxlint-tsgolint and Prettier are not approved. No ESLint configuration was generated.
- Despite `--skip-skills`, the generator created application-local `AGENTS.md`. Removed only that newly generated file: it contained generic instructions and unsolicited Observe guidance. Root instructions and existing skills/agent metadata were not modified.
- Removed generated deployment dependency `@nestjs/mau` and deployment script, plus unused coverage dependency `@vitest/coverage-v8`, `source-map-support`, lint/format/debug/coverage/watch-test script extras. Replaced the generated README's advertising and obsolete commands with the scoped [application guide](../../../apps/backend/README.md).
- No Jest setup, nested Git or second lockfile was generated. The lead's existing root pnpm lockfile was retained and extended by workspace installation.
- Kept the Express adapter and correct generated runtime behavior. Added brief method/bootstrap JSDoc; restored full strict property initialization by removing the generator's `false` override.

## Compiler and test integration

TypeScript 6.0.3 is Nest CLI's build compiler and the independent `tsc --noEmit` strict checker. The [TypeScript configuration](../../../apps/backend/tsconfig.json) enables legacy decorators and emitted metadata with NodeNext module resolution; [build configuration](../../../apps/backend/tsconfig.build.json) limits compilation to application source. The built entrypoint is **`apps/backend/dist/main.js`**. The [root ignore file](../../../.gitignore) appends `*.tsbuildinfo` to exclude generated incremental compiler state. The reviewed unignored `apps/backend/tsconfig.build.tsbuildinfo` was deleted before revalidation; builds may recreate it, now ignored. Two consecutive builds were run and each retained the compiled entrypoint.

[Nest's SWC/Vitest guidance](https://docs.nestjs.com/recipes/swc#vitest) documents `unplugin-swc` for test transformation using `@swc/core`. [The shared test configuration](../../../apps/backend/vitest.compiler.ts) uses `import swc from 'unplugin-swc'` and `swc.vite(...)`, explicitly enabling TypeScript parsing, legacy decorators, decorator metadata, ES2023 and ES module output (`module.type: 'es6'`). This preserves the metadata Nest constructor injection needs under ESM without a hand-written transformer. Vite hosts the documented plugin and Vitest runs the assertions; TypeScript still performs typechecking separately because SWC does not.

unplugin-swc 2.0.0, @swc/core 1.16.22, Vite 8.4.0 and Vitest 5.1.2 engines/peers were reverified against registry metadata during review correction. Node 26.13.1 satisfies all four engine constraints, SWC satisfies the plugin's ^1.2.108 peer, and Vite satisfies Vitest's ^8.0.0 peer. The shared helper avoids duplicated compiler settings and keeps suite discovery separate. [Test setup](../../../apps/backend/test/setup.ts) loads `reflect-metadata` before decorated modules.

TD-048's named-reference rule governs Nest module `imports` arrays and registration definitions, not ES default imports. The earlier custom transformer and its rationale were incorrect and have been replaced with the documented integration.

pnpm 12 initially rejected SWC's unapproved postinstall with `ERR_PNPM_IGNORED_BUILDS`. The [workspace definition](../../../pnpm-workspace.yaml) now allows **only `@swc/core`** in `allowBuilds`; subsequent installation executed its postinstall successfully. This is a narrow compiler build approval, not an engine/peer override.

[Unit discovery](../../../apps/backend/vitest.config.ts) includes only `src/**/*.spec.ts`. [HTTP discovery](../../../apps/backend/vitest.config.e2e.ts) includes only `test/**/*.e2e-spec.ts`. Both fail if no tests are found; the suites do not overlap. The retained unit test compiles a controller/service testing module. The [HTTP test](../../../apps/backend/test/app.e2e-spec.ts) uses `Test.createTestingModule({ imports: [AppModule] })`, `createNestApplication()`, real injection and Supertest's named `agent` export to assert GET `/` status 200 and `Hello World!`; it closes the application afterward. No new endpoints were added.

## Commands

Run installation **from the repository root**:

```bash
pnpm install --frozen-lockfile
```

The following exact script names are present in both manifests; root scripts forward to the backend package. From `apps/backend/`, invoke the same `pnpm backend:...` names directly.

| Root / app command | Root forwarding script | Application script |
| --- | --- | --- |
| `pnpm backend:dev` | `pnpm --filter backend backend:dev` | `nest start --watch` |
| `pnpm backend:build` | `pnpm --filter backend backend:build` | `nest build` |
| `pnpm backend:start` | `pnpm --filter backend backend:start` | `node dist/main.js` |
| `pnpm backend:typecheck` | `pnpm --filter backend backend:typecheck` | `tsc --noEmit` |
| `pnpm backend:test` | `pnpm --filter backend backend:test` | `vitest run --config vitest.config.ts` |
| `pnpm backend:test:e2e` | `pnpm --filter backend backend:test:e2e` | `vitest run --config vitest.config.e2e.ts` |

Build before compiled start. Development startup compiles in watch mode. The generated bootstrap uses `process.env.PORT ?? 3000`; validation/default hardening and host policy are T002, not silently implemented here. No `.env`, frontend, contracts or database is required.

### Sandbox execution note (not a project prerequisite)

In this delegated execution environment, every shell command used this approved prefix after the initial external dlx-cache denial:

```bash
export PATH=$HOME/.nvm/versions/node/v26.13.1/bin:$PATH; T=/tmp/minilib-pnpm; mkdir -p $T/run; export XDG_RUNTIME_DIR=$T/run XDG_CACHE_HOME=$T/cache XDG_DATA_HOME=$T/data XDG_STATE_HOME=$T/state;
```

The temporary runtime/cache directories must be recreated each call because `/tmp` does not persist between calls. This redirects pnpm's otherwise read-only external cache and runtime lock. The content-addressable store resolves inside `node_modules/.pnpm-store`, already ignored by the existing `node_modules/` rule; no store setting or host permission/runtime change was necessary. Normal developer environments do not need this sandbox prefix.

## Actual validation

All commands below ran from the repository root with the sandbox prefix above on 2026-11-30. These are executed results, not planned checks. After lead review correction, installation, frozen installation, typecheck, two consecutive builds, both test suites, compiled startup/curl and development startup/curl were rerun against the documented unplugin-swc integration; the results below include that corrected state. Generator commands were not repeated.

| Command/check | Actual result |
| --- | --- |
| `pnpm dlx @nestjs/cli@12.0.15 new --help` | Exit 0 with approved prefix; version-specific options inspected |
| Exact generator command above | Exit 0; generated standard Express/ESM/Vitest application |
| `pnpm install` | Historical initial exit 1 for SWC build approval; subsequent exit 0 after the narrow `allowBuilds` entry. Review correction install exited 0 and added unplugin-swc 2.0.0 to the single lockfile |
| `pnpm install --frozen-lockfile` | Exit 0; lockfile up to date, resolution skipped; supply-chain policy check passed |
| `pnpm backend:typecheck` | Exit 0 |
| `pnpm backend:build` (twice consecutively) | Both exit 0; `test -f apps/backend/dist/main.js` passed after each |
| `git check-ignore -v apps/backend/tsconfig.build.tsbuildinfo` | Exit 0; root `.gitignore` line 9 matches `*.tsbuildinfo`; reviewed artifact was deleted before rebuilding, regenerated output remains ignored |
| `pnpm backend:test` | Exit 0; 1 unit file / 1 test passed |
| `pnpm backend:test:e2e` | Exit 0; 1 HTTP file / 1 test passed, real AppModule boot and constructor injection |
| Background `pnpm backend:dev`, `curl -s http://127.0.0.1:3000/` | Watch compile: 0 errors; response exactly `Hello World!` |
| Background `pnpm backend:start`, `curl -s http://127.0.0.1:3000/` | Executed `node dist/main.js`; response exactly `Hello World!` |
| Shutdown | Startup harness sent SIGTERM to each spawned process group and waited; confirmed port 3000 closed after each mode; harness exit 0 |
| `git diff --check` | Exit 0 |
| `pnpm list -r --depth 0` | Exit 0; installed direct versions match the table |
| Repository/source audit | Exit 0; one root lockfile, no nested `.git`, exact direct pins, all source/test/config TypeScript files below 500 lines (maximum 29), no frontend/packages directories |

The startup harness launched each pnpm command as its own process group, checked the port was initially free, used bounded curl connection retries during startup, asserted the exact starter response, then ran the plain curl command above. It stopped only its own process groups and verified listener closure. No database readiness or deployment assertion is implied.

TD-061 bounded generation/minimum test enablement was declared before use. Correct generated starter behavior began Green; no manufactured Red or new runtime behavior was introduced. The bounded case exited with build, dev/compiled startup, real DI and HTTP evidence. T002 and all later integrations are separate. **This is not deployment readiness.** Task lifecycle status and independent-review results are recorded in [T001](../Tasks/backend/T001-backend-workspace-scaffold.md#implementation-record), not in this setup record.
