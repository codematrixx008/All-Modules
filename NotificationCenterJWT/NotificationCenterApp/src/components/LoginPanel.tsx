import React, { useEffect, useState } from 'react';
import { getDemoLoginUsers, login } from '../api/notificationApi';
import { DemoLoginUser, LoginResponse } from '../types/notificationTypes';

export function LoginPanel({ onLoggedIn }: { onLoggedIn: (response: LoginResponse) => void }) {
  const [users, setUsers] = useState<DemoLoginUser[]>([]);
  const [userName, setUserName] = useState('');
  const [password, setPassword] = useState('Admin@123');
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadUsers() {
      setIsLoadingUsers(true);
      try {
        const response = await getDemoLoginUsers();
        if (!mounted) return;
        setUsers(response);
        if (response.length > 0) {
          setUserName((currentUserName) => currentUserName || response[0].userName);
        }
      } catch (error) {
        if (!mounted) return;
        setErrorMessage(error instanceof Error ? error.message : 'Failed to load demo users.');
      } finally {
        if (mounted) {
          setIsLoadingUsers(false);
        }
      }
    }

    loadUsers().catch(console.error);
    return () => {
      mounted = false;
    };
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const response = await login({
        userName: userName.trim(),
        password
      });

      if (!response.isSuccessful || !response.data) {
        throw new Error('Login failed.');
      }

      onLoggedIn(response.data);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Login failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="hero-badge">JWT Login</div>
        <h1 className="brand-title">Notification Center</h1>
        <p className="login-subtitle">
          Sign in with a demo user to test per-user JWT sessions and real-time SignalR notifications across browsers.
        </p>

        <form onSubmit={submit} className="login-form">
          <div className="field-block">
            <label className="field-label">Demo user</label>
            <select
              className="text-input"
              value={userName}
              onChange={(event) => setUserName(event.target.value)}
              disabled={isLoadingUsers || users.length === 0}
            >
              {users.length === 0 ? (
                <option value="">No active demo users found</option>
              ) : (
                users.map((user) => (
                  <option key={user.userId} value={user.userName}>
                    {user.displayName} (@{user.userName})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="field-block">
            <label className="field-label">Password</label>
            <input
              className="text-input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter password"
            />
            <div className="helper-text">Default demo password: <strong>Admin@123</strong></div>
          </div>

          {errorMessage && <div className="error-banner">{errorMessage}</div>}

          <div className="button-row">
            <button className="primary-button full-width-button" type="submit" disabled={isSubmitting || !userName}>
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </div>
        </form>

        <div className="login-helper-grid">
          <div className="preview-detail-card">
            <div className="summary-label">How to test</div>
            <div className="preview-detail-value">
              Login in Chrome as one user and in Edge or Incognito as another user. Publish from the admin session and watch the other session refresh instantly.
            </div>
          </div>
          <div className="preview-detail-card">
            <div className="summary-label">Loaded accounts</div>
            <div className="selected-chip-wrap top-gap-sm">
              {users.map((user) => (
                <span key={user.userId} className="mini-tag filled">
                  @{user.userName}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
