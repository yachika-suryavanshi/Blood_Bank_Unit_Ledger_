import { useState } from 'react';
import { apiFetch, saveAuthSession } from './api';
import './Login.css';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@bloodledger.com', password: 'password123' },
  { role: 'Staff', email: 'staff@bloodledger.com', password: 'password123' },
  { role: 'Doctor', email: 'doctor@bloodledger.com', password: 'password123' },
  { role: 'Donor', email: 'donor@bloodledger.com', password: 'password123' },
  { role: 'Recipient', email: 'recipient@bloodledger.com', password: 'password123' },
];

function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Staff');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = mode === 'register' ? '/auth/register' : '/auth/login';
      const body =
        mode === 'register'
          ? { name, email, password, role }
          : { email, password, role };

      const data = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      saveAuthSession(data.token, data.user);
      onLogin(data.user);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (account) => {
    setMode('login');
    setEmail(account.email);
    setPassword(account.password);
    setRole(account.role);
    setError('');
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">🩸</div>
        <h2>BloodLedger</h2>
        <p>Blood Bank Unit Ledger</p>

        {error && (
          <div className="alert alert-danger py-2 mt-2 mb-2 text-start" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label htmlFor="login-name">Full Name</label>
              <input
                id="login-name"
                type="text"
                className="form-control"
                placeholder="Enter your full name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </>
          )}

          <label htmlFor="login-email">Email Address</label>
          <input
            id="login-email"
            type="email"
            className="form-control"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            className="form-control"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <label htmlFor="login-role">Select Role</label>
          <select
            id="login-role"
            className="form-select"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            {mode === 'login' && (
              <>
                <option value="Admin">Admin</option>
                <option value="Staff">Staff</option>
                <option value="Doctor">Doctor</option>
              </>
            )}
            <option value="Donor">Donor</option>
            <option value="Recipient">Recipient</option>
          </select>

          <button type="submit" className="btn btn-danger w-100 mt-4" disabled={loading}>
            {loading
              ? 'Verifying...'
              : mode === 'register'
              ? 'Create Account'
              : 'Login'}
          </button>
        </form>

        <div className="mt-3">
          <button
            type="button"
            className="btn btn-link btn-sm text-decoration-none"
            onClick={() => {
              const nextMode = mode === 'login' ? 'register' : 'login';
              setMode(nextMode);
              setRole(nextMode === 'register' ? 'Donor' : 'Staff');
              setError('');
            }}
          >
            {mode === 'login'
              ? 'New Donor or Recipient? Register here'
              : 'Already have an account? Sign in'}
          </button>
        </div>

        <small>Server-Verified Role Authentication</small>

        <div className="login-demo-note">
          <div className="mb-1"><strong>Quick Demo Accounts</strong> (password: <code>password123</code>):</div>
          <div className="d-flex flex-wrap justify-content-center gap-1 mt-1">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                className="btn btn-outline-secondary btn-sm py-0 px-2"
                onClick={() => fillDemo(acc)}
              >
                {acc.role}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
