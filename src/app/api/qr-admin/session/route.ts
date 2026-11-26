import { NextRequest, NextResponse } from 'next/server';
import {
  assertQrAdminConfiguration,
  clearQrAdminCookie,
  isQrAdminAuthenticated,
  setQrAdminCookie,
  verifyQrAdminPassword,
} from '@/lib/qrAdminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    assertQrAdminConfiguration();
    return NextResponse.json({
      authenticated: isQrAdminAuthenticated(request),
    });
  } catch (error) {
    console.error('QR admin session configuration error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error de configuración.' },
      { status: 503 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    assertQrAdminConfiguration();
    const body: unknown = await request.json();
    if (
      !body ||
      typeof body !== 'object' ||
      !('password' in body) ||
      typeof body.password !== 'string'
    ) {
      return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 });
    }

    if (!verifyQrAdminPassword(body.password)) {
      return NextResponse.json({ error: 'Contraseña incorrecta.' }, { status: 401 });
    }

    const response = NextResponse.json({ authenticated: true });
    setQrAdminCookie(response);
    return response;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 });
    }

    console.error('QR admin login error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudo iniciar sesión.' },
      { status: 503 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  clearQrAdminCookie(response);
  return response;
}
