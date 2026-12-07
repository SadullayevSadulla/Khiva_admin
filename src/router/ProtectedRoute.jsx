import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import api from '../api';
import { getApiError } from '../utils/apiError';
import { hasAdminRole } from '../utils/auth';

export function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token');

  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(Boolean(token));
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let active = true;

    if (!token) {
      setAuthorized(false);
      setChecking(false);
      return () => { active = false; };
    }

    setChecking(true);
    setAuthError('');
    api.get('/api/profile', { params: { _authCheck: Date.now() } })
      .then(({ data }) => {
        if (!active) return;
        const isAdmin = hasAdminRole(data);
        setAuthorized(isAdmin);
        if (!isAdmin) {
          setAuthError('Bu hisob uchun admin ruxsati yo‘q (faqat admin).');
          localStorage.removeItem('token');
        }
      })
      .catch((error) => {
        if (!active) return;
        setAuthorized(false);
        setAuthError(getApiError(error, 'Admin ruxsati yo‘q.'));
        localStorage.removeItem('token');
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => { active = false; };
  }, [token]);

  if (!token && !authError) {
    return <Navigate to="/login" replace />;
  }

  if (checking) {
    return null;
  }

  if (!authorized) {
    return <Navigate to="/login" replace state={{ authError }} />;
  }

  return children;
}