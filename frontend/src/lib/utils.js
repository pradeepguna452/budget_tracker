export function formatCurrency(amount, currency = 'AED') {
  const value = parseFloat(amount) || 0;
  if (currency === 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value);
  }
  return new Intl.NumberFormat('en-AE', {
    style: 'currency',
    currency: 'AED',
    minimumFractionDigits: 2,
  }).format(value);
}

export function convertAmount(amountAed, rate, currency) {
  const value = parseFloat(amountAed) || 0;
  if (currency === 'INR') return value * rate;
  return value;
}

export function getProgressColor(spent, allocated) {
  if (allocated <= 0) return 'bg-gray-300';
  const ratio = spent / allocated;
  if (ratio <= 0.7) return 'bg-green-500';
  if (ratio <= 0.9) return 'bg-amber-500';
  return 'bg-red-500';
}

export function getProgressPercent(spent, allocated) {
  if (allocated <= 0) return spent > 0 ? 100 : 0;
  return Math.min((spent / allocated) * 100, 100);
}

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const CATEGORY_ICONS = [
  '🏠', '🍔', '🚗', '💡', '🏥', '🎬', '💰', '💅', '📦',
  '🛒', '✈️', '📚', '🎮', '👕', '🐾', '💼', '🎁', '☕',
];
