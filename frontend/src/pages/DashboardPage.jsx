import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { api } from '../lib/api';
import { MONTHS } from '../lib/utils';
import CurrencyToggle from '../components/CurrencyToggle';
import CategoryCard from '../components/CategoryCard';
import CategoryModal from '../components/CategoryModal';
import ProgressBar from '../components/ProgressBar';

export default function DashboardPage() {
  const { user, signOut } = useAuth();
  const { display, rate, rateFetchedAt } = useCurrency();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [budget, setBudget] = useState(null);
  const [entries, setEntries] = useState([]);
  const [totals, setTotals] = useState({ allocated: 0, spent: 0 });
  const [loading, setLoading] = useState(true);
  const [editingIncome, setEditingIncome] = useState(false);
  const [income, setIncome] = useState(0);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const loadBudget = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.budget.get(year, month);
      setBudget(data.budget);
      setEntries(data.entries);
      setTotals(data.totals);
      setIncome(data.budget.income);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    loadBudget();
  }, [loadBudget]);

  const handleIncomeSave = async () => {
    try {
      const { budget: updated } = await api.budget.update(year, month, parseFloat(income) || 0);
      setBudget(updated);
      setEditingIncome(false);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleEntryUpdate = (updated) => {
    setEntries((prev) => {
      const next = prev.map((e) => (e.id === updated.id ? { ...e, ...updated } : e));
      const newTotals = next.reduce(
        (acc, e) => ({
          allocated: acc.allocated + parseFloat(e.allocated),
          spent: acc.spent + parseFloat(e.spent),
        }),
        { allocated: 0, spent: 0 }
      );
      setTotals(newTotals);
      return next;
    });
  };

  const handleCategorySave = async () => {
    await loadBudget();
    setShowCategoryModal(false);
    setEditingCategory(null);
  };

  const handleDeleteCategory = async (categoryId) => {
    if (!confirm('Delete this custom category?')) return;
    try {
      await api.categories.delete(categoryId);
      await loadBudget();
    } catch (err) {
      alert(err.message);
    }
  };

  const changeMonth = (delta) => {
    let newMonth = month + delta;
    let newYear = year;
    if (newMonth > 12) { newMonth = 1; newYear++; }
    if (newMonth < 1) { newMonth = 12; newYear--; }
    setMonth(newMonth);
    setYear(newYear);
  };

  const incomeNum = parseFloat(budget?.income) || 0;
  const remainingBudget = incomeNum - totals.spent;
  const savingsRate = incomeNum > 0 ? ((incomeNum - totals.spent) / incomeNum) * 100 : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">💰</span>
            <span className="font-bold text-gray-900 hidden sm:inline">Budget Tracker</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <CurrencyToggle />
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium text-gray-900">{user?.name}</p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
            <button onClick={signOut} className="btn-secondary text-xs sm:text-sm px-2 sm:px-4">
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Month Navigator */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => changeMonth(-1)} className="btn-secondary px-3 py-1.5">
            ←
          </button>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {MONTHS[month - 1]} {year}
          </h1>
          <button onClick={() => changeMonth(1)} className="btn-secondary px-3 py-1.5">
            →
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-brand-500 border-t-transparent" />
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className="card">
                <p className="text-sm text-gray-500 mb-1">Monthly Income</p>
                {editingIncome ? (
                  <div className="flex gap-2">
                    <input
                      type="number"
                      className="input"
                      value={income}
                      onChange={(e) => setIncome(e.target.value)}
                      min="0"
                      step="0.01"
                    />
                    <button onClick={handleIncomeSave} className="btn-primary px-3">✓</button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <p className="text-2xl font-bold text-gray-900">{display(incomeNum)}</p>
                    <button
                      onClick={() => setEditingIncome(true)}
                      className="text-gray-400 hover:text-brand-600 text-sm"
                    >
                      ✎
                    </button>
                  </div>
                )}
              </div>

              <div className="card">
                <p className="text-sm text-gray-500 mb-1">Total Spent</p>
                <p className="text-2xl font-bold text-red-600">{display(totals.spent)}</p>
                <p className="text-xs text-gray-400 mt-1">
                  of {display(totals.allocated)} allocated
                </p>
              </div>

              <div className="card">
                <p className="text-sm text-gray-500 mb-1">Remaining</p>
                <p className={`text-2xl font-bold ${remainingBudget >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {display(Math.abs(remainingBudget))}
                  {remainingBudget < 0 && ' over'}
                </p>
              </div>

              <div className="card">
                <p className="text-sm text-gray-500 mb-1">Exchange Rate</p>
                <p className="text-lg font-bold text-gray-900">1 AED = {rate.toFixed(2)} INR</p>
                {rateFetchedAt && (
                  <p className="text-xs text-gray-400 mt-1">
                    Updated {new Date(rateFetchedAt).toLocaleString()}
                  </p>
                )}
              </div>
            </div>

            {/* Overall Progress */}
            <div className="card mb-6">
              <div className="flex justify-between items-center mb-3">
                <h2 className="font-semibold text-gray-900">Overall Budget Usage</h2>
                <span className="text-sm text-gray-500">
                  {incomeNum > 0 ? `${savingsRate.toFixed(0)}% remaining` : 'Set income to track'}
                </span>
              </div>
              <ProgressBar spent={totals.spent} allocated={incomeNum || totals.allocated} />
            </div>

            {/* Categories */}
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Categories</h2>
              <button
                onClick={() => { setEditingCategory(null); setShowCategoryModal(true); }}
                className="btn-primary text-sm"
              >
                + Add Category
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {entries.map((entry) => (
                <CategoryCard
                  key={entry.id}
                  entry={entry}
                  onUpdate={handleEntryUpdate}
                  onEdit={(e) => {
                    setEditingCategory({
                      id: e.category_id,
                      name: e.category_name,
                      icon: e.category_icon,
                    });
                    setShowCategoryModal(true);
                  }}
                  onDelete={handleDeleteCategory}
                />
              ))}
            </div>
          </>
        )}
      </main>

      {showCategoryModal && (
        <CategoryModal
          category={editingCategory}
          onClose={() => { setShowCategoryModal(false); setEditingCategory(null); }}
          onSave={handleCategorySave}
        />
      )}
    </div>
  );
}
