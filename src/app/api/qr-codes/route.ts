import { NextRequest, NextResponse } from 'next/server';
import { createDynamicQr, listDynamicQrs } from '@/lib/dynamicQr';
import { isQrAdminAuthenticated } from '@/lib/qrAdminAuth';
import { validateDynamicQrInput } from '@/utils/dynamicQrValidation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function authorizationResponse(request: NextRequest) {
  try {
    return isQrAdminAuthenticated(request)
      ? null
      : NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  } catch (error) {
    console.error('QR admin configuration error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error de configuración.' },
      { status: 503 },
    );
  }
}

export async function GET(request: NextRequest) {
  const authorizationError = authorizationResponse(request);
  if (authorizationError) return authorizationError;

  try {
    return NextResponse.json({ qrCodes: await listDynamicQrs() });
  } catch (error) {
    console.error('Could not list dynamic QR codes:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudieron cargar los códigos QR.' },
      { status: 503 },
    );
  }
}

export async function POST(request: NextRequest) {
  const authorizationError = authorizationResponse(request);
  if (authorizationError) return authorizationError;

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

  try {
    const qrCode = await createDynamicQr(input.label, input.destination);
    return NextResponse.json({ qrCode }, { status: 201 });
  } catch (error) {
    console.error('Could not create dynamic QR code:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'No se pudo crear el código QR.' },
      { status: 503 },
    );
  }
}
