import { Router } from 'express';
import pool from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';
import { ensureBudgetEntries } from '../services/userService.js';

const router = Router();

router.use(authenticate);

router.get('/:year/:month', async (req, res) => {
  try {
    const { year, month } = req.params;
    const userId = req.user.id;

    let budget = await pool.query(
      'SELECT * FROM budgets WHERE user_id = $1 AND year = $2 AND month = $3',
      [userId, year, month]
    );

    if (budget.rows.length === 0) {
      const created = await pool.query(
        `INSERT INTO budgets (user_id, month, year, income)
         VALUES ($1, $2, $3, 0)
         RETURNING *`,
        [userId, month, year]
      );
      budget = created;
      await ensureBudgetEntries(budget.rows[0].id, userId);
    } else {
      await ensureBudgetEntries(budget.rows[0].id, userId);
    }

    const entries = await pool.query(
      `SELECT be.*, c.name as category_name, c.icon as category_icon, c.is_default, c.user_id as category_user_id
       FROM budget_entries be
       JOIN categories c ON c.id = be.category_id
       WHERE be.budget_id = $1
       ORDER BY c.sort_order, c.name`,
      [budget.rows[0].id]
    );

    const totals = entries.rows.reduce(
      (acc, e) => ({
        allocated: acc.allocated + parseFloat(e.allocated),
        spent: acc.spent + parseFloat(e.spent),
      }),
      { allocated: 0, spent: 0 }
    );

    res.json({
      budget: budget.rows[0],
      entries: entries.rows,
      totals,
    });
  } catch (err) {
    console.error('Get budget error:', err);
    res.status(500).json({ error: 'Failed to fetch budget' });
  }
});

router.put('/:year/:month', async (req, res) => {
  try {
    const { year, month } = req.params;
    const { income } = req.body;
    const userId = req.user.id;

    const result = await pool.query(
      `INSERT INTO budgets (user_id, month, year, income)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, month, year)
       DO UPDATE SET income = $4, updated_at = NOW()
       RETURNING *`,
      [userId, month, year, income ?? 0]
    );

    await ensureBudgetEntries(result.rows[0].id, userId);
    res.json({ budget: result.rows[0] });
  } catch (err) {
    console.error('Update budget error:', err);
    res.status(500).json({ error: 'Failed to update budget' });
  }
});

router.delete('/:year/:month', async (req, res) => {
  try {
    const { year, month } = req.params;
    const userId = req.user.id;

    await pool.query(
      'DELETE FROM budgets WHERE user_id = $1 AND year = $2 AND month = $3',
      [userId, year, month]
    );

    res.json({ message: 'Budget deleted' });
  } catch (err) {
    console.error('Delete budget error:', err);
    res.status(500).json({ error: 'Failed to delete budget' });
  }
});

export default router;
