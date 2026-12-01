import { NextResponse } from 'next/server';
import { bad, readJson, serverError } from '@/lib/api';
import { parseLead } from '@/lib/leads';
import { deleteLead, isUuid, updateLead } from '@/lib/leads-db';

export async function PATCH(req: Request, ctx: RouteContext<'/api/leads/[id]'>) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return bad('리드를 찾을 수 없어요', 404);
  const parsed = parseLead(await readJson(req), true);
  if ('error' in parsed) return bad(parsed.error);
  try {
    const lead = await updateLead(id, parsed.data);
    return lead ? NextResponse.json(lead) : bad('리드를 찾을 수 없어요', 404);
  } catch (e) {
    return serverError(e);
  }
}

export async function DELETE(_req: Request, ctx: RouteContext<'/api/leads/[id]'>) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return bad('리드를 찾을 수 없어요', 404);
  try {
    return (await deleteLead(id)) ? NextResponse.json({ ok: true }) : bad('리드를 찾을 수 없어요', 404);
  } catch (e) {
    return serverError(e);
  }
}
