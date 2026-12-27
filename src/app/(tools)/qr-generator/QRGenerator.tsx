'use client';

import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { QRCodeErrorCorrectionLevel } from 'qrcode';

const QRGenerator: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [value, setValue] = useState('https://example.com');
  const [foreground, setForeground] = useState('#111827');
  const [background, setBackground] = useState('#ffffff');
  const [size, setSize] = useState(320);
  const [margin, setMargin] = useState(4);
  const [errorCorrection, setErrorCorrection] =
    useState<QRCodeErrorCorrectionLevel>('M');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!canvasRef.current) return;

    if (!value.trim()) {
      const context = canvasRef.current.getContext('2d');
      context?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      setError('');
      return;
    }

    QRCode.toCanvas(canvasRef.current, value, {
      width: size,
      margin,
      errorCorrectionLevel: errorCorrection,
      color: {
        dark: foreground,
        light: background,
      },
    }).catch((reason) => {
      setError(reason instanceof Error ? reason.message : 'No se pudo generar el código QR');
    });
  }, [value, foreground, background, size, margin, errorCorrection]);

  const downloadQR = () => {
    const canvas = canvasRef.current;
    if (!canvas || !value.trim()) return;

    const link = document.createElement('a');
    link.download = 'codigo-qr.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const downloadSVG = async () => {
    if (!value.trim()) return;

    try {
      const svg = await QRCode.toString(value, {
        type: 'svg',
        width: size,
        margin,
        errorCorrectionLevel: errorCorrection,
        color: {
          dark: foreground,
          light: '#00000000',
        },
      });
      const link = document.createElement('a');
      link.download = 'codigo-qr.svg';
      link.href = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      link.click();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo generar el SVG');
    }
  };

  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center">
      <div className="w-full max-w-5xl bg-white p-6 md:p-8 rounded-lg shadow-lg">
        <h1 className="text-2xl font-bold mb-2 text-center">Generador de Códigos QR</h1>
        <p className="text-sm text-gray-600 text-center mb-6">
          Convierte cualquier enlace o texto en un código QR personalizado.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_320px] gap-8">
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contenido
              </label>
              <textarea
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="https://ejemplo.com o texto"
                rows={4}
                className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Color del código
                </label>
                <input
                  type="color"
                  value={foreground}
                  onChange={(event) => setForeground(event.target.value)}
                  className="h-10 w-full rounded-md border border-gray-300 cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Color de fondo
                </label>
                <input
                  type="color"
                  value={background}
                  onChange={(event) => setBackground(event.target.value)}
                  className="h-10 w-full rounded-md border border-gray-300 cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tamaño: {size}px
                </label>
                <input
                  type="range"
                  min="128"
                  max="640"
                  step="32"
                  value={size}
                  onChange={(event) => setSize(Number(event.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Margen: {margin} módulos
                </label>
                <input
                  type="range"
                  min="0"
                  max="8"
                  value={margin}
                  onChange={(event) => setMargin(Number(event.target.value))}
                  className="w-full"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Corrección de errores
              </label>
              <select
                value={errorCorrection}
                onChange={(event) =>
                  setErrorCorrection(
                    event.target.value as QRCodeErrorCorrectionLevel,
                  )
                }
                className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="L">Baja (7%)</option>
                <option value="M">Media (15%)</option>
                <option value="Q">Alta (25%)</option>
                <option value="H">Máxima (30%)</option>
              </select>
            </div>

            {error && (
              <p className="text-sm text-red-600" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-col items-center">
            <div className="min-h-[320px] w-full flex items-center justify-center rounded-lg border border-gray-200 bg-gray-50 p-4 overflow-hidden">
              {value.trim() ? (
                <canvas ref={canvasRef} className="max-w-full h-auto" />
              ) : (
                <p className="text-sm text-gray-500">Introduce contenido para generar el QR</p>
              )}
            </div>
            <div className="mt-4 flex w-full flex-col gap-2">
              <button
                type="button"
                onClick={downloadQR}
                disabled={!value.trim()}
                className="w-full rounded-md bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                Descargar PNG
              </button>
              <button
                type="button"
                onClick={downloadSVG}
                disabled={!value.trim()}
                className="w-full rounded-md border border-blue-600 px-4 py-3 font-medium text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-gray-300 disabled:text-gray-400"
              >
                Descargar SVG transparente
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRGenerator;
