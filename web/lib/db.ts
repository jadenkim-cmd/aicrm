import { Pool } from 'pg';

// 개발 서버가 다시 로드돼도 연결이 늘어나지 않도록 globalThis에 한 번만 만들어요.
const g = globalThis as unknown as { __crmPool?: Pool };

export function getPool(): Pool {
  if (!g.__crmPool) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL이 설정되지 않았어요');
    g.__crmPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  }
  return g.__crmPool;
}
