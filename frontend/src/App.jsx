import React, { useEffect, useState, useCallback } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from './lib/api';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';

export default function App() {
  const [token, setToken] = useState(() => getStoredToken());
  const [view, setView] = useState(() => (getStoredToken() ? 'dashboard' : 'landing'));
  const [authTab, setAuthTab] = useState('register');
  const [circleStatus, setCircleStatus] = useState({ joinedCount: 0, totalNeeded: 7, isDrawn: false });

  const fetchStatus = useCallback(async () => {
    try {
      const status = await apiRequest('/api/circle/status');
      setCircleStatus(status);
    } catch {
      // ignore transient network errors on initial load
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleAuthSuccess = (newToken) => {
    setStoredToken(newToken);
    setToken(newToken);
    setView('dashboard');
    fetchStatus();
  };

  const handleSessionInvalid = useCallback(() => {
    try {
      localStorage.removeItem('vizagates_ss_token');
    } catch {
      // ignore
    }
    setToken(null);
    setAuthTab('login');
    setView('auth');
  }, []);

  if (token && view === 'dashboard') {
    return <DashboardPage onSessionInvalid={handleSessionInvalid} />;
  }

  if (view === 'auth') {
    return (
      <AuthPage
        initialTab={authTab}
        joinedCount={circleStatus.joinedCount}
        totalNeeded={circleStatus.totalNeeded}
        onSuccess={handleAuthSuccess}
        onBack={() => {
          fetchStatus();
          setView('landing');
        }}
      />
    );
  }

  return (
    <LandingPage
      joinedCount={circleStatus.joinedCount}
      totalNeeded={circleStatus.totalNeeded}
      onJoinClick={() => {
        setAuthTab('register');
        setView('auth');
      }}
      onSignInClick={() => {
        setAuthTab('login');
        setView('auth');
      }}
    />
  );
}
