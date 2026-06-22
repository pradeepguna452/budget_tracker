import { Router } from 'express';
import { getCachedRate } from '../services/exchangeRate.js';

const router = Router();

router.get('/aed-inr', async (req, res) => {
  try {
    const { rate, fetched_at } = await getCachedRate();
    res.json({
      base: 'AED',
      target: 'INR',
      rate: parseFloat(rate),
      fetchedAt: fetched_at,
    });
  } catch (err) {
    console.error('Get rate error:', err);
    res.status(500).json({ error: 'Failed to fetch exchange rate' });
  }
});

export default router;
