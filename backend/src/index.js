import app, { startCron } from './app.js';
import { fetchAndCacheRate } from './services/exchangeRate.js';

const PORT = process.env.PORT || 3001;

async function bootstrap() {
  try {
    await fetchAndCacheRate();
    console.log('Initial exchange rate cached');
  } catch (err) {
    console.warn('Could not fetch initial exchange rate:', err.message);
  }

  startCron();

  app.listen(PORT, () => {
    console.log(`Budget Tracker API running on port ${PORT}`);
  });
}

bootstrap();
