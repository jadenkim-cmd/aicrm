-- 한 번만, PostgreSQL 관리자(postgres)로 실행해요. 앱은 이 파일을 쓰지 않아요.
-- 실행: psql -U postgres -f db/setup-admin.sql   (비밀번호는 :'crm_pw' 변수로 넘겨요)
--   psql -U postgres -v crm_pw="'원하는비밀번호'" -f db/setup-admin.sql
-- 이미 있으면 건너뛰어서 다시 실행해도 안전해요.
SELECT format('CREATE ROLE crm_app LOGIN PASSWORD %L', :crm_pw)
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'crm_app')
\gexec

SELECT 'CREATE DATABASE ai_crm OWNER crm_app ENCODING ''UTF8'''
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'ai_crm')
\gexec
