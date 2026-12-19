// Reset a member's password from a shell (for example the Render shell):
//   node dist-server/set-password.mjs someone@example.com 'new password'
import { hashPassword, normalizeEmail } from './auth';
import { openDatabase } from './sql';

async function main() {
  const [email, password] = process.argv.slice(2);
  if (!email || !password || password.length < 8) {
    console.error('Usage: set-password <email> <new password (8+ characters)>');
    process.exit(1);
  }
  const sql = await openDatabase({ url: process.env.DATABASE_URL, pgliteDir: process.env.PGLITE_DIR });
  const { rows } = await sql.query<{ id: string }>('update accounts set password_hash = $1 where email = $2 returning id', [
    await hashPassword(password),
    normalizeEmail(email),
  ]);
  if (!rows.length) {
    console.error(`No account for ${email}`);
    process.exit(1);
  }
  await sql.query('delete from sessions where account_id = $1', [rows[0].id]);
  console.log(`Password updated for ${email}; existing sessions were signed out.`);
  await sql.close();
}

void main();
