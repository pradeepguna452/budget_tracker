import { Router } from 'express';
import pool from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

async function verifyBudgetOwnership(budgetId, userId) {
  const result = await pool.query(
    'SELECT id FROM budgets WHERE id = $1 AND user_id = $2',
    [budgetId, userId]
  );
  return result.rows.length > 0;
}

router.get('/budget/:budgetId', async (req, res) => {
  try {
    const { budgetId } = req.params;
    if (!(await verifyBudgetOwnership(budgetId, req.user.id))) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const result = await pool.query(
      `SELECT be.*, c.name as category_name, c.icon as category_icon
       FROM budget_entries be
       JOIN categories c ON c.id = be.category_id
       WHERE be.budget_id = $1
       ORDER BY c.sort_order, c.name`,
      [budgetId]
    );

    res.json({ entries: result.rows });
  } catch (err) {
    console.error('Get entries error:', err);
    res.status(500).json({ error: 'Failed to fetch entries' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { budgetId, categoryId, allocated, spent } = req.body;

    if (!(await verifyBudgetOwnership(budgetId, req.user.id))) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const result = await pool.query(
      `INSERT INTO budget_entries (budget_id, category_id, allocated, spent)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (budget_id, category_id)
       DO UPDATE SET allocated = $3, spent = $4, updated_at = NOW()
       RETURNING *`,
      [budgetId, categoryId, allocated ?? 0, spent ?? 0]
    );

    res.status(201).json({ entry: result.rows[0] });
  } catch (err) {
    console.error('Create entry error:', err);
    res.status(500).json({ error: 'Failed to create entry' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { allocated, spent } = req.body;

    const existing = await pool.query(
      `SELECT be.*, b.user_id FROM budget_entries be
       JOIN budgets b ON b.id = be.budget_id
       WHERE be.id = $1`,
      [id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Entry not found' });
    }
    if (existing.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const result = await pool.query(
      `UPDATE budget_entries
       SET allocated = COALESCE($1, allocated),
           spent = COALESCE($2, spent),
           updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [allocated, spent, id]
    );

    res.json({ entry: result.rows[0] });
  } catch (err) {
    console.error('Update entry error:', err);
    res.status(500).json({ error: 'Failed to update entry' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await pool.query(
      `SELECT be.*, b.user_id FROM budget_entries be
       JOIN budgets b ON b.id = be.budget_id
       WHERE be.id = $1`,
      [id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Entry not found' });
    }
    if (existing.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await pool.query(
      'UPDATE budget_entries SET allocated = 0, spent = 0, updated_at = NOW() WHERE id = $1',
      [id]
    );

    res.json({ message: 'Entry reset' });
  } catch (err) {
    console.error('Delete entry error:', err);
    res.status(500).json({ error: 'Failed to delete entry' });
  }
});

export default router;
