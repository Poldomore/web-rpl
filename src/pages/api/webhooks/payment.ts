import type { APIRoute } from 'astro';
import { handleWebhook } from '@/lib/gateway';

export const POST: APIRoute = async ({ request: req }) => {
  const { code, message } = handleWebhook(await req.text(), req.headers.get('x-signature'));
  return Response.json({ message }, { status: code });
};
