import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import api, { formatCurrency, formatNumber, formatDate, getStatusClass } from '../utils/api';

const riskColor = { low: '#10b981', medium: '#f59e0b', high: '#ef4444' };

export default function ProjectDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview');

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.get(`/projects/${id}`).then(r => r.data),
  });

  const { data: quotes = [] } = useQuery({
    queryKey: ['quotes', id],
    queryFn: () => api.get(`/projects/${id}/quotes`).then(r => r.data),
  });

  const { data: contractors = [] } = useQuery({
    queryKey: ['contractors'],
    queryFn: () => api.get('/contractors').then(r => r.data),
  });

  const [quoteForm, setQuoteForm] = useState({ contractor_id: '', total_quote: '', completion_days: '', warranty_years: 2 });

  const addQuoteMut = useMutation({
    mutationFn: (d) => api.post(`/projects/${id}/quotes`, d),
    onSuccess: () => { qc.invalidateQueries(['quotes', id]); setQuoteForm({ contractor_id: '', total_quote: '', completion_days: '', warranty_years: 2 }); },
  });

  if (isLoading) return <div className="flex items-center justify-center h-full"><div className="spinner" /></div>;
  if (!project) return <div className="p-6" style={{ color: 'var(--text-muted)' }}>Project not found</div>;

  const costPieData = [
    { name: 'Materials', value: parseFloat(project.material_cost) || 0, color: '#1a56ff' },
    { name: 'Labor', value: parseFloat(project.labor_cost) || 0, color: '#00d4ff' },
    { name: 'Equipment', value: parseFloat(project.equipment_cost) || 0, color: '#10b981' },
    { name: 'Contingency', value: parseFloat(project.contingency_cost) || 0, color: '#f59e0b' },
  ].filter(d => d.value > 0);

  const tabs = ['overview', 'quotes', 'risks'];

  return (
    <div className="p-6 space-y-6 animate-in">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-muted)' }}>
        <Link to="/projects" style={{ color: '#6b8fff' }}>Projects</Link>
        <span>›</span>
        <span style={{ color: 'var(--text-primary)' }}>{project.name}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="page-title">{project.name}</h1>
            <span className={`badge ${getStatusClass(project.status)}`}>{project.status?.replace('_',' ')}</span>
          </div>
          {project.description && <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{project.description}</p>}
          <div className="flex gap-4 mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            {project.location && <span>📍 {project.location}</span>}
            {project.start_date && <span>📅 {formatDate(project.start_date)} → {formatDate(project.end_date)}</span>}
            {project.road_type && <span>🛣️ {project.road_type} · {project.number_of_lanes} lanes · {project.traffic_category} traffic</span>}
          </div>
        </div>
        <Link to="/projects" className="btn-secondary text-sm">← Back</Link>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Total Cost</div>
          <div className="number-display" style={{ color: '#6b8fff', fontSize: '1.5rem' }}>{formatCurrency(project.total_cost, true)}</div>
        </div>
        <div className="stat-card">
          <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Road Length</div>
          <div className="number-display" style={{ color: '#10b981', fontSize: '1.5rem' }}>{project.road_length_km || '—'} km</div>
          {project.road_length_km && <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{(project.road_length_km * 0.621).toFixed(2)} miles</div>}
        </div>
        <div className="stat-card">
          <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Road Width</div>
          <div className="number-display" style={{ color: '#f59e0b', fontSize: '1.5rem' }}>{project.road_width_m || '—'} m</div>
        </div>
        <div className="stat-card">
          <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Contractor Quotes</div>
          <div className="number-display" style={{ color: '#00d4ff', fontSize: '1.5rem' }}>{quotes.length}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)', width: 'fit-content' }}>
        {tabs.map(t => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className="text-xs px-4 py-2 rounded-md capitalize transition-all"
            style={{
              background: activeTab === t ? 'var(--gradient-primary)' : 'transparent',
              color: activeTab === t ? 'white' : 'var(--text-secondary)',
              fontWeight: activeTab === t ? 600 : 400,
            }}
          >
            {t === 'risks' ? 'Risk Assessment' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card">
            <h3 className="font-semibold mb-4">Cost Breakdown</h3>
            {costPieData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={costPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={3} dataKey="value">
                      {costPieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v, true)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-2">
                  {costPieData.map(item => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ background: item.color }} />
                        <span style={{ color: 'var(--text-secondary)' }}>{item.name}</span>
                      </div>
                      <span style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{formatCurrency(item.value, true)}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : <div className="text-center py-8" style={{ color: 'var(--text-muted)' }}>No cost data available</div>}
          </div>

          <div className="card">
            <h3 className="font-semibold mb-4">Project Specifications</h3>
            <div className="space-y-3">
              {[
                ['Road Type', project.road_type],
                ['Traffic Category', project.traffic_category],
                ['Number of Lanes', project.number_of_lanes],
                ['Road Length', project.road_length_km ? `${project.road_length_km} km` : '—'],
                ['Road Width', project.road_width_m ? `${project.road_width_m} m` : '—'],
                ['Location', project.location],
                ['Start Date', formatDate(project.start_date)],
                ['End Date', formatDate(project.end_date)],
                ['Created By', project.created_by_name],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-sm pb-2 border-b" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                  <span className="capitalize" style={{ color: 'var(--text-muted)' }}>{k}</span>
                  <span className="capitalize" style={{ color: 'var(--text-primary)' }}>{v || '—'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Quotes Tab */}
      {activeTab === 'quotes' && (
        <div className="space-y-4">
          {/* Add quote form */}
          <div className="card">
            <h3 className="font-semibold mb-4">Add Contractor Quote</h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Contractor</label>
                <select className="form-input" value={quoteForm.contractor_id} onChange={e => setQuoteForm({...quoteForm, contractor_id: e.target.value})}>
                  <option value="">Select...</option>
                  {contractors.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Total Quote (PKR)</label>
                <input type="number" className="form-input" value={quoteForm.total_quote} onChange={e => setQuoteForm({...quoteForm, total_quote: e.target.value})} placeholder="e.g. 250000000" />
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Duration (days)</label>
                <input type="number" className="form-input" value={quoteForm.completion_days} onChange={e => setQuoteForm({...quoteForm, completion_days: e.target.value})} placeholder="e.g. 365" />
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Warranty (years)</label>
                <input type="number" className="form-input" value={quoteForm.warranty_years} onChange={e => setQuoteForm({...quoteForm, warranty_years: e.target.value})} min="1" max="10" />
              </div>
            </div>
            <button
              className="btn-primary mt-3"
              onClick={() => addQuoteMut.mutate({ ...quoteForm, total_quote: parseFloat(quoteForm.total_quote), completion_days: parseInt(quoteForm.completion_days) })}
              disabled={!quoteForm.contractor_id || !quoteForm.total_quote || addQuoteMut.isPending}
            >
              {addQuoteMut.isPending ? 'Adding...' : '+ Add Quote'}
            </button>
          </div>

          {/* Quotes comparison */}
          <div className="card overflow-hidden p-0">
            <div className="p-4 border-b" style={{ borderColor: 'var(--border)' }}>
              <h3 className="font-semibold">Quote Comparison ({quotes.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Contractor</th>
                    <th>Total Quote</th>
                    <th>Labor Cost</th>
                    <th>Equipment Cost</th>
                    <th>Duration</th>
                    <th>Warranty</th>
                    <th>Quality</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {quotes.length === 0 ? (
                    <tr><td colSpan={9} className="text-center py-8" style={{ color: 'var(--text-muted)' }}>No quotes yet. Add contractor quotes above.</td></tr>
                  ) : quotes.map((q, i) => (
                    <tr key={q.id} style={{ background: i === 0 ? 'rgba(16,185,129,0.04)' : '' }}>
                      <td>
                        <span style={{ color: i === 0 ? '#10b981' : 'var(--text-muted)', fontWeight: 700, fontFamily: 'Barlow Condensed' }}>
                          #{q.price_rank || i + 1}
                        </span>
                        {i === 0 && <span className="ml-1 text-xs" style={{ color: '#10b981' }}>Lowest</span>}
                      </td>
                      <td>
                        <div className="font-medium">{q.contractor_name}</div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{q.company}</div>
                      </td>
                      <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: i === 0 ? '#10b981' : 'var(--text-primary)' }}>
                        {formatCurrency(q.total_quote, true)}
                      </td>
                      <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{formatCurrency(q.labor_cost, true)}</td>
                      <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{formatCurrency(q.equipment_cost, true)}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{q.completion_days ? `${q.completion_days}d` : '—'}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{q.warranty_years ? `${q.warranty_years}yr` : '—'}</td>
                      <td style={{ color: '#f59e0b' }}>★ {parseFloat(q.quality_score).toFixed(1)}</td>
                      <td>
                        <span className={`badge ${q.status === 'accepted' ? 'status-active' : q.status === 'rejected' ? 'status-on_hold' : 'status-planning'}`} style={{ fontSize: 10 }}>
                          {q.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Risks Tab */}
      {activeTab === 'risks' && (
        <div className="space-y-4">
          <div className="card">
            <h3 className="font-semibold mb-4">Risk Assessment</h3>
            {(project.risks || []).length === 0 ? (
              <div className="text-center py-8" style={{ color: 'var(--text-muted)' }}>No risk assessments added</div>
            ) : (
              <div className="space-y-3">
                {project.risks.map(r => (
                  <div key={r.id} className="p-4 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                    <div className="flex items-start justify-between mb-2">
                      <div className="font-medium">{r.risk_type}</div>
                      <div className="flex gap-2">
                        <span className="badge text-xs" style={{ background: `${riskColor[r.probability]}22`, color: riskColor[r.probability], border: 'none' }}>
                          P: {r.probability}
                        </span>
                        <span className="badge text-xs" style={{ background: `${riskColor[r.impact]}22`, color: riskColor[r.impact], border: 'none' }}>
                          I: {r.impact}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs mb-2" style={{ color: 'var(--text-secondary)' }}>{r.description}</p>
                    {r.mitigation && (
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        <strong style={{ color: '#10b981' }}>Mitigation:</strong> {r.mitigation}
                      </p>
                    )}
                    {r.contingency_cost > 0 && (
                      <div className="text-xs mt-2" style={{ color: '#f59e0b' }}>
                        Contingency: {formatCurrency(r.contingency_cost, true)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
