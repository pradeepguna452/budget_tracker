import dotenv from 'dotenv';
dotenv.config();

import app, { startCron } from './app.js';
import { runMigrations } from './db/migrate.js';
import { fetchAndCacheRate } from './services/exchangeRate.js';

const PORT = process.env.PORT || 3001;

function validateEnv() {
  const required = ['DATABASE_URL', 'JWT_SECRET'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required env vars: ${missing.join(', ')}`);
  }
}

async function bootstrap() {
  validateEnv();

  console.log('Running database migrations...');
  await runMigrations();

  try {
    await fetchAndCacheRate();
    console.log('Initial exchange rate cached');
  } catch (err) {
    console.warn('Could not fetch initial exchange rate:', err.message);
  }

  startCron();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Budget Tracker API running on port ${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});
