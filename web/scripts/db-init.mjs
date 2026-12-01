// npm run db:init — db/schema.sql, db/seed.sql을 로컬 DB에 적용해요 (다시 실행해도 안전).
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = resolve(root, '.env.local');
if (!process.env.DATABASE_URL && existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL이 없어요. web/.env.local에 넣어 주세요 (web/.env.example 참고).');
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  for (const f of ['schema.sql', 'seed.sql']) {
    await client.query(readFileSync(resolve(root, '..', 'db', f), 'utf8'));
    console.log(`적용했어요: db/${f}`);
  }
  const { rows } = await client.query('SELECT count(*)::int AS n FROM leads');
  console.log(`leads: ${rows[0].n}건`);
} catch (e) {
  console.error('DB 초기화에 실패했어요:', e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
