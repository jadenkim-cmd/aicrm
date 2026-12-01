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

-- RLS: 새 테이블은 RLS를 켜고 crm_app 정책을 붙여요.
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS crm_app_all ON leads;
CREATE POLICY crm_app_all ON leads FOR ALL TO crm_app USING (true) WITH CHECK (true);
