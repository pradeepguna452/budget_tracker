import { useCurrency } from '../context/CurrencyContext';

export default function CurrencyToggle() {
  const { currency, toggleCurrency, rate } = useCurrency();

  return (
    <button
      onClick={toggleCurrency}
      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
      title={`1 AED = ${rate.toFixed(2)} INR`}
    >
      <span className={currency === 'AED' ? 'text-brand-600 font-semibold' : 'text-gray-400'}>
        AED
      </span>
      <span className="text-gray-300">|</span>
      <span className={currency === 'INR' ? 'text-brand-600 font-semibold' : 'text-gray-400'}>
        INR
      </span>
    </button>
  );
}
