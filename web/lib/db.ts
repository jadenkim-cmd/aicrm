import { Pool, type PoolConfig } from 'pg';

/** DB 연결 정보가 없거나 형식이 틀릴 때. 메시지에는 환경 변수 이름만 넣고 값(비밀번호)은 절대 넣지 않아요. */
export class DbConfigError extends Error {}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

/**
 * 어떤 환경 변수를 읽을지
 * - Vercel(VERCEL=1): POSTGRES_URL 우선, 없으면 DATABASE_URL
 * - 로컬: DATABASE_URL만. (`vercel env pull`로 받은 POSTGRES_URL이 운영 DB를 가리켜도 로컬이 운영에 붙지 않게)
 */
export function connectionConfig(env: NodeJS.ProcessEnv = process.env): PoolConfig {
  const onVercel = !!env.VERCEL;
  const names = onVercel ? ['POSTGRES_URL', 'DATABASE_URL'] : ['DATABASE_URL'];
  const name = names.find((n) => env[n]?.trim());
  if (!name) {
    throw new DbConfigError(`DB 연결 정보가 없어요. ${names.join(' 또는 ')} 환경 변수를 설정해 주세요.`);
  }

  const bad = (why: string) => new DbConfigError(`${name} ${why}`);
  let u: URL;
  try {
    u = new URL(env[name]!.trim());
  } catch {
    throw bad('형식이 올바르지 않아요. postgresql://사용자:비밀번호@호스트:포트/DB 형태여야 하고, 비밀번호에 특수문자가 있으면 URL 인코딩이 필요해요.');
  }
  if (u.protocol !== 'postgresql:' && u.protocol !== 'postgres:') throw bad('는 postgresql:// 로 시작해야 해요.');
  if (!u.hostname) throw bad('에 호스트가 없어요.');

  let user: string, password: string, database: string;
  try {
    user = decodeURIComponent(u.username);
    password = decodeURIComponent(u.password);
    database = decodeURIComponent(u.pathname.replace(/^\//, ''));
  } catch {
    throw bad('의 사용자·비밀번호에 잘못된 % 인코딩이 있어요.');
  }
  if (!user) throw bad('에 사용자 이름이 없어요.');
  if (!password) throw bad('에 비밀번호가 없어요.');
  if (!database) throw bad('에 DB 이름이 없어요. (예: .../postgres)');

  const host = u.hostname;
  const local = LOCAL_HOSTS.has(host);
  const port = u.port ? Number(u.port) : 5432;

  if (onVercel) {
    if (local) throw bad('가 localhost를 가리켜요. Vercel에서는 Supabase pooler 주소를 넣어야 해요.');
    // Supabase 직접 호스트(db.<ref>.supabase.co)는 IPv6 전용이라 Vercel에서 연결되지 않아요.
    if (/^db\.[a-z0-9]+\.supabase\.co$/i.test(host)) {
      throw bad('가 Supabase 직접 호스트(IPv6 전용)예요. Vercel에서는 pooler 주소(…pooler.supabase.com:6543)를 써야 해요.');
    }
  }
  if (host.endsWith('.pooler.supabase.com')) {
    if (!user.includes('.')) throw bad('의 사용자 이름이 pooler 형식이 아니에요. crm_app.<프로젝트 ref> 형식이어야 해요.');
    if (onVercel && port !== 6543) throw bad('의 포트는 6543(Transaction pooler)이어야 해요.');
  }

  return {
    host,
    port,
    user,
    password,
    database,
    // URL의 sslmode 등은 읽지 않고 여기서 정해요. 원격 DB는 항상 SSL이에요.
    // Supabase 인증서는 Node 기본 CA 목록에 없어서 검증을 끄고 암호화만 써요.
    ssl: local ? undefined : { rejectUnauthorized: false },
    // 서버리스는 인스턴스마다 풀이 따로 생겨서 연결을 1개로 제한하고, 안 쓰는 연결은 빨리 닫아요.
    max: onVercel ? 1 : 5,
    idleTimeoutMillis: onVercel ? 5_000 : 30_000,
    connectionTimeoutMillis: 10_000,
  };
}

// 개발 서버가 다시 로드돼도 연결이 늘어나지 않도록 globalThis에 한 번만 만들어요.
const g = globalThis as unknown as { __crmPool?: Pool };

export function getPool(): Pool {
  if (!g.__crmPool) g.__crmPool = new Pool(connectionConfig());
  return g.__crmPool;
}
