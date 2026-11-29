import "server-only";
import { Pool, type QueryResultRow } from "pg";

export const dbConfigured = Boolean(process.env.DATABASE_URL);

// One shared connection pool (kept across hot reloads in development).
const g = globalThis as unknown as { __amoraPool?: Pool };
function pool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set in .env.local");
  g.__amoraPool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
  return g.__amoraPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  const res = await pool().query<T>(text, params);
  return res.rows;
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  return (await query<T>(text, params))[0] ?? null;
}
