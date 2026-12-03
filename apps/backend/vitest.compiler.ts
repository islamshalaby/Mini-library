import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

/** Creates isolated test configuration with legacy Nest decorator metadata. */
export function nestTestConfig(include: string[]) {
  return defineConfig({
    plugins: [
      swc.vite({
        jsc: {
          target: 'es2023',
          parser: { syntax: 'typescript', decorators: true },
          transform: { legacyDecorator: true, decoratorMetadata: true },
        },
        module: { type: 'es6' },
      }),
    ],
    test: {
      globals: true,
      root: import.meta.dirname,
      include,
      setupFiles: ['./test/setup.ts'],
    },
  });
}
