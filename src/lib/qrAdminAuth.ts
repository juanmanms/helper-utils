import { createHmac, timingSafeEqual } from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';

export const QR_ADMIN_COOKIE = 'qr_admin_session';
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7;

export function assertQrAdminConfiguration() {
  const password = process.env.QR_ADMIN_PASSWORD;
  const secret = process.env.QR_SESSION_SECRET;

  if (!password || password.length < 12) {
    throw new Error('QR_ADMIN_PASSWORD debe tener al menos 12 caracteres.');
  }

  if (!secret || secret.length < 32) {
    throw new Error('QR_SESSION_SECRET debe tener al menos 32 caracteres.');
  }

  return { password, secret };
}

function safeEqual(first: string, second: string) {
  const firstBuffer = Buffer.from(first);
  const secondBuffer = Buffer.from(second);

  return (
    firstBuffer.length === secondBuffer.length &&
    timingSafeEqual(firstBuffer, secondBuffer)
  );
}

export function verifyQrAdminPassword(candidate: string) {
  const { password } = assertQrAdminConfiguration();
  return safeEqual(candidate, password);
}

function signExpiry(expiry: string, secret: string) {
  return createHmac('sha256', secret).update(expiry).digest('hex');
}

export function isQrAdminAuthenticated(request: NextRequest) {
  const { secret } = assertQrAdminConfiguration();
  const value = request.cookies.get(QR_ADMIN_COOKIE)?.value;
  if (!value) return false;

  const [expiry, signature, ...rest] = value.split('.');
  if (rest.length || !expiry || !signature) return false;

  const expiryTime = Number(expiry);
  if (!Number.isSafeInteger(expiryTime) || expiryTime <= Date.now()) return false;

  return safeEqual(signature, signExpiry(expiry, secret));
}

export function setQrAdminCookie(response: NextResponse) {
  const { secret } = assertQrAdminConfiguration();
  const expiry = String(Date.now() + SESSION_DURATION_SECONDS * 1000);

  response.cookies.set(QR_ADMIN_COOKIE, `${expiry}.${signExpiry(expiry, secret)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export function clearQrAdminCookie(response: NextResponse) {
  response.cookies.set(QR_ADMIN_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
}
