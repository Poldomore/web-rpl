import { NextResponse } from 'next/server';
import { handleWebhook } from '@/lib/gateway';

export async function POST(req: Request) {
  const { code, message } = handleWebhook(await req.text(), req.headers.get('x-signature'));
  return NextResponse.json({ message }, { status: code });
}
