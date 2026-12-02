import React, { useState } from 'react';
import { loginAdmin } from '../services/adminService';
import { UserRecord } from '../types';

interface LoginPageProps {
  onSuccess: (admin: UserRecord) => void;
}

export function LoginPage({ onSuccess }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const admin = await loginAdmin(email, password);
      onSuccess(admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-shell">
      <form className="login-card" onSubmit={(e) => void handleSubmit(e)}>
        <div>
          <div className="brand-eyebrow" style={{ color: '#0b6e99' }}>
            CALIFNCO E-COMMERCE
          </div>
          <h1 style={{ margin: '6px 0 4px', fontSize: 24 }}>Admin Console</h1>
          <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
            Authorized administrators only. Role verified directly from Firestore.
          </p>
        </div>

        {error ? <div className="alert alert-error">{error}</div> : null}

        <div className="field">
          <label>Admin Email</label>
          <input
            className="input"
            type="email"
            required
            placeholder="admin@califnco.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Password</label>
          <input
            className="input"
            type="password"
            required
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Verifying...' : 'Sign In as Administrator'}
        </button>
      </form>
    </div>
  );
}
