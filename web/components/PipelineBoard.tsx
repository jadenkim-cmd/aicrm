'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import LeadForm from '@/components/LeadForm';
import { Avatar, Button, Count, Dot, Input, KpiTile, Modal, Select, Tag } from '@/components/ui';
import {
  PRIORITY_LABEL, STAGES, fmtMoney, isOpenStage, isStageId, today,
  type Lead, type LeadInput, type StageId,
} from '@/lib/leads';

// 서버 API 호출. 실패하면 서버가 준 한국어 문구를 던져요.
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    cache: 'no-store',
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? '요청에 실패했어요');
  return body as T;
}

export default function PipelineBoard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState(''); // 서버가 준 오류 문구
  const [q, setQ] = useState('');
  const [owner, setOwner] = useState('');
  const [dialog, setDialog] = useState<{ lead: Lead | null; stage: StageId } | null>(null);
  const [overStage, setOverStage] = useState<StageId | null>(null);
  const [todayStr, setTodayStr] = useState(''); // 렌더 중에 new Date()를 쓰지 않도록 불러온 뒤에 정해요
  const [toastMsg, setToastMsg] = useState('');
  const [toastOn, setToastOn] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fileRef = useRef<HTMLInputElement>(null);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastOn(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastOn(false), 1800);
  }, []);

  useEffect(() => {
    api<Lead[]>('/api/leads')
      .then((l) => { setLeads(l); setTodayStr(today()); setStatus('ready'); })
      .catch((e) => { setLoadError(e instanceof Error ? e.message : ''); setStatus('error'); });
  }, []);

  const owners = useMemo(() => [...new Set(leads.map((l) => l.owner).filter(Boolean))].sort(), [leads]);
  // 담당자가 모두 사라지면 필터를 풀어요
  const ownerFilter = owners.includes(owner) ? owner : '';

  const visible = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return leads.filter((l) =>
      (!ownerFilter || l.owner === ownerFilter) &&
      (!kw || [l.company, l.contact, l.email, l.note].some((v) => (v || '').toLowerCase().includes(kw))));
  }, [leads, q, ownerFilter]);

  // KPI는 필터와 상관없이 전체 리드로 계산해요
  const kpi = useMemo(() => {
    const open = leads.filter((l) => isOpenStage(l.stage));
    const won = leads.filter((l) => l.stage === 'won');
    const lost = leads.filter((l) => l.stage === 'lost');
    const sum = (a: Lead[]) => a.reduce((s, l) => s + (l.value || 0), 0);
    const weighted = open.reduce((s, l) => s + l.value * (STAGES.find((x) => x.id === l.stage)?.prob ?? 0), 0);
    const closed = won.length + lost.length;
    return {
      open: fmtMoney(sum(open)), openSub: `${open.length}건 진행 중`,
      weighted: fmtMoney(Math.round(weighted)),
      won: fmtMoney(sum(won)), wonSub: `${won.length}건 성사`,
      rate: closed ? `${Math.round((won.length / closed) * 100)}%` : '-',
      rateSub: `성사 ${won.length} · 실패 ${lost.length}`,
    };
  }, [leads]);

  /* ---------- 변경 ---------- */
  async function moveLead(id: string, stage: StageId) {
    const lead = leads.find((l) => l.id === id);
    if (!lead || lead.stage === stage) return;
    const prev = leads;
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, stage } : l))); // 먼저 보여주고
    try {
      const saved = await api<Lead>(`/api/leads/${id}/move`, { method: 'POST', body: JSON.stringify({ stage }) });
      setLeads((ls) => ls.map((l) => (l.id === id ? saved : l)));
      toast(`${lead.company} → ${STAGES.find((s) => s.id === stage)!.name}`);
    } catch (e) {
      setLeads(prev); // 실패하면 되돌려요
      toast(e instanceof Error ? e.message : '이동하지 못했어요');
    }
  }

  async function saveLead(input: Partial<LeadInput>): Promise<string | null> {
    const editing = dialog?.lead ?? null;
    try {
      if (editing) {
        const saved = await api<Lead>(`/api/leads/${editing.id}`, { method: 'PATCH', body: JSON.stringify(input) });
        setLeads((ls) => ls.map((l) => (l.id === saved.id ? saved : l)));
      } else {
        const saved = await api<Lead>('/api/leads', { method: 'POST', body: JSON.stringify(input) });
        setLeads((ls) => [...ls, saved]);
      }
      setDialog(null);
      toast(editing ? '수정했어요' : '리드를 추가했어요');
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : '저장하지 못했어요';
    }
  }

  async function removeLead() {
    const l = dialog?.lead;
    if (!l || !confirm(`"${l.company}" 리드를 삭제할까요? 되돌릴 수 없어요.`)) return;
    try {
      await api(`/api/leads/${l.id}`, { method: 'DELETE' });
      setLeads((ls) => ls.filter((x) => x.id !== l.id));
      setDialog(null);
      toast('삭제했어요');
    } catch (e) {
      toast(e instanceof Error ? e.message : '삭제하지 못했어요');
    }
  }

  /* ---------- 내보내기 / 가져오기 ---------- */
  function exportJson() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(leads, null, 2)], { type: 'application/json' }));
    a.download = `pipeline-crm-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importJson(file: File) {
    let rows: Record<string, unknown>[];
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data)) throw new Error();
      rows = data.filter((x) => x && typeof x === 'object' && typeof x.company === 'string' && x.company.trim());
    } catch {
      toast('올바른 JSON 파일이 아니에요');
      return;
    }
    if (!confirm(`${rows.length}건으로 지금 데이터를 모두 바꿀까요? 되돌릴 수 없어요.`)) return;
    try {
      // 새 리드를 먼저 모두 저장하고, 성공한 뒤에 기존 리드를 지워요 (중간에 실패해도 기존 데이터는 남아요)
      const created: Lead[] = [];
      for (const r of rows) {
        const { id: _id, createdAt: _c, ...rest } = r; // id는 서버가 새로 만들어요
        void _id; void _c;
        const body = { ...rest, stage: isStageId(rest.stage) ? rest.stage : 'new', due: rest.due || null };
        created.push(await api<Lead>('/api/leads', { method: 'POST', body: JSON.stringify(body) }));
      }
      for (const old of leads) await api(`/api/leads/${old.id}`, { method: 'DELETE' });
      setLeads(created);
      toast(`${created.length}건 가져왔어요`);
    } catch (e) {
      api<Lead[]>('/api/leads').then(setLeads).catch(() => {});
      toast(e instanceof Error ? `가져오지 못했어요: ${e.message}` : '가져오지 못했어요');
    }
  }

  /* ---------- 화면 ---------- */
  return (
    <>
      <header className="topbar">
        <h1>파이프라인</h1>
        <div className="spacer" />
        <div className="tools">
          <Input type="search" placeholder="회사·담당자 검색" value={q} onChange={(e) => setQ(e.target.value)} />
          <Select value={ownerFilter} onChange={(e) => setOwner(e.target.value)} aria-label="담당자 필터">
            <option value="">전체 담당자</option>
            {owners.map((o) => <option key={o} value={o}>{o}</option>)}
          </Select>
          <Button onClick={exportJson} title="JSON 내보내기">내보내기</Button>
          <Button onClick={() => fileRef.current?.click()} title="JSON 가져오기">가져오기</Button>
          <Button variant="primary" className="add-btn" onClick={() => setDialog({ lead: null, stage: 'new' })}>+ 리드 추가</Button>
          <input
            ref={fileRef} type="file" accept="application/json" hidden
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) importJson(f); }}
          />
        </div>
      </header>

      <section className="kpis" aria-label="핵심 지표">
        <KpiTile label="진행 중 파이프라인" value={status === 'ready' ? kpi.open : '-'} sub={status === 'ready' ? kpi.openSub : ' '} />
        <KpiTile label="예상 매출 (가중)" value={status === 'ready' ? kpi.weighted : '-'} sub="단계별 성사 확률 반영" />
        <KpiTile label="성사 금액" value={status === 'ready' ? kpi.won : '-'} sub={status === 'ready' ? kpi.wonSub : ' '} />
        <KpiTile label="승률" value={status === 'ready' ? kpi.rate : '-'} sub={status === 'ready' ? kpi.rateSub : ' '} />
      </section>

      {status === 'loading' && <p className="status-msg">불러오는 중이에요…</p>}
      {status === 'error' && (
        <p className="status-msg error" role="alert">
          리드를 불러오지 못했어요. {loadError}
          {process.env.NODE_ENV === 'development' && (
            <> 로컬에서는 web/.env.local의 DATABASE_URL과 <code>npm run db:init</code>을 확인해 주세요.</>
          )}
        </p>
      )}

      {status === 'ready' && (
        <main className="board">
          {STAGES.map((st) => {
            const items = visible.filter((l) => l.stage === st.id).sort((a, b) => b.value - a.value);
            const sum = items.reduce((s, l) => s + l.value, 0);
            return (
              <section
                key={st.id}
                className={`col${overStage === st.id ? ' over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setOverStage(st.id); }}
                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverStage(null); }}
                onDrop={(e) => { e.preventDefault(); setOverStage(null); moveLead(e.dataTransfer.getData('text/plain'), st.id); }}
              >
                <div className="col-head">
                  <div className="col-title">
                    <Dot color={st.color} />{st.name}<Count>{items.length}</Count>
                    <button className="col-add" title="이 단계에 추가" aria-label={`${st.name}에 리드 추가`}
                      onClick={() => setDialog({ lead: null, stage: st.id })}>+</button>
                  </div>
                  <div className="col-sum">
                    {fmtMoney(sum)}{isOpenStage(st.id) ? ` · 가중 ${fmtMoney(Math.round(sum * st.prob))}` : ''}
                  </div>
                </div>
                <div className="cards">
                  {!items.length && <div className="empty">비어 있음</div>}
                  {items.map((l) => {
                    const late = !!l.due && l.due < todayStr && isOpenStage(l.stage);
                    return (
                      <article
                        key={l.id}
                        className="card"
                        style={{ ['--c' as string]: st.color }}
                        draggable
                        onDragStart={(e) => { e.dataTransfer.setData('text/plain', l.id); e.dataTransfer.effectAllowed = 'move'; }}
                        onClick={() => setDialog({ lead: l, stage: l.stage })}
                      >
                        <h4>{l.company}</h4>
                        <div className="sub">{l.contact || '담당자 미입력'}</div>
                        <div className="row">
                          <span className="val">{fmtMoney(l.value)}</span>
                          <Tag level={l.priority}>{PRIORITY_LABEL[l.priority]}</Tag>
                        </div>
                        {l.due && <div className={`due${late ? ' late' : ''}`}>{late ? '⚠ 기한 지남 · ' : '다음 액션 · '}{l.due}</div>}
                        {l.owner && <div className="due"><Avatar>{l.owner.trim().slice(0, 1)}</Avatar> {l.owner}</div>}
                        <Select
                          className="move" value={l.stage} aria-label={`${l.company} 단계 이동`}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => moveLead(l.id, e.target.value as StageId)}
                        >
                          {STAGES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </Select>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </main>
      )}

      <Modal open={!!dialog} onClose={() => setDialog(null)}>
        {dialog && (
          <LeadForm
            lead={dialog.lead}
            defaultStage={dialog.stage}
            onSubmit={saveLead}
            onDelete={removeLead}
            onCancel={() => setDialog(null)}
          />
        )}
      </Modal>
      <div className={`toast${toastOn ? ' show' : ''}`} role="status">{toastMsg}</div>
    </>
  );
}
