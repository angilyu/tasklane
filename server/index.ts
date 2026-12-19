import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from './app';
import { openDatabase } from './sql';

const env = process.env;
const flag = (v: string | undefined) => v === '1' || v === 'true';
const here = dirname(fileURLToPath(import.meta.url));

async function main() {
  const production = env.NODE_ENV === 'production';
  if (production && !env.DATABASE_URL && !flag(env.ALLOW_PGLITE)) {
    // The embedded database lives on the instance's ephemeral disk, so production must use Postgres.
    throw new Error('DATABASE_URL is required in production (set ALLOW_PGLITE=true to override).');
  }
  const sql = await openDatabase({ url: env.DATABASE_URL, pgliteDir: env.PGLITE_DIR ?? resolve(here, '../.data/pglite') });
  const { app } = await buildApp({
    sql,
    seedDemo: flag(env.SEED_DEMO),
    demoPassword: env.DEMO_PASSWORD,
    workspaceName: env.WORKSPACE_NAME,
    allowTestReset: flag(env.ENABLE_TEST_RESET),
    secureCookies: production,
    publicUrl: env.PUBLIC_URL || env.RENDER_EXTERNAL_URL || undefined,
    staticDir: env.STATIC_DIR ?? resolve(here, '../dist'),
    logger: production,
  });
  const port = Number(env.PORT ?? 3001);
  await app.listen({ port, host: env.HOST ?? (production ? '0.0.0.0' : '127.0.0.1') });
  console.log(`Tasklane server listening on http://localhost:${port}`);

  const shutdown = async () => {
    await app.close();
    await sql.close();
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
