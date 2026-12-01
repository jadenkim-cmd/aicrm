-- 샘플 8건. leads가 비어 있을 때만 넣어요 (다시 실행해도 안전).
INSERT INTO leads (company, contact, phone, email, value, priority, stage, owner, due, note)
SELECT * FROM (VALUES
  ('한빛물류',      '박지훈 팀장',   '010-2345-6789', 'jh.park@hanbit.example',   3500, 'hi',  'negotiation', '김민수', current_date + 2,    '계약서 검토 중. 법무팀 회신 대기.'),
  ('모아커머스',    '이서연 대표',   '010-1111-2222', 'sy@moa.example',           1800, 'mid', 'proposal',    '김민수', current_date - 1,    '견적서 발송 완료, 가격 조정 요청 가능성.'),
  ('스카이랩',      '최도윤 매니저', '',              'dy.choi@skylab.example',    900, 'mid', 'meeting',     '정하나', current_date + 4,    '데모 일정 확정.'),
  ('그린푸드',      '오세정 이사',   '010-5555-1234', '',                         5200, 'hi',  'meeting',     '정하나', current_date + 7,    ''),
  ('넥스트에듀',    '강유진',        '',              'yj@nextedu.example',        600, 'lo',  'contacted',   '김민수', current_date + 1,    '소개 자료 발송.'),
  ('블루오션 마케팅','윤태호',       '',              '',                         1200, 'mid', 'new',         '정하나', NULL::date,          '웹사이트 문의 유입.'),
  ('리프헬스케어',  '한소희',        '',              '',                         4100, 'hi',  'won',         '정하나', NULL::date,          '연간 계약 체결.'),
  ('오렌지소프트',  '임재석',        '',              '',                          700, 'lo',  'lost',        '김민수', NULL::date,          '예산 문제로 내년 재논의.')
) AS v(company, contact, phone, email, value, priority, stage, owner, due, note)
WHERE NOT EXISTS (SELECT 1 FROM leads);
