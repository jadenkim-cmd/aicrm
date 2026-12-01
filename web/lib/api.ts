import { NextResponse } from 'next/server';
import { DbConfigError } from '@/lib/db';

export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** 오류 내용은 서버 로그에만 남기고, 응답에는 일반 문구만 보내요. (DbConfigError 메시지에는 비밀번호가 없어요) */
export function serverError(e: unknown) {
  console.error('[api]', e instanceof Error ? e.message : e);
  if (e instanceof DbConfigError) return bad('서버의 DB 설정에 문제가 있어요. 관리자에게 알려 주세요', 500);
  return bad('서버에서 문제가 생겼어요. 잠시 후 다시 시도해 주세요', 500);
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return undefined;
  }
}
