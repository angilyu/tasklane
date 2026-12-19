import { mkdirSync } from 'node:fs';
import pg from 'pg';

export interface Sql {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<{ rows: T[] }>;
  close(): Promise<void>;
}

/**
 * Postgres when DATABASE_URL is set (production on Render), otherwise an
 * embedded PGlite database for local development and tests.
 */
export async function openDatabase(opts: { url?: string; pgliteDir?: string }): Promise<Sql> {
  if (opts.url) {
    const pool = new pg.Pool({ connectionString: opts.url, max: 5 });
    return {
      query: async <T>(text: string, params?: unknown[]) => ({ rows: (await pool.query(text, params)).rows as T[] }),
      close: () => pool.end(),
    };
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const inMemory = !opts.pgliteDir || opts.pgliteDir === 'memory';
  if (!inMemory) mkdirSync(opts.pgliteDir!, { recursive: true });
  const db = inMemory ? new PGlite() : new PGlite(opts.pgliteDir);
  await db.waitReady;
  return {
    query: async <T>(text: string, params?: unknown[]) => ({ rows: (await db.query<T>(text, params)).rows }),
    close: () => db.close(),
  };
}

export async function migrate(sql: Sql): Promise<void> {
  await sql.query(`
    create table if not exists accounts (
      id text primary key,
      email text not null unique,
      name text not null,
      password_hash text not null,
      role text not null default 'member',
      created_at timestamptz not null default now()
    )`);
  await sql.query(`
    create table if not exists sessions (
      token_hash text primary key,
      account_id text not null references accounts(id) on delete cascade,
      expires_at timestamptz not null,
      created_at timestamptz not null default now()
    )`);
  await sql.query(`
    create table if not exists invites (
      token_hash text primary key,
      email text,
      created_by text not null,
      expires_at timestamptz not null,
      used_at timestamptz,
      created_at timestamptz not null default now()
    )`);
  await sql.query(`
    create table if not exists workspace_state (
      id text primary key,
      data jsonb not null,
      version bigint not null,
      updated_at timestamptz not null default now()
    )`);
}
