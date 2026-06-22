import pool from '../db/pool.js';

const DEFAULT_CATEGORIES = [
  { name: 'Housing', icon: '🏠', sort_order: 1 },
  { name: 'Food', icon: '🍔', sort_order: 2 },
  { name: 'Transport', icon: '🚗', sort_order: 3 },
  { name: 'Utilities', icon: '💡', sort_order: 4 },
  { name: 'Health', icon: '🏥', sort_order: 5 },
  { name: 'Entertainment', icon: '🎬', sort_order: 6 },
  { name: 'Savings', icon: '💰', sort_order: 7 },
  { name: 'Personal Care', icon: '💅', sort_order: 8 },
  { name: 'Other', icon: '📦', sort_order: 9 },
];

export async function findOrCreateUser({ supabaseId, email, name, avatarUrl }) {
  const existing = await pool.query(
    'SELECT * FROM users WHERE supabase_id = $1',
    [supabaseId]
  );

  if (existing.rows.length > 0) {
    const user = existing.rows[0];
    if (name && name !== user.name) {
      const updated = await pool.query(
        'UPDATE users SET name = $1, avatar_url = COALESCE($2, avatar_url) WHERE id = $3 RETURNING *',
        [name, avatarUrl, user.id]
      );
      return updated.rows[0];
    }
    return user;
  }

  const result = await pool.query(
    `INSERT INTO users (supabase_id, email, name, avatar_url)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [supabaseId, email, name || email.split('@')[0], avatarUrl]
  );
  return result.rows[0];
}

export async function getCategoriesForUser(userId) {
  const result = await pool.query(
    `SELECT * FROM categories
     WHERE user_id IS NULL OR user_id = $1
     ORDER BY sort_order, name`,
    [userId]
  );
  return result.rows;
}

export async function ensureBudgetEntries(budgetId, userId) {
  const categories = await getCategoriesForUser(userId);
  for (const cat of categories) {
    await pool.query(
      `INSERT INTO budget_entries (budget_id, category_id, allocated, spent)
       VALUES ($1, $2, 0, 0)
       ON CONFLICT (budget_id, category_id) DO NOTHING`,
      [budgetId, cat.id]
    );
  }
}

export { DEFAULT_CATEGORIES };
