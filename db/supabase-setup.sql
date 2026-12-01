-- 운영(Supabase)에 앱 전용 최소 권한 역할 crm_app을 만들어요. 다시 실행해도 안전해요.
-- 비밀번호는 여기에 쓰지 않아요 (web/scripts/prod-connect.mjs가 따로 설정해요).
-- 비밀번호가 없는 동안에는 이 역할로 로그인할 수 없어요.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'crm_app') THEN
    CREATE ROLE crm_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO crm_app;
ALTER ROLE crm_app SET statement_timeout = '15s';
