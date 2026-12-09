import { NextRequest, NextResponse } from 'next/server';
import { addSubscription, removeSubscription } from '@/lib/pushStorage';
import { PUSH_ENABLED } from '@/lib/pushEnabled';
import { isPushEndpoint, parseSubscription } from '@/lib/pushValidation';

export async function POST(req: NextRequest) {
  if (!PUSH_ENABLED) {
    return NextResponse.json({ error: 'Push alerts are paused' }, { status: 503 });
  }
  try {
    const body = await req.json().catch(() => null);
    const valid = parseSubscription(body);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 });
    }

    await addSubscription({ ...valid, createdAt: new Date().toISOString() });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[push/subscribe POST]', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const endpoint = (body as { endpoint?: unknown } | null)?.endpoint;
    if (!isPushEndpoint(endpoint)) {
      return NextResponse.json({ error: 'Invalid endpoint' }, { status: 400 });
    }
    await removeSubscription(endpoint);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[push/subscribe DELETE]', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
