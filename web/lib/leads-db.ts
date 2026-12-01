import { getPool } from '@/lib/db';
import type { Lead, LeadInput } from '@/lib/leads';

const COLS = `id, company, contact, phone, email, value, priority, stage, owner,
  to_char(due, 'YYYY-MM-DD') AS due, note, created_at AS "createdAt"`;

export const isUuid = (s: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

export async function listLeads(): Promise<Lead[]> {
  const { rows } = await getPool().query(`SELECT ${COLS} FROM leads ORDER BY created_at, id`);
  return rows;
}

export async function createLead(d: Partial<LeadInput>): Promise<Lead> {
  const { rows } = await getPool().query(
    `INSERT INTO leads (company, contact, phone, email, value, priority, stage, owner, due, note)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING ${COLS}`,
    [d.company, d.contact ?? '', d.phone ?? '', d.email ?? '', d.value ?? 0, d.priority ?? 'mid',
     d.stage ?? 'new', d.owner ?? '', d.due ?? null, d.note ?? ''],
  );
  return rows[0];
}

// SET에 들어가는 건 아래 허용 목록의 컬럼 이름뿐이고, 값은 모두 $n 바인딩이에요.
const UPDATABLE = ['company', 'contact', 'phone', 'email', 'value', 'priority', 'stage', 'owner', 'due', 'note'] as const;

export async function updateLead(id: string, d: Partial<LeadInput>): Promise<Lead | null> {
  const sets: string[] = [];
  const params: unknown[] = [];
  for (const k of UPDATABLE) {
    if (k in d) {
      params.push(d[k]);
      sets.push(`${k} = $${params.length}`);
    }
  }
  if (!sets.length) {
    const { rows } = await getPool().query(`SELECT ${COLS} FROM leads WHERE id = $1`, [id]);
    return rows[0] ?? null;
  }
  params.push(id);
  const { rows } = await getPool().query(
    `UPDATE leads SET ${sets.join(', ')}, updated_at = now() WHERE id = $${params.length} RETURNING ${COLS}`,
    params,
  );
  return rows[0] ?? null;
}

export async function deleteLead(id: string): Promise<boolean> {
  const { rowCount } = await getPool().query('DELETE FROM leads WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}
