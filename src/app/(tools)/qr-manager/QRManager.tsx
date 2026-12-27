'use client';

import React, { FormEvent, useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Image from 'next/image';
import type { DynamicQr, DynamicQrWithStats } from '@/lib/dynamicQr';

function responseError(data: { error?: string }, fallback: string) {
  return data.error || fallback;
}

function getLast30Days() {
  const today = new Date();
  const days: Array<{ date: string; label: string }> = [];

  for (let offset = 29; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() - offset,
    ));
    days.push({
      date: date.toISOString().slice(0, 10),
      label: new Intl.DateTimeFormat('es-ES', {
        day: '2-digit',
        month: 'short',
        timeZone: 'UTC',
      }).format(date),
    });
  }

  return days;
}

function ClickStats({ qrCode }: { qrCode: DynamicQrWithStats }) {
  const clicksByDate = new Map(
    qrCode.dailyClicks.map(({ date, clicks }) => [date, clicks]),
  );
  const days = getLast30Days().map((day) => ({
    ...day,
    clicks: clicksByDate.get(day.date) || 0,
  }));
  const maxClicks = Math.max(...days.map((day) => day.clicks), 1);
  const numberFormatter = new Intl.NumberFormat('es-ES');

  return (
    <section className="mt-4 rounded-md bg-gray-50 p-4" aria-label={`Estadísticas de ${qrCode.label}`}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="font-medium text-gray-800">Escaneos</h3>
        <p className="text-sm text-gray-600">
          Total: <span className="font-semibold text-gray-900">{numberFormatter.format(qrCode.totalClicks)}</span>
        </p>
      </div>
      <p className="mb-2 text-xs text-gray-500">Por día · últimos 30 días</p>
      <div
        className="flex h-24 items-end gap-1"
        role="img"
        aria-label={`Escaneos diarios de los últimos 30 días para ${qrCode.label}`}
      >
        {days.map((day) => (
          <div
            key={day.date}
            title={`${day.label}: ${numberFormatter.format(day.clicks)} escaneos`}
            aria-label={`${day.date}: ${day.clicks} escaneos`}
            className="min-w-0 flex-1 rounded-t-sm bg-blue-500"
            style={{ height: `${Math.max((day.clicks / maxClicks) * 100, 3)}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-gray-500">
        <span>{days[0].label}</span>
        <span>{days[days.length - 1].label}</span>
      </div>
    </section>
  );
}

function DynamicQrCard({
  qrCode,
  onUpdated,
}: {
  qrCode: DynamicQrWithStats;
  onUpdated: (updated: DynamicQr) => void;
}) {
  const [label, setLabel] = useState(qrCode.label);
  const [destination, setDestination] = useState(qrCode.destination);
  const [qrImage, setQrImage] = useState('');
  const [qrSvg, setQrSvg] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const baseUrl = process.env.APP_URL?.replace(/\/+$/, '');
  const [appOrigin, setAppOrigin] = useState(baseUrl || '');
  const shortUrl = appOrigin ? `${appOrigin}/r/${qrCode.code}` : '';

  useEffect(() => {
    if (!baseUrl) setAppOrigin(window.location.origin);
  }, [baseUrl]);

  useEffect(() => {
    if (!shortUrl) return;
    QRCode.toDataURL(shortUrl, { width: 240, margin: 2, errorCorrectionLevel: 'M' })
      .then(setQrImage)
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : 'No se pudo generar la imagen QR.');
      });
    QRCode.toString(shortUrl, {
      type: 'svg',
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { light: '#00000000' },
    })
      .then(setQrSvg)
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : 'No se pudo generar el SVG.');
      });
  }, [shortUrl]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      const response = await fetch(`/api/qr-codes/${qrCode.code}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label, destination }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(responseError(data, 'No se pudo guardar.'));
      onUpdated(data.qrCode as DynamicQr);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('No se pudo copiar el enlace. Cópialo manualmente.');
    }
  };

  return (
    <article className="grid gap-5 rounded-lg border border-gray-200 bg-white p-5 md:grid-cols-[200px_1fr]">
      <div className="flex flex-col items-center gap-3">
        {qrImage ? (
          <Image
            src={qrImage}
            alt={`Código QR: ${label}`}
            width={192}
            height={192}
            unoptimized
            className="h-48 w-48"
          />
        ) : (
          <div className="flex h-48 w-48 items-center justify-center bg-gray-100 text-sm text-gray-500">
            Generando QR...
          </div>
        )}
        {qrImage && (
          <div className="flex flex-col items-center gap-1">
            <a
              href={qrImage}
              download={`qr-${qrCode.code}.png`}
              className="text-sm font-medium text-blue-700 hover:underline"
            >
              Descargar PNG
            </a>
            {qrSvg && (
              <a
                href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`}
                download={`qr-${qrCode.code}.svg`}
                className="text-sm font-medium text-blue-700 hover:underline"
              >
                Descargar SVG transparente
              </a>
            )}
          </div>
        )}
      </div>

      <form onSubmit={save} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Nombre</label>
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            maxLength={100}
            required
            className="w-full rounded-md border border-gray-300 p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Destino</label>
          <input
            type="url"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            maxLength={2048}
            required
            className="w-full rounded-md border border-gray-300 p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Enlace del QR</label>
          <div className="flex gap-2">
            <input
              readOnly
              value={shortUrl}
              className="min-w-0 flex-1 rounded-md border border-gray-300 bg-gray-50 p-2 text-sm"
            />
            <button
              type="button"
              onClick={copyLink}
              className="rounded-md border border-gray-300 px-3 text-sm hover:bg-gray-50"
            >
              {copied ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </div>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </form>
      <div className="md:col-start-2">
        <ClickStats qrCode={qrCode} />
      </div>
    </article>
  );
}

const QRManager: React.FC = () => {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [password, setPassword] = useState('');
  const [qrCodes, setQrCodes] = useState<DynamicQrWithStats[]>([]);
  const [label, setLabel] = useState('');
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadQrCodes = useCallback(async () => {
    const response = await fetch('/api/qr-codes');
    const data = await response.json();
    if (!response.ok) throw new Error(responseError(data, 'No se pudieron cargar los códigos.'));
    setQrCodes(data.qrCodes as DynamicQrWithStats[]);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/qr-admin/session')
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(responseError(data, 'No se pudo comprobar la sesión.'));
        if (!active) return;
        setAuthenticated(data.authenticated);
        if (data.authenticated) await loadQrCodes();
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Error de conexión.');
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [loadQrCodes]);

  const login = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/qr-admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(responseError(data, 'No se pudo iniciar sesión.'));
      setAuthenticated(true);
      setPassword('');
      await loadQrCodes();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  const createQr = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/qr-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label, destination }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(responseError(data, 'No se pudo crear el código.'));
      setQrCodes((current) => [
        {
          ...(data.qrCode as DynamicQr),
          totalClicks: 0,
          dailyClicks: [],
        },
        ...current,
      ]);
      setLabel('');
      setDestination('');
      setNotice('Código creado. Puedes cambiar el destino más adelante sin reimprimirlo.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo crear el código.');
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await fetch('/api/qr-admin/session', { method: 'DELETE' });
    setAuthenticated(false);
    setQrCodes([]);
  };

  if (checkingSession) {
    return <p className="py-12 text-center text-gray-600">Comprobando acceso...</p>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 py-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Gestión de QR dinámicos</h1>
          <p className="mt-1 text-sm text-gray-600">
            Cambia el destino cuando quieras; el enlace y el QR descargado se mantienen.
          </p>
        </div>
        {authenticated && (
          <button onClick={logout} className="text-sm text-blue-700 hover:underline">
            Cerrar sesión
          </button>
        )}
      </header>

      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}

      {!authenticated ? (
        <form onSubmit={login} className="mx-auto max-w-md space-y-4 rounded-lg bg-white p-6 shadow">
          <h2 className="text-lg font-semibold">Acceso de administrador</h2>
          <label className="block text-sm font-medium text-gray-700">
            Contraseña
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              className="mt-2 w-full rounded-md border border-gray-300 p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      ) : (
        <>
          <form onSubmit={createQr} className="space-y-4 rounded-lg bg-white p-6 shadow">
            <h2 className="text-lg font-semibold">Crear un QR dinámico</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">
                Nombre para identificarlo
                <input
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                  maxLength={100}
                  placeholder="Menú del restaurante"
                  required
                  className="mt-2 w-full rounded-md border border-gray-300 p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>
              <label className="text-sm font-medium text-gray-700">
                URL de destino
                <input
                  type="url"
                  value={destination}
                  onChange={(event) => setDestination(event.target.value)}
                  maxLength={2048}
                  placeholder="https://ejemplo.com"
                  required
                  className="mt-2 w-full rounded-md border border-gray-300 p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? 'Creando...' : 'Crear código QR'}
            </button>
            {notice && <p className="text-sm text-green-700" role="status">{notice}</p>}
          </form>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Tus códigos ({qrCodes.length})</h2>
            {qrCodes.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-600">
                Aún no has creado códigos QR dinámicos.
              </p>
            ) : (
              qrCodes.map((qrCode) => (
                <DynamicQrCard
                  key={qrCode.code}
                  qrCode={qrCode}
                  onUpdated={(updated) =>
                    setQrCodes((current) =>
                      current.map((item) =>
                        item.code === updated.code ? { ...item, ...updated } : item,
                      ),
                    )
                  }
                />
              ))
            )}
          </section>
          <p className="text-xs text-gray-500">
            Configura APP_URL con el dominio permanente de producción antes de
            descargar e imprimir los códigos.
          </p>
        </>
      )}
    </div>
  );
};

export default QRManager;
