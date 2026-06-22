import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function runMigrations() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL is not set. In Railway: add PostgreSQL, then link DATABASE_URL in your backend service Variables.'
    );
  }

  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const client = await pool.connect();
  try {
    await client.query(schema);
    console.log('Database migration completed successfully.');
  } finally {
    client.release();
  }
}

const isDirectRun = process.argv[1] === fileURLToPath(import.meta.url);

if (isDirectRun) {
  runMigrations()
    .then(() => pool.end())
    .catch((err) => {
      console.error('Migration failed:', err.message);
      process.exit(1);
    });
}
