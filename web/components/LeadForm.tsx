'use client';

import { useState, type FormEvent } from 'react';
import { Button, Input, Select, Textarea } from '@/components/ui';
import { LIMITS, STAGES, type Lead, type LeadInput, type StageId } from '@/lib/leads';

export interface LeadFormProps {
  lead: Lead | null;
  defaultStage: StageId;
  onSubmit: (input: Partial<LeadInput>) => Promise<string | null>; // 오류 문구, 성공이면 null
  onDelete: () => void;
  onCancel: () => void;
}

export default function LeadForm({ lead, defaultStage, onSubmit, onDelete, onCancel }: LeadFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? '');
    setBusy(true);
    setError(null);
    const err = await onSubmit({
      company: get('company'), contact: get('contact'), phone: get('phone'), email: get('email'),
      value: Number(get('value') || 0), priority: get('priority') as Lead['priority'],
      stage: get('stage') as StageId, owner: get('owner'), due: get('due') || null, note: get('note'),
    });
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <form className="modal-body" onSubmit={submit}>
      <h2>{lead ? '리드 수정' : '리드 추가'}</h2>
      <label className="full">회사명 *
        <Input name="company" required maxLength={LIMITS.company} defaultValue={lead?.company ?? ''} autoFocus />
      </label>
      <label>담당자(고객)
        <Input name="contact" maxLength={LIMITS.contact} defaultValue={lead?.contact ?? ''} />
      </label>
      <label>연락처
        <Input name="phone" maxLength={LIMITS.phone} placeholder="010-0000-0000" defaultValue={lead?.phone ?? ''} />
      </label>
      <label className="full">이메일
        <Input name="email" type="email" maxLength={LIMITS.email} defaultValue={lead?.email ?? ''} />
      </label>
      <label>예상 금액(만원)
        <Input name="value" type="number" min={0} step={10} defaultValue={lead?.value ?? 0} />
      </label>
      <label>우선순위
        <Select name="priority" defaultValue={lead?.priority ?? 'mid'}>
          <option value="hi">높음</option><option value="mid">보통</option><option value="lo">낮음</option>
        </Select>
      </label>
      <label>단계
        <Select name="stage" defaultValue={lead?.stage ?? defaultStage}>
          {STAGES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      </label>
      <label>영업 담당
        <Input name="owner" maxLength={LIMITS.owner} placeholder="예: 김민수" defaultValue={lead?.owner ?? ''} />
      </label>
      <label className="full">다음 액션 일정
        <Input name="due" type="date" defaultValue={lead?.due ?? ''} />
      </label>
      <label className="full">메모
        <Textarea name="note" maxLength={LIMITS.note} defaultValue={lead?.note ?? ''} />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="actions">
        {lead && <Button variant="danger" className="left" onClick={onDelete} disabled={busy}>삭제</Button>}
        <Button onClick={onCancel}>취소</Button>
        <Button type="submit" variant="primary" disabled={busy}>저장</Button>
      </div>
    </form>
  );
}
