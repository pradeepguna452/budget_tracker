import { Router } from 'express';
import pool from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM categories
       WHERE user_id IS NULL OR user_id = $1
       ORDER BY sort_order, name`,
      [req.user.id]
    );
    res.json({ categories: result.rows });
  } catch (err) {
    console.error('Get categories error:', err);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, icon } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    const maxOrder = await pool.query(
      `SELECT COALESCE(MAX(sort_order), 0) + 1 as next_order
       FROM categories WHERE user_id = $1 OR user_id IS NULL`,
      [req.user.id]
    );

    const result = await pool.query(
      `INSERT INTO categories (user_id, name, icon, is_default, sort_order)
       VALUES ($1, $2, $3, FALSE, $4)
       RETURNING *`,
      [req.user.id, name.trim(), icon || '📦', maxOrder.rows[0].next_order]
    );

    res.status(201).json({ category: result.rows[0] });
  } catch (err) {
    console.error('Create category error:', err);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, icon } = req.body;

    const existing = await pool.query(
      'SELECT * FROM categories WHERE id = $1',
      [id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const cat = existing.rows[0];
    if (cat.is_default && cat.user_id === null) {
      return res.status(403).json({ error: 'Cannot edit default categories' });
    }
    if (cat.user_id && cat.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const result = await pool.query(
      `UPDATE categories SET name = COALESCE($1, name), icon = COALESCE($2, icon)
       WHERE id = $3 RETURNING *`,
      [name?.trim(), icon, id]
    );

    res.json({ category: result.rows[0] });
  } catch (err) {
    console.error('Update category error:', err);
    res.status(500).json({ error: 'Failed to update category' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await pool.query(
      'SELECT * FROM categories WHERE id = $1',
      [id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const cat = existing.rows[0];
    if (cat.is_default && cat.user_id === null) {
      return res.status(403).json({ error: 'Cannot delete default categories' });
    }
    if (cat.user_id && cat.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await pool.query('DELETE FROM categories WHERE id = $1', [id]);
    res.json({ message: 'Category deleted' });
  } catch (err) {
    console.error('Delete category error:', err);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

export default router;
