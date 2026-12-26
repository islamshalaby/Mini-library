import type { PrismaConfig } from '@prisma/orm-framework/config/config-types';
import { definePrismaConfig } from 'prisma/config';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';

// `contract emit` needs no database, so no connection is configured here. The
// annotation lets `tsc` name the exported type while `declaration` is enabled.
const orm: PrismaConfig<'sql', 'postgres'> = ormConfig({
  contract: './prisma/**/*.prisma',
  output: './src/platform/database/generated',
});

export default definePrismaConfig({ parent: false, orm });
