// 화면과 서버가 함께 쓰는 리드 타입·단계·검증 (DB 코드는 넣지 않아요)

export const STAGES = [
  { id: 'new',         name: '신규 리드', prob: 0.1, color: 'var(--stage-new)' },
  { id: 'contacted',   name: '연락 완료', prob: 0.2, color: 'var(--stage-contacted)' },
  { id: 'meeting',     name: '미팅/데모', prob: 0.4, color: 'var(--stage-meeting)' },
  { id: 'proposal',    name: '제안 발송', prob: 0.6, color: 'var(--stage-proposal)' },
  { id: 'negotiation', name: '협상 중',   prob: 0.8, color: 'var(--stage-negotiation)' },
  { id: 'won',         name: '계약 성사', prob: 1,   color: 'var(--stage-won)' },
  { id: 'lost',        name: '실패/보류', prob: 0,   color: 'var(--stage-lost)' },
] as const;

export type StageId = (typeof STAGES)[number]['id'];
export type Priority = 'hi' | 'mid' | 'lo';

export const PRIORITY_LABEL: Record<Priority, string> = { hi: '높음', mid: '보통', lo: '낮음' };

export interface Lead {
  id: string;
  company: string;
  contact: string;
  phone: string;
  email: string;
  value: number; // 만원 단위
  priority: Priority;
  stage: StageId;
  owner: string;
  due: string | null; // YYYY-MM-DD
  note: string;
  createdAt: string;
}

export type LeadInput = Omit<Lead, 'id' | 'createdAt'>;

export const isStageId = (v: unknown): v is StageId => STAGES.some((s) => s.id === v);
export const isPriority = (v: unknown): v is Priority => v === 'hi' || v === 'mid' || v === 'lo';
export const isOpenStage = (s: StageId) => s !== 'won' && s !== 'lost';

// 글자 수 제한 (db/schema.sql의 CHECK, 화면 폼의 maxLength와 같아야 해요)
export const LIMITS = { company: 60, contact: 40, phone: 30, email: 80, owner: 20, note: 500 } as const;

const TEXT_FIELDS = ['company', 'contact', 'phone', 'email', 'owner', 'note'] as const;
const LABEL: Record<string, string> = {
  company: '회사명', contact: '담당자', phone: '연락처', email: '이메일', owner: '영업 담당', note: '메모',
};

export type ParseResult = { data: Partial<LeadInput> } | { error: string };

/** 요청 본문을 검증해요. partial=true면 들어온 키만 검사해요 (PATCH용). */
export function parseLead(input: unknown, partial: boolean): ParseResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: '요청 형식이 올바르지 않아요' };
  const src = input as Record<string, unknown>;
  const out: Partial<LeadInput> = {};
  const has = (k: string) => k in src && src[k] !== undefined;

  for (const k of TEXT_FIELDS) {
    if (!has(k)) {
      if (!partial && k === 'company') return { error: '회사명을 입력해 주세요' };
      continue;
    }
    if (typeof src[k] !== 'string') return { error: `${LABEL[k]} 형식이 올바르지 않아요` };
    const v = (src[k] as string).trim();
    if (k === 'company' && !v) return { error: '회사명을 입력해 주세요' };
    if (v.length > LIMITS[k]) return { error: `${LABEL[k]}은(는) ${LIMITS[k]}자 이하로 입력해 주세요` };
    if (k === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { error: '이메일 형식이 올바르지 않아요' };
    out[k] = v;
  }

  if (has('value')) {
    const n = typeof src.value === 'string' && src.value.trim() !== '' ? Number(src.value) : src.value;
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 2_000_000_000) {
      return { error: '예상 금액은 0 이상의 정수(만원)로 입력해 주세요' };
    }
    out.value = n;
  }
  if (has('priority')) {
    if (!isPriority(src.priority)) return { error: '우선순위가 올바르지 않아요' };
    out.priority = src.priority;
  }
  if (has('stage')) {
    if (!isStageId(src.stage)) return { error: '단계가 올바르지 않아요' };
    out.stage = src.stage;
  }
  if (has('due')) {
    const d = src.due;
    if (d === null || d === '') out.due = null;
    else if (
      typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) &&
      new Date(d).toISOString().slice(0, 10) === d
    ) out.due = d;
    else return { error: '다음 액션 일정 형식이 올바르지 않아요' };
  }
  return { data: out };
}

/** 만원 단위 금액을 만/억으로 보여줘요 */
export function fmtMoney(m: number): string {
  if (!m) return '0원';
  if (m >= 10000) {
    const e = m / 10000;
    return (Number.isInteger(e) ? e : e.toFixed(1)) + '억';
  }
  return m.toLocaleString('ko-KR') + '만';
}

/** 사용자 컴퓨터 기준 오늘 (YYYY-MM-DD) */
export function today(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
