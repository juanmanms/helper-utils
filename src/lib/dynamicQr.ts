import { randomBytes } from 'node:crypto';
import { neon } from '@neondatabase/serverless';

export interface DynamicQr {
  code: string;
  label: string;
  destination: string;
  createdAt: string;
  updatedAt: string;
}

export interface DynamicQrWithStats extends DynamicQr {
  totalClicks: number;
  dailyClicks: Array<{ date: string; clicks: number }>;
}

let schemaPromise: Promise<void> | undefined;

export function getDatabase() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('Falta configurar DATABASE_URL para conectar con Neon.');
  }

  return neon(databaseUrl);
}

export async function ensureDynamicQrSchema() {
  if (!schemaPromise) {
    const sql = getDatabase();
    schemaPromise = sql`
      CREATE TABLE IF NOT EXISTS dynamic_qr_codes (
        code VARCHAR(16) PRIMARY KEY,
        label VARCHAR(100) NOT NULL,
        destination TEXT NOT NULL,
        total_clicks BIGINT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `
      .then(async () => {
        await sql`
          ALTER TABLE dynamic_qr_codes
          ADD COLUMN IF NOT EXISTS total_clicks BIGINT NOT NULL DEFAULT 0
        `;
        await sql`
          CREATE TABLE IF NOT EXISTS dynamic_qr_daily_stats (
            code VARCHAR(16) NOT NULL REFERENCES dynamic_qr_codes(code) ON DELETE CASCADE,
            clicked_on DATE NOT NULL,
            click_count BIGINT NOT NULL DEFAULT 0,
            PRIMARY KEY (code, clicked_on)
          )
        `;
      })
      .then(() => undefined)
      .catch((error: unknown) => {
        schemaPromise = undefined;
        throw error;
      });
  }

  await schemaPromise;
}

export async function listDynamicQrs(): Promise<DynamicQrWithStats[]> {
  await ensureDynamicQrSchema();
  const sql = getDatabase();
  const [rows, stats] = await Promise.all([
    sql`
      SELECT
        code,
        label,
        destination,
        total_clicks AS "totalClicks",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM dynamic_qr_codes
      ORDER BY created_at DESC
    `,
    sql`
      SELECT code, clicked_on::text AS date, click_count AS clicks
      FROM dynamic_qr_daily_stats
      WHERE clicked_on >= CURRENT_DATE - 29
      ORDER BY clicked_on
    `,
  ]);
  const clicksByCode = new Map<string, Array<{ date: string; clicks: number }>>();
  for (const row of stats) {
    const code = String(row.code);
    const dailyClicks = clicksByCode.get(code) || [];
    dailyClicks.push({ date: String(row.date), clicks: Number(row.clicks) });
    clicksByCode.set(code, dailyClicks);
  }

  return rows.map((row) => ({
    code: String(row.code),
    label: String(row.label),
    destination: String(row.destination),
    totalClicks: Number(row.totalClicks),
    dailyClicks: clicksByCode.get(String(row.code)) || [],
    createdAt: new Date(String(row.createdAt)).toISOString(),
    updatedAt: new Date(String(row.updatedAt)).toISOString(),
  }));
}

export async function createDynamicQr(
  label: string,
  destination: string,
): Promise<DynamicQr> {
  await ensureDynamicQrSchema();
  const sql = getDatabase();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const code = randomBytes(6).toString('hex');
    const rows = await sql`
      INSERT INTO dynamic_qr_codes (code, label, destination)
      VALUES (${code}, ${label}, ${destination})
      ON CONFLICT (code) DO NOTHING
      RETURNING
        code,
        label,
        destination,
        created_at AS "createdAt",
        updated_at AS "updatedAt"
    `;

    if (rows[0]) {
      const row = rows[0];
      return {
        code: String(row.code),
        label: String(row.label),
        destination: String(row.destination),
        createdAt: new Date(String(row.createdAt)).toISOString(),
        updatedAt: new Date(String(row.updatedAt)).toISOString(),
      };
    }
  }

  throw new Error('No se pudo generar un código QR único.');
}

export async function updateDynamicQr(
  code: string,
  label: string,
  destination: string,
): Promise<DynamicQr | null> {
  await ensureDynamicQrSchema();
  const sql = getDatabase();
  const rows = await sql`
    UPDATE dynamic_qr_codes
    SET label = ${label}, destination = ${destination}, updated_at = NOW()
    WHERE code = ${code}
    RETURNING
      code,
      label,
      destination,
      created_at AS "createdAt",
      updated_at AS "updatedAt"
  `;

  if (!rows[0]) return null;

  const row = rows[0];
  return {
    code: String(row.code),
    label: String(row.label),
    destination: String(row.destination),
    createdAt: new Date(String(row.createdAt)).toISOString(),
    updatedAt: new Date(String(row.updatedAt)).toISOString(),
  };
}

export async function findDynamicQrDestination(code: string): Promise<string | null> {
  await ensureDynamicQrSchema();
  const sql = getDatabase();
  try {
    const rows = await sql`
      WITH updated_qr AS (
        UPDATE dynamic_qr_codes
        SET total_clicks = total_clicks + 1
        WHERE code = ${code}
        RETURNING code, destination
      ),
      recorded_click AS (
        INSERT INTO dynamic_qr_daily_stats (code, clicked_on, click_count)
        SELECT code, CURRENT_DATE, 1
        FROM updated_qr
        ON CONFLICT (code, clicked_on)
        DO UPDATE SET click_count = dynamic_qr_daily_stats.click_count + 1
        RETURNING code
      )
      SELECT updated_qr.destination
      FROM updated_qr
      INNER JOIN recorded_click USING (code)
    `;

    return rows[0] ? String(rows[0].destination) : null;
  } catch (error) {
    console.error('Could not record dynamic QR click; resolving destination without stats:', error);
    const rows = await sql`
      SELECT destination
      FROM dynamic_qr_codes
      WHERE code = ${code}
      LIMIT 1
    `;

    return rows[0] ? String(rows[0].destination) : null;
  }
}
