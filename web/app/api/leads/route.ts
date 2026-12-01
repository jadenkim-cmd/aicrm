import { NextResponse } from 'next/server';
import { bad, readJson, serverError } from '@/lib/api';
import { parseLead } from '@/lib/leads';
import { createLead, listLeads } from '@/lib/leads-db';

export async function GET() {
  try {
    return NextResponse.json(await listLeads());
  } catch (e) {
    return serverError(e);
  }
}

export async function POST(req: Request) {
  const parsed = parseLead(await readJson(req), false);
  if ('error' in parsed) return bad(parsed.error);
  try {
    return NextResponse.json(await createLead(parsed.data), { status: 201 });
  } catch (e) {
    return serverError(e);
  }
}
