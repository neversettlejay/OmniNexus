import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register, loading, error } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await register(form.name, form.email, form.password);
      navigate('/');
    } catch { /* error shown via context */ }
  };

  return (
    <div className="auth-page flex-center">
      <div className="auth-card card fade-in">
        <div className="auth-header">
          <div className="auth-logo">◈</div>
          <h1>Create account</h1>
          <p className="text-secondary">Join OmniNexus and start shopping</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="name">Full Name</label>
            <input
              id="name" name="name" className="form-input" type="text"
              value={form.name} onChange={handleChange}
              placeholder="Jane Doe" required autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="email">Email</label>
            <input
              id="email" name="email" className="form-input" type="email"
              value={form.email} onChange={handleChange}
              placeholder="you@example.com" required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              id="password" name="password" className="form-input" type="password"
              value={form.password} onChange={handleChange}
              placeholder="Min. 8 characters" required minLength={8}
            />
          </div>
          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer text-secondary">
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--color-primary-light)' }}>Sign in</Link>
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
