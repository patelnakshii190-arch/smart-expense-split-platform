import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(
    localStorage.getItem('splitscount_token') || localStorage.getItem('splitsmart_token') || null
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkAuth() {
      if (token) {
        try {
          const res = await authAPI.getMe();
          setUser(res.data.user);
        } catch (err) {
          console.error('Session expired or invalid token:', err);
          logout();
        }
      }
      setLoading(false);
    }
    checkAuth();
  }, [token]);

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('splitscount_token', newToken);
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const register = async (name, email, password, currency = 'INR') => {
    const res = await authAPI.register({ name, email, password, currency });
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('splitscount_token', newToken);
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const updateProfile = async (data) => {
    const res = await authAPI.updateProfile(data);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('splitscount_token');
    localStorage.removeItem('splitsmart_token');
    setToken(null);
    setUser(null);
  };

  const formatCurrency = (amount, currencyCode = user?.currency || 'INR') => {
    const symbols = {
      INR: '₹',
      USD: '$',
      EUR: '€',
      GBP: '£',
      JPY: '¥',
      CAD: 'CA$',
      AUD: 'A$',
      AED: 'AED ',
      SGD: 'S$'
    };
    const symbol = symbols[currencyCode] || '₹';
    const absVal = Math.abs(amount || 0);

    let formattedVal;
    try {
      formattedVal = absVal.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    } catch (e) {
      formattedVal = absVal.toFixed(2);
    }

    return `${symbol}${formattedVal}`;
  };

  const getCurrencySymbol = (currencyCode = user?.currency || 'INR') => {
    const symbols = {
      INR: '₹',
      USD: '$',
      EUR: '€',
      GBP: '£',
      JPY: '¥',
      CAD: 'CA$',
      AUD: 'A$',
      AED: 'AED ',
      SGD: 'S$'
    };
    return symbols[currencyCode] || '₹';
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, updateProfile, logout, formatCurrency, getCurrencySymbol }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
