import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import useAuthStore from '../store/authStore';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [form, setForm] = useState({ email: 'admin@roadcost.com', password: 'Admin@123' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', form);
      login(data.user, data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--bg-primary)' }}>
      {/* Background grid */}
      <div className="fixed inset-0 opacity-5" style={{
        backgroundImage: 'linear-gradient(rgba(26,86,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(26,86,255,0.3) 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />

      <div className="w-full max-w-md relative animate-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
            style={{ background: 'var(--gradient-primary)' }}>
            <span style={{ fontFamily: 'Barlow Condensed', fontSize: '1.5rem', fontWeight: 800, color: 'white' }}>RC</span>
          </div>
          <h1 style={{ fontFamily: 'Barlow Condensed', fontSize: '2.5rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            RoadCost Pro
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Road Construction Cost Analysis System</p>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold mb-6" style={{ color: 'var(--text-secondary)' }}>Sign In to Dashboard</h2>

          {error && (
            <div className="mb-4 p-3 rounded-lg text-sm" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Email Address</label>
              <input
                type="email"
                className="form-input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                placeholder="engineer@company.com"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Password</label>
              <input
                type="password"
                className="form-input"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                placeholder="••••••••"
              />
            </div>
            <button type="submit" className="btn-primary w-full py-3 mt-2" disabled={loading}>
              {loading ? 'Authenticating...' : 'Sign In →'}
            </button>
          </form>

          <div className="mt-4 p-3 rounded-lg text-xs" style={{ background: 'rgba(26,86,255,0.08)', border: '1px solid rgba(26,86,255,0.2)', color: 'var(--text-secondary)' }}>
            <strong style={{ color: '#6b8fff' }}>Demo credentials:</strong><br />
            Email: admin@roadcost.com<br />
            Password: Admin@123
          </div>
        </div>

        <p className="text-center mt-4 text-xs" style={{ color: 'var(--text-muted)' }}>
          © 2024 RoadCost Pro — Civil Engineering Management System
        </p>
      </div>
    </div>
  );
}
