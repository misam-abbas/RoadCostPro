import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts';
import api, { formatCurrency, formatNumber } from '../utils/api';

const StarRating = ({ score, max = 5 }) => (
  <div className="flex items-center gap-1">
    <span style={{ color: '#f59e0b' }}>
      {[1, 2, 3, 4, 5].map(i => (
        <span key={i} style={{ opacity: i <= Math.round(score) ? 1 : 0.2 }}>★</span>
      ))}
    </span>
    <span className="text-xs ml-1" style={{ color: 'var(--text-muted)', fontFamily: 'JetBrains Mono' }}>{parseFloat(score).toFixed(1)}</span>
  </div>
);

const ContractorModal = ({ onClose, onSave }) => {
  const [form, setForm] = useState({
    name: '', company: '', license_number: '', specialization: 'Road & Highway',
    phone: '', email: '', years_experience: 0, quality_score: 3.0, is_certified: false
  });
  const f = v => setForm(p => ({ ...p, ...v }));
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="page-title text-xl">Register Contractor</h2>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }}>✕</button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Full Name / Firm *</label>
            <input className="form-input" value={form.name} onChange={e => f({ name: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Company</label>
            <input className="form-input" value={form.company} onChange={e => f({ company: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>PEC License No.</label>
            <input className="form-input" value={form.license_number} onChange={e => f({ license_number: e.target.value })} placeholder="PEC-CE-XXXXX" />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Specialization</label>
            <input className="form-input" value={form.specialization} onChange={e => f({ specialization: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Phone</label>
            <input className="form-input" value={form.phone} onChange={e => f({ phone: e.target.value })} placeholder="+92-XX-XXXXXXX" />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Email</label>
            <input type="email" className="form-input" value={form.email} onChange={e => f({ email: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Years Experience</label>
            <input type="number" className="form-input" value={form.years_experience} onChange={e => f({ years_experience: e.target.value })} min="0" />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Quality Score (1–5)</label>
            <input type="number" step="0.1" min="1" max="5" className="form-input" value={form.quality_score} onChange={e => f({ quality_score: e.target.value })} />
          </div>
          <div className="col-span-2 flex items-center gap-3">
            <input type="checkbox" id="certified" checked={form.is_certified} onChange={e => f({ is_certified: e.target.checked })} />
            <label htmlFor="certified" className="text-sm" style={{ color: 'var(--text-secondary)' }}>PEC Certified Contractor</label>
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button className="btn-primary flex-1" onClick={() => { onSave(form); onClose(); }}>Register Contractor</button>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

const getMedalColor = (rank) => {
  if (rank === 1) return '#f59e0b';
  if (rank === 2) return '#94a3b8';
  if (rank === 3) return '#b45309';
  return 'var(--text-muted)';
};

export default function ContractorsPage() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState(null);

  const { data: contractors = [], isLoading } = useQuery({
    queryKey: ['contractors'],
    queryFn: () => api.get('/contractors').then(r => r.data),
  });

  const { data: ranking = [] } = useQuery({
    queryKey: ['contractor-ranking'],
    queryFn: () => api.get('/contractors/ranking').then(r => r.data),
  });

  const createMut = useMutation({
    mutationFn: (d) => api.post('/contractors', d),
    onSuccess: () => { qc.invalidateQueries(['contractors']); qc.invalidateQueries(['contractor-ranking']); },
  });

  const radarData = selected ? [
    { subject: 'Quality', value: (selected.quality_score / 5) * 100 },
    { subject: 'Experience', value: Math.min(selected.years_experience / 60 * 100, 100) },
    { subject: 'Portfolio', value: Math.min(selected.past_projects_count / 100 * 100, 100) },
    { subject: 'Reliability', value: selected.quotes_won > 0 ? Math.min((selected.quotes_won / (selected.quotes_submitted || 1)) * 100, 100) : 50 },
    { subject: 'Certified', value: selected.is_certified ? 100 : 40 },
    { subject: 'Score', value: Math.min(parseFloat(selected.performance_score) || 50, 100) },
  ] : [];

  return (
    <div className="p-6 space-y-6 animate-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Contractor Management</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{contractors.length} registered contractors</p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>+ Register Contractor</button>
      </div>

      {/* Ranking leaderboard */}
      <div className="card">
        <h3 className="font-semibold mb-4">Performance Ranking</h3>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Contractor</th>
                <th>Specialization</th>
                <th>Experience</th>
                <th>Projects</th>
                <th>Quality Score</th>
                <th>Performance</th>
                <th>Certified</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} className="text-center py-8"><div className="spinner mx-auto" /></td></tr>
              ) : ranking.map((c, i) => (
                <tr key={c.id} style={{ background: i === 0 ? 'rgba(245,158,11,0.04)' : '' }}>
                  <td>
                    <span style={{ color: getMedalColor(i + 1), fontSize: i < 3 ? '1.2rem' : '0.875rem', fontFamily: 'Barlow Condensed', fontWeight: 700 }}>
                      {i < 3 ? ['🥇', '🥈', '🥉'][i] : `#${i + 1}`}
                    </span>
                  </td>
                  <td>
                    <div className="font-medium">{c.name}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{c.company}</div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{c.specialization || '—'}</td>
                  <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{c.years_experience} yrs</td>
                  <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{c.past_projects_count}</td>
                  <td><StarRating score={c.quality_score} /></td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="progress-bar flex-1 w-24">
                        <div className="progress-fill" style={{ width: `${Math.min(parseFloat(c.performance_score), 100)}%`, background: i === 0 ? '#f59e0b' : 'var(--gradient-primary)' }} />
                      </div>
                      <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: 'var(--text-secondary)' }}>{parseFloat(c.performance_score).toFixed(0)}</span>
                    </div>
                  </td>
                  <td>
                    {c.is_certified
                      ? <span className="badge status-active" style={{ fontSize: 10 }}>✓ PEC</span>
                      : <span className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', fontSize: 10, border: 'none' }}>—</span>
                    }
                  </td>
                  <td>
                    <button className="btn-secondary text-xs py-1 px-2" onClick={() => setSelected(selected?.id === c.id ? null : c)}>
                      {selected?.id === c.id ? 'Hide' : 'View'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail panel for selected contractor */}
      {selected && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card">
            <h3 className="font-semibold mb-4">{selected.name} — Performance Profile</h3>
            <ResponsiveContainer width="100%" height={240}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#8899cc', fontSize: 11 }} />
                <Radar name={selected.name} dataKey="value" stroke="#1a56ff" fill="#1a56ff" fillOpacity={0.25} strokeWidth={2} />
                <Tooltip formatter={(v) => `${v.toFixed(0)}%`} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="card space-y-3">
            <h3 className="font-semibold">Contractor Details</h3>
            {[
              ['Company', selected.company],
              ['License', selected.license_number],
              ['Specialization', selected.specialization],
              ['Phone', selected.phone],
              ['Experience', `${selected.years_experience} years`],
              ['Past Projects', formatNumber(selected.past_projects_count)],
              ['Avg Quote Value', formatCurrency(selected.avg_quote, true)],
              ['Quotes Won', `${selected.quotes_won || 0} / ${selected.quotes_submitted || 0}`],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between text-sm border-b pb-2" style={{ borderColor: 'var(--border)' }}>
                <span style={{ color: 'var(--text-muted)' }}>{k}</span>
                <span style={{ color: 'var(--text-primary)' }}>{v || '—'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {showModal && (
        <ContractorModal
          onClose={() => setShowModal(false)}
          onSave={(form) => createMut.mutate(form)}
        />
      )}
    </div>
  );
}
