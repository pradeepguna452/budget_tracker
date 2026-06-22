import pool from '../db/pool.js';

const API_URL = 'https://v6.exchangerate-api.com/v6';

export async function fetchAndCacheRate() {
  const apiKey = process.env.EXCHANGE_RATE_API_KEY;
  if (!apiKey) {
    throw new Error('EXCHANGE_RATE_API_KEY is not configured');
  }

  const response = await fetch(`${API_URL}/${apiKey}/pair/AED/INR`);
  if (!response.ok) {
    throw new Error(`Exchange rate API error: ${response.status}`);
  }

  const data = await response.json();
  if (data.result !== 'success') {
    throw new Error(`Exchange rate API failed: ${data['error-type'] || 'unknown'}`);
  }

  const rate = data.conversion_rate;

  await pool.query(
    `INSERT INTO exchange_rates (base_currency, target_currency, rate, fetched_at)
     VALUES ('AED', 'INR', $1, NOW())`,
    [rate]
  );

  return rate;
}

export async function getCachedRate() {
  const result = await pool.query(
    `SELECT rate, fetched_at FROM exchange_rates
     WHERE base_currency = 'AED' AND target_currency = 'INR'
     ORDER BY fetched_at DESC
     LIMIT 1`
  );

  if (result.rows.length === 0) {
    return { rate: await fetchAndCacheRate(), fetched_at: new Date() };
  }

  const { rate, fetched_at } = result.rows[0];
  const ageMs = Date.now() - new Date(fetched_at).getTime();
  const oneHour = 60 * 60 * 1000;

  if (ageMs > oneHour) {
    try {
      const freshRate = await fetchAndCacheRate();
      return { rate: freshRate, fetched_at: new Date() };
    } catch (err) {
      console.error('Failed to refresh rate, using cached:', err.message);
      return { rate, fetched_at };
    }
  }

  return { rate, fetched_at };
}

import cron from 'node-cron';

export function startRateRefreshCron() {
  cron.schedule('0 * * * *', async () => {
    try {
      const rate = await fetchAndCacheRate();
      console.log(`Exchange rate refreshed: 1 AED = ${rate} INR`);
    } catch (err) {
      console.error('Hourly rate refresh failed:', err.message);
    }
  });
  console.log('Exchange rate cron scheduled (every hour)');
}
