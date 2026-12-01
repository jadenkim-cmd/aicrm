import { NextResponse } from 'next/server';
import { bad, readJson, serverError } from '@/lib/api';
import { isStageId } from '@/lib/leads';
import { isUuid, updateLead } from '@/lib/leads-db';

export async function POST(req: Request, ctx: RouteContext<'/api/leads/[id]/move'>) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return bad('리드를 찾을 수 없어요', 404);
  const body = (await readJson(req)) as { stage?: unknown } | undefined;
  if (!body || !isStageId(body.stage)) return bad('단계가 올바르지 않아요');
  try {
    const lead = await updateLead(id, { stage: body.stage });
    return lead ? NextResponse.json(lead) : bad('리드를 찾을 수 없어요', 404);
  } catch (e) {
    return serverError(e);
  }
}
