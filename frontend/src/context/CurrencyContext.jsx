import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api';
import { convertAmount } from '../lib/utils';

const CurrencyContext = createContext(null);

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState('AED');
  const [rate, setRate] = useState(22.5);
  const [rateFetchedAt, setRateFetchedAt] = useState(null);

  const fetchRate = useCallback(async () => {
    try {
      const data = await api.rates.getAedInr();
      setRate(data.rate);
      setRateFetchedAt(data.fetchedAt);
    } catch (err) {
      console.error('Failed to fetch exchange rate:', err);
    }
  }, []);

  useEffect(() => {
    fetchRate();
    const interval = setInterval(fetchRate, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchRate]);

  const toggleCurrency = () => {
    setCurrency((c) => (c === 'AED' ? 'INR' : 'AED'));
  };

  const display = (amountAed) => {
    const converted = convertAmount(amountAed, rate, currency);
    if (currency === 'INR') {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(converted);
    }
    return new Intl.NumberFormat('en-AE', {
      style: 'currency',
      currency: 'AED',
      minimumFractionDigits: 2,
    }).format(converted);
  };

  return (
    <CurrencyContext.Provider
      value={{ currency, rate, rateFetchedAt, toggleCurrency, display, fetchRate }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}
