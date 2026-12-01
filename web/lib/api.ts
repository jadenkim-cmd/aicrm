import { NextResponse } from 'next/server';

export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** DB 오류는 서버 로그에만 남기고, 응답에는 일반 문구만 보내요 */
export function serverError(e: unknown) {
  console.error('[api]', e instanceof Error ? e.message : e);
  return bad('서버에서 문제가 생겼어요. 잠시 후 다시 시도해 주세요', 500);
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return undefined;
  }
}
