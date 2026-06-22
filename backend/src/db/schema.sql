CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users table (synced from Supabase Auth)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supabase_id TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Monthly budgets
CREATE TABLE IF NOT EXISTS budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  year INTEGER NOT NULL CHECK (year >= 2000 AND year <= 2100),
  income DECIMAL(15, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, month, year)
);

-- Budget categories (default + custom per user)
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '📦',
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Budget entries (allocated vs spent per category)
CREATE TABLE IF NOT EXISTS budget_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id UUID NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  allocated DECIMAL(15, 2) NOT NULL DEFAULT 0,
  spent DECIMAL(15, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (budget_id, category_id)
);

-- Exchange rate cache (AED → INR)
CREATE TABLE IF NOT EXISTS exchange_rates (
  id SERIAL PRIMARY KEY,
  base_currency TEXT NOT NULL DEFAULT 'AED',
  target_currency TEXT NOT NULL DEFAULT 'INR',
  rate DECIMAL(15, 6) NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_budgets_user_month_year ON budgets(user_id, year, month);
CREATE INDEX IF NOT EXISTS idx_categories_user ON categories(user_id);
CREATE INDEX IF NOT EXISTS idx_budget_entries_budget ON budget_entries(budget_id);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_fetched ON exchange_rates(fetched_at DESC);

-- Default categories (insert only if none exist)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM categories WHERE is_default = TRUE AND user_id IS NULL) THEN
    INSERT INTO categories (user_id, name, icon, is_default, sort_order) VALUES
      (NULL, 'Housing', '🏠', TRUE, 1),
      (NULL, 'Food', '🍔', TRUE, 2),
      (NULL, 'Transport', '🚗', TRUE, 3),
      (NULL, 'Utilities', '💡', TRUE, 4),
      (NULL, 'Health', '🏥', TRUE, 5),
      (NULL, 'Entertainment', '🎬', TRUE, 6),
      (NULL, 'Savings', '💰', TRUE, 7),
      (NULL, 'Personal Care', '💅', TRUE, 8),
      (NULL, 'Other', '📦', TRUE, 9);
  END IF;
END $$;
