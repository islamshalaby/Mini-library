import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { ESLint } from 'eslint';
import * as prettier from 'prettier';
import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '../../..');
const config = resolve(root, 'eslint.config.mjs');
const eslint = new ESLint({ cwd: root, overrideConfigFile: config });
const imports = [
  "import express from 'express';\nexport { express };\n",
  "import type { Request } from 'express';\nexport type { Request };\n",
  "import { Router } from 'express/lib/router';\nexport { Router };\n",
];
const reexports = [
  "export { Router } from 'express';\n",
  "export * from 'express';\n",
  "export * as e from 'express';\n",
  "export type { Request } from 'express';\n",
  "export { Router } from 'express/lib/router';\n",
];
const sourceOutputNames = [
  'apps/backend/src/modules/coverage/x.ts',
  'apps/backend/src/modules/dist/x.ts',
  'apps/backend/test/coverage/x.e2e-spec.ts',
  'apps/backend/test/dist/x.e2e-spec.ts',
];
// TD-065: the Prisma output directory is the only exempted generated path.
const prismaOutput = 'apps/backend/src/platform/database/generated';
const prismaOutputFiles = [
  `${prismaOutput}/contract.json`,
  `${prismaOutput}/contract.d.ts`,
];
const otherGeneratedNames = [
  'apps/backend/src/platform/database/generated.ts',
  'apps/backend/src/platform/database/database.service.ts',
  'apps/backend/src/platform/generated/x.ts',
  'apps/backend/src/platform/http/generated/x.ts',
  'apps/backend/src/modules/x/generated/x.ts',
  'apps/backend/test/generated/x.e2e-spec.ts',
];

/** Lints synthetic code at a virtual repository path without writing feature fixtures. */
async function messages(code: string, filePath: string) {
  const [result] = await eslint.lintText(code, { filePath });
  expect(result.fatalErrorCount).toBe(0);
  return result.messages;
}

describe('workspace commands', () => {
  it.each([
    ['lint', 'eslint "apps/backend/**/*.ts" eslint.config.mjs'],
    [
      'format',
      'prettier --write "apps/backend/**/*.{ts,json}" "*.{js,mjs,cjs,json,yaml,yml}" ".prettierrc.json"',
    ],
    [
      'format:check',
      'prettier --check "apps/backend/**/*.{ts,json}" "*.{js,mjs,cjs,json,yaml,yml}" ".prettierrc.json"',
    ],
  ])('wires %s to the approved coverage and mode', async (name, command) => {
    const manifest = JSON.parse(
      await readFile(resolve(root, 'package.json'), 'utf8'),
    );
    expect(manifest.scripts[name]).toBe(command);
  });
});

describe('repository formatting', () => {
  it.each([
    'docs/probe.json',
    'skills/probe.ts',
    '.agents/probe.json',
    '.claude/probe.json',
    '.codex/probe.json',
    '.aws/probe.json',
    'README.md',
    'pnpm-lock.yaml',
    'apps/backend/dist/main.js',
    'apps/backend/coverage/probe.json',
  ])('excludes out-of-scope formatting: %s', async (filePath) => {
    const ignorePath = resolve(root, '.prettierignore');
    const info = await prettier.getFileInfo(resolve(root, filePath), {
      ignorePath,
    });
    expect(info.ignored).toBe(true);
  });

  it.each(prismaOutputFiles)(
    'excludes the generated Prisma contract: %s',
    async (filePath) => {
      const info = await prettier.getFileInfo(resolve(root, filePath), {
        ignorePath: resolve(root, '.prettierignore'),
      });
      expect(info.ignored).toBe(true);
    },
  );

  it.each([...sourceOutputNames, ...otherGeneratedNames])(
    'includes source directories named like output: %s',
    async (filePath) => {
      const info = await prettier.getFileInfo(resolve(root, filePath), {
        ignorePath: resolve(root, '.prettierignore'),
      });
      expect(info.ignored).toBe(false);
    },
  );

  it('rejects double quotes and accepts Nest-style single quotes', async () => {
    const filepath = resolve(root, 'apps/backend/src/modules/x/x.service.ts');
    const options = { ...(await prettier.resolveConfig(filepath)), filepath };
    expect(
      await prettier.check('export const message = "hello";\n', options),
    ).toBe(false);
    expect(
      await prettier.check("export const message = 'hello';\n", options),
    ).toBe(true);
  });
});

