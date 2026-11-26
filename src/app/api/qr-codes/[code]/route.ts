import { NextRequest, NextResponse } from 'next/server';
import { updateDynamicQr } from '@/lib/dynamicQr';
import { isQrAdminAuthenticated } from '@/lib/qrAdminAuth';
import { validateDynamicQrInput } from '@/utils/dynamicQrValidation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    if (!isQrAdminAuthenticated(request)) {
      return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
    }
  } catch (error) {
    console.error('QR admin configuration error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error de configuración.' },
      { status: 503 },
    );
  }

  let input;
  try {
    input = validateDynamicQrInput(await request.json());
  } catch {
    return NextResponse.json({ error: 'Solicitud no válida.' }, { status: 400 });
  }

  if (!input) {
    return NextResponse.json(
      { error: 'Indica un nombre y una URL válida (http o https).' },
      { status: 400 },
    );
  }

  const { code } = await params;
  if (!/^[a-f0-9]{12}$/.test(code)) {
    return NextResponse.json({ error: 'Código QR no encontrado.' }, { status: 404 });
  }

  try {
    const qrCode = await updateDynamicQr(code, input.label, input.destination);
    if (!qrCode) {
      return NextResponse.json({ error: 'Código QR no encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ qrCode });
  } catch (error) {
    console.error('Could not update dynamic QR code:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudo actualizar el código QR.' },
      { status: 503 },
    );
  }
}
