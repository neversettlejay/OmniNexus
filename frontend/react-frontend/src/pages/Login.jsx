import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login, loading, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(email, password);
      navigate('/');
    } catch { /* error shown via context */ }
  };

  return (
    <div className="auth-page flex-center">
      <div className="auth-card card fade-in">
        <div className="auth-header">
          <div className="auth-logo">◈</div>
          <h1>Welcome back</h1>
          <p className="text-secondary">Sign in to your OmniNexus account</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">Email</label>
            <input
              id="email"
              className="form-input"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              id="password"
              className="form-input"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="auth-footer text-secondary">
          Don't have an account?{' '}
          <Link to="/register" style={{ color: 'var(--color-primary-light)' }}>Create one</Link>
        </p>
      </div>

      <style>{`
        .auth-page { min-height: calc(100vh - 68px); background: var(--gradient-hero); }
        .auth-card { width: 100%; max-width: 420px; padding: var(--space-10); }
        .auth-header { text-align: center; margin-bottom: var(--space-8); }
        .auth-logo { font-size: 2.5rem; color: var(--color-primary); margin-bottom: var(--space-4); }
        .auth-header h1 { margin-bottom: var(--space-2); }
        .auth-footer { text-align: center; margin-top: var(--space-6); font-size: 0.9rem; }
      `}</style>
    </div>
  );
}