describe('repository lint rules', () => {
  it('parses Nest-style decorators and ESM TypeScript without a second compiler', async () => {
    expect(
      await messages(
        "import { Injectable } from '@nestjs/common';\n@Injectable()\nexport class Probe {}\n",
        'apps/backend/src/probe.service.ts',
      ),
    ).toEqual([]);
  });

  it.each([
    'apps/backend/dist/main.ts',
    'node_modules/probe/index.ts',
    'apps/backend/coverage/probe.ts',
    'apps/backend/tsconfig.tsbuildinfo',
  ])('ignores tooling output: %s', async (filePath) => {
    expect(await eslint.isPathIgnored(resolve(root, filePath))).toBe(true);
  });

  it('ignores the generated Prisma contract types', async () => {
    expect(
      await eslint.isPathIgnored(
        resolve(root, `${prismaOutput}/contract.d.ts`),
      ),
    ).toBe(true);
  });

  it.each(otherGeneratedNames)(
    'still lints other paths named generated: %s',
    async (filePath) => {
      expect(await eslint.isPathIgnored(resolve(root, filePath))).toBe(false);
      const lines = Array.from({ length: 501 }, () => '// counted').join('\n');
      expect(await messages(lines, filePath)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ ruleId: 'max-lines', severity: 2 }),
        ]),
      );
    },
  );

  it.each([
    'apps/backend/src/modules/x/x.controller.ts',
    'apps/backend/src/platform/http/generated.ts',
    'apps/backend/test/generated.e2e-spec.ts',
  ])(
    'counts comments and blank lines without exemptions: %s',
    async (filePath) => {
      const lines = Array.from({ length: 500 }, (_, index) =>
        index % 2 ? '// counted' : '',
      ).join('\n');
      expect(await messages(lines, filePath)).toEqual([]);
      expect(await messages(`${lines}\n// line 501`, filePath)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ ruleId: 'max-lines', severity: 2 }),
        ]),
      );
    },
  );

  it.each(sourceOutputNames)(
    'lints source directories named like output: %s',
    async (filePath) => {
      expect(await eslint.isPathIgnored(resolve(root, filePath))).toBe(false);
      expect(await messages(reexports[0], filePath)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            ruleId: 'no-restricted-imports',
            severity: 2,
          }),
        ]),
      );
      const lines = Array.from({ length: 501 }, () => '// counted').join('\n');
      expect(await messages(lines, filePath)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ ruleId: 'max-lines', severity: 2 }),
        ]),
      );
    },
  );

  it.each([...imports, ...reexports])(
    'rejects Express imports outside HTTP: %s',
    async (code) => {
      for (const filePath of [
        'apps/backend/src/app.ts',
        'apps/backend/src/modules/x/x.controller.ts',
        'apps/backend/src/platform/http-other/probe.ts',
        'apps/backend/src/platform/config/probe.ts',
        'apps/backend/test/probe.e2e-spec.ts',
      ]) {
        expect(await messages(code, filePath)).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              ruleId: 'no-restricted-imports',
              severity: 2,
            }),
          ]),
        );
      }
    },
  );

  it.each([...imports, ...reexports])(
    'allows Express imports only inside HTTP: %s',
    async (code) => {
      expect(
        await messages(code, 'apps/backend/src/platform/http/probe.ts'),
      ).toEqual([]);
    },
  );

  it('rejects a value Express import in a feature controller', async () => {
    const result = await messages(
      "import express from 'express';\nexport { express };\n",
      'apps/backend/src/modules/x/x.controller.ts',
    );
    expect(result).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ruleId: 'no-restricted-imports',
          severity: 2,
        }),
      ]),
    );
  });
});
