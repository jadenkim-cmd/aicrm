-- 다시 실행해도 안전해요 (IF NOT EXISTS). 기존 테이블의 컬럼·CHECK를 바꿀 때는 아래 ALTER를 함께 써요.
CREATE TABLE IF NOT EXISTS leads (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company    text    NOT NULL CHECK (char_length(company) BETWEEN 1 AND 60),
  contact    text    NOT NULL DEFAULT '' CHECK (char_length(contact) <= 40),
  phone      text    NOT NULL DEFAULT '' CHECK (char_length(phone) <= 30),
  email      text    NOT NULL DEFAULT '' CHECK (char_length(email) <= 80),
  value      integer NOT NULL DEFAULT 0 CHECK (value >= 0),            -- 만원 단위
  priority   text    NOT NULL DEFAULT 'mid' CHECK (priority IN ('hi','mid','lo')),
  stage      text    NOT NULL DEFAULT 'new'
             CHECK (stage IN ('new','contacted','meeting','proposal','negotiation','won','lost')),
  owner      text    NOT NULL DEFAULT '' CHECK (char_length(owner) <= 20),
  due        date,
  note       text    NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS leads_stage_idx ON leads (stage);

-- ===== 새 테이블은 아래 3단계를 똑같이 해요 (RLS · crm_app 전용 정책/GRANT · anon/authenticated 차단) =====
-- 모두 다시 실행해도 안전해요. Supabase에는 anon/authenticated 역할이 있고, 로컬에는 없어요.

-- 1) RLS 켜기
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads FORCE ROW LEVEL SECURITY;

-- 2) crm_app 전용 정책 + 필요한 권한만 GRANT
DROP POLICY IF EXISTS crm_app_all ON leads;
CREATE POLICY crm_app_all ON leads FOR ALL TO crm_app USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON leads TO crm_app;

-- 3) 그 밖의 역할은 접근 차단 (Supabase의 공개 API로 읽거나 쓰지 못하게)
REVOKE ALL ON leads FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON leads FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON leads FROM authenticated;
  END IF;
END $$;
