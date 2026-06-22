import { useState } from 'react';
import { api } from '../lib/api';
import { useCurrency } from '../context/CurrencyContext';
import ProgressBar from './ProgressBar';

export default function CategoryCard({ entry, onUpdate, onEdit, onDelete }) {
  const { display } = useCurrency();
  const [editing, setEditing] = useState(false);
  const [allocated, setAllocated] = useState(entry.allocated);
  const [spent, setSpent] = useState(entry.spent);
  const [saving, setSaving] = useState(false);

  const isCustom = entry.category_user_id !== null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const { entry: updated } = await api.entries.update(entry.id, {
        allocated: parseFloat(allocated) || 0,
        spent: parseFloat(spent) || 0,
      });
      onUpdate(updated);
      setEditing(false);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const spentNum = parseFloat(entry.spent) || 0;
  const allocatedNum = parseFloat(entry.allocated) || 0;
  const remaining = allocatedNum - spentNum;

  return (
    <div className="card hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{entry.category_icon}</span>
          <div>
            <h3 className="font-semibold text-gray-900">{entry.category_name}</h3>
            <p className="text-xs text-gray-500">
              {display(spentNum)} spent of {display(allocatedNum)}
            </p>
          </div>
        </div>
        <div className="flex gap-1">
          {isCustom && (
            <>
              <button
                onClick={() => onEdit(entry)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded"
                title="Edit category"
              >
                ✏️
              </button>
              <button
                onClick={() => onDelete(entry.category_id)}
                className="p-1.5 text-gray-400 hover:text-red-600 rounded"
                title="Delete category"
              >
                🗑️
              </button>
            </>
          )}
          <button
            onClick={() => setEditing(!editing)}
            className="p-1.5 text-gray-400 hover:text-brand-600 rounded text-sm"
          >
            {editing ? '✕' : '✎'}
          </button>
        </div>
      </div>

      <ProgressBar spent={spentNum} allocated={allocatedNum} />

      <div className="mt-2 flex justify-between text-xs">
        <span className={remaining >= 0 ? 'text-green-600' : 'text-red-600'}>
          {remaining >= 0 ? `${display(remaining)} left` : `${display(Math.abs(remaining))} over`}
        </span>
      </div>

      {editing && (
        <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Allocated (AED)</label>
              <input
                type="number"
                className="input"
                value={allocated}
                onChange={(e) => setAllocated(e.target.value)}
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Spent (AED)</label>
              <input
                type="number"
                className="input"
                value={spent}
                onChange={(e) => setSpent(e.target.value)}
                min="0"
                step="0.01"
              />
            </div>
          </div>
          <button onClick={handleSave} className="btn-primary w-full" disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      )}
    </div>
  );
}
