import { NextRequest, NextResponse } from 'next/server';
import { findDynamicQrDestination } from '@/lib/dynamicQr';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  if (!/^[a-f0-9]{12}$/.test(code)) {
    return NextResponse.json({ error: 'Código QR no encontrado.' }, { status: 404 });
  }

  try {
    const destination = await findDynamicQrDestination(code);
    if (!destination) {
      return NextResponse.json({ error: 'Código QR no encontrado.' }, { status: 404 });
    }

    return NextResponse.redirect(destination, {
      status: 302,
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (error) {
    console.error('Could not resolve dynamic QR destination:', error);
    return NextResponse.json(
      { error: 'No se pudo resolver el código QR temporalmente.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
