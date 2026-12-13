import path from 'node:path';
import { config as loadEnv } from 'dotenv';

import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '../generated/prisma/client.js';

/* This file is compiled into dist/api/, so two levels up is the project root.
   Resolving everything from there keeps the app working from any directory. */
const projectRoot = path.resolve(__dirname, '..', '..');

loadEnv({ path: path.join(projectRoot, '.env') });

/* The Prisma CLI resolves DATABASE_URL="file:./dev.db" against the project root,
   so do the same here to keep the app working from any working directory. */
function resolveDatabaseUrl(url?: string): string {
  const raw = url || 'file:./dev.db';

  if (raw.slice(0, 5) !== 'file:') {
    return raw;
  }

  const filePath = raw.slice(5);

  if (path.isAbsolute(filePath)) {
    return raw;
  }

  return 'file:' + path.resolve(projectRoot, filePath).replace(/\\/g, '/');
}

const adapter = new PrismaBetterSqlite3({ url: resolveDatabaseUrl(process.env.DATABASE_URL) });
const prisma = new PrismaClient({ adapter });

export default prisma;
