// 운영 연결 설정: crm_app 비밀번호를 새로 만들어 Supabase에 걸고, 같은 값을 Vercel의 POSTGRES_URL(Secret)로 넣어요.
// 비밀번호는 이 스크립트가 무작위로 만들어서 메모리 → (Supabase 호출용 임시 파일) → Vercel 입력으로만 흘러가요.
// 화면·로그·채팅에 출력하지 않고, 사람이 입력하거나 주소를 손으로 고칠 일도 없어요.
//
// 사용: npm run prod:connect -- --ref <프로젝트 ref> --host <pooler 호스트>
//   ref  : Supabase 주소 https://<ref>.supabase.co 의 앞부분
//   host : Supabase 대시보드 > Connect > Transaction pooler 의 호스트 (…pooler.supabase.com)
// 미리 필요한 것: `npx supabase login`, web/ 에서 `npx vercel login` + `npx vercel link`
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';

const webDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const fail = (msg) => { console.error(msg); process.exit(1); };

const ref = arg('ref');
const host = arg('host');
if (!ref || !/^[a-z0-9]{20}$/.test(ref)) fail('--ref 값이 올바르지 않아요. https://<ref>.supabase.co 의 <ref>(영문 소문자·숫자 20자)를 넣어 주세요.');
if (!host || !/^[a-z0-9.-]+\.pooler\.supabase\.com$/.test(host)) fail('--host 값이 올바르지 않아요. Supabase 대시보드 Connect > Transaction pooler 의 호스트(…pooler.supabase.com)를 넣어 주세요.');

console.log('아래 작업을 해요. (비밀번호는 표시하지 않아요)');
console.log(`  1) Supabase(${ref})의 crm_app 비밀번호를 새 무작위 값으로 바꿔요`);
console.log(`  2) Vercel 프로젝트(web/에 link된 곳)의 production 환경 변수 POSTGRES_URL(Secret)을 덮어써요`);
console.log(`     → crm_app.${ref} @ ${host}:6543`);
const rl = createInterface({ input: process.stdin, output: process.stdout });
const ok = (await rl.question('진행할까요? (y/N) ')).trim().toLowerCase();
rl.close();
if (ok !== 'y') fail('취소했어요.');

const password = randomBytes(32).toString('base64url'); // 영문·숫자·-_ 만 들어가서 URL/SQL에서 따로 처리할 게 없어요
const run = (cmd, args, input) =>
  spawnSync(cmd, args, { cwd: webDir, input, shell: true, stdio: ['pipe', 'ignore', 'ignore'] }); // 출력은 버려요

// 1) Supabase: 임시 파일(내 계정만 읽기)에 쓰고 바로 지워요
const tmp = mkdtempSync(join(tmpdir(), 'crm-'));
const sqlFile = join(tmp, 'pw.sql');
try {
  writeFileSync(sqlFile, `ALTER ROLE crm_app WITH PASSWORD '${password}';\n`, { mode: 0o600 });
  const r = run('npx', ['supabase', 'db', 'query', `--remote=${ref}`, '--file', `"${sqlFile}"`, '--yes']);
  if (r.status !== 0) fail('Supabase에서 비밀번호를 바꾸지 못했어요. `npx supabase login` 상태와 db/supabase-setup.sql(crm_app 역할) 적용 여부를 확인해 주세요. (자세한 내용은 출력하지 않아요)');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
console.log('✓ Supabase crm_app 비밀번호를 바꿨어요');

// 2) Vercel: 값은 표준 입력으로만 넘겨요 (명령줄에 남지 않아요)
const url = `postgresql://crm_app.${ref}:${password}@${host}:6543/postgres`;
const v = run('npx', ['vercel', 'env', 'add', 'POSTGRES_URL', '--environment', 'production', '--sensitive', '--force', '--yes'], url);
if (v.status !== 0) {
  fail('Vercel에 POSTGRES_URL을 넣지 못했어요. web/ 에서 `npx vercel login`, `npx vercel link`를 한 뒤 이 명령을 다시 실행해 주세요. (비밀번호는 다시 새로 만들어요)');
}
console.log('✓ Vercel POSTGRES_URL(Secret, production)을 설정했어요. 새로 배포(Redeploy)하면 적용돼요.');
