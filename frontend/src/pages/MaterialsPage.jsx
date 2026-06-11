import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { formatCurrency, formatNumber, QUALITY_GRADES } from '../utils/api';

const MaterialModal = ({ material, types, suppliers, onClose, onSave }) => {
  const [form, setForm] = useState(material || {
    material_type_id: '', supplier_id: '', unit_price: '', quality_grade: 'standard',
    quality_score: 3, quantity_available: '', lead_time_days: 7, notes: ''
  });
  const f = v => setForm(p => ({ ...p, ...v }));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="page-title text-xl">{material ? 'Edit Material' : 'Add Material'}</h2>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }}>✕</button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Material Type *</label>
            <select className="form-input" value={form.material_type_id} onChange={e => f({ material_type_id: e.target.value })}>
              <option value="">Select type...</option>
              {types.map(t => <option key={t.id} value={t.id}>{t.name} ({t.unit})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Supplier *</label>
            <select className="form-input" value={form.supplier_id} onChange={e => f({ supplier_id: e.target.value })}>
              <option value="">Select supplier...</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} ({s.city})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Unit Price (PKR) *</label>
            <input type="number" className="form-input" value={form.unit_price} onChange={e => f({ unit_price: e.target.value })} placeholder="e.g. 12500" />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Quality Grade</label>
            <select className="form-input" value={form.quality_grade} onChange={e => f({ quality_grade: e.target.value })}>
              {QUALITY_GRADES.map(g => <option key={g} value={g}>{g.charAt(0).toUpperCase() + g.slice(1)}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Quality Score (1–5)</label>
            <input type="number" min="1" max="5" className="form-input" value={form.quality_score} onChange={e => f({ quality_score: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Quantity Available</label>
            <input type="number" className="form-input" value={form.quantity_available || ''} onChange={e => f({ quantity_available: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Lead Time (days)</label>
            <input type="number" className="form-input" value={form.lead_time_days || ''} onChange={e => f({ lead_time_days: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Notes</label>
            <input type="text" className="form-input" value={form.notes || ''} onChange={e => f({ notes: e.target.value })} placeholder="Optional notes" />
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button className="btn-primary flex-1" onClick={() => { onSave(form); onClose(); }}>Save Material</button>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

const StarRating = ({ score }) => (
  <span style={{ color: '#f59e0b', letterSpacing: '-2px' }}>
    {[1, 2, 3, 4, 5].map(i => <span key={i} style={{ opacity: i <= score ? 1 : 0.2 }}>★</span>)}
  </span>
);

const gradeColors = { economy: '#8899cc', standard: '#10b981', premium: '#f59e0b', certified: '#1a56ff' };

export default function MaterialsPage() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editMat, setEditMat] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');
  const [compareType, setCompareType] = useState(null);

  const { data: materials = [], isLoading } = useQuery({
    queryKey: ['materials', typeFilter],
    queryFn: () => api.get(`/materials${typeFilter ? `?type_id=${typeFilter}` : ''}`).then(r => r.data),
  });

  const { data: types = [] } = useQuery({
    queryKey: ['material-types'],
    queryFn: () => api.get('/material-types').then(r => r.data),
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => api.get('/suppliers').then(r => r.data),
  });

  const { data: comparison = [] } = useQuery({
    queryKey: ['material-compare', compareType],
    queryFn: () => compareType ? api.get(`/materials/compare/${compareType}`).then(r => r.data) : Promise.resolve([]),
    enabled: !!compareType,
  });

  const createMut = useMutation({
    mutationFn: (d) => api.post('/materials', d),
    onSuccess: () => qc.invalidateQueries(['materials']),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, ...d }) => api.put(`/materials/${id}`, d),
    onSuccess: () => qc.invalidateQueries(['materials']),
  });

  const deleteMut = useMutation({
    mutationFn: (id) => api.delete(`/materials/${id}`),
    onSuccess: () => qc.invalidateQueries(['materials']),
  });

  const handleSave = (form) => {
    if (editMat) updateMut.mutate({ id: editMat.id, ...form });
    else createMut.mutate(form);
    setEditMat(null);
  };

  return (
    <div className="p-6 space-y-6 animate-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Material Cost Management</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{materials.length} active materials across {suppliers.length} suppliers</p>
        </div>
        <button className="btn-primary" onClick={() => { setEditMat(null); setShowModal(true); }}>+ Add Material</button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap items-center">
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Filter by type:</span>
        <button onClick={() => setTypeFilter('')} className={`text-xs py-1 px-3 rounded-full ${!typeFilter ? 'btn-primary' : 'btn-secondary'}`}>All</button>
        {types.map(t => (
          <button key={t.id} onClick={() => setTypeFilter(t.id)} className={`text-xs py-1 px-3 rounded-full ${typeFilter === t.id ? 'btn-primary' : 'btn-secondary'}`}>
            {t.name}
          </button>
        ))}
      </div>

      {/* Price comparison */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Supplier Price Comparison</h3>
          <select className="form-input w-64" value={compareType || ''} onChange={e => setCompareType(e.target.value || null)}>
            <option value="">Select material to compare...</option>
            {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        {compareType && comparison.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Supplier</th>
                  <th>City</th>
                  <th>Unit Price</th>
                  <th>Grade</th>
                  <th>Quality</th>
                  <th>Supplier Rating</th>
                  <th>Available Qty</th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((m, i) => (
                  <tr key={m.id} style={{ background: i === 0 ? 'rgba(16,185,129,0.05)' : '' }}>
                    <td>
                      <span className="badge" style={{ background: i === 0 ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.05)', color: i === 0 ? '#10b981' : 'var(--text-secondary)', border: 'none' }}>
                        #{m.price_rank}
                      </span>
                    </td>
                    <td className="font-medium">{m.supplier_name} {i === 0 && <span className="text-xs ml-1" style={{ color: '#10b981' }}>✓ Cheapest</span>}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{m.city}</td>
                    <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: i === 0 ? '#10b981' : 'var(--text-primary)' }}>
                      PKR {formatNumber(m.unit_price)} / {m.unit}
                    </td>
                    <td>
                      <span className="badge" style={{ background: `${gradeColors[m.quality_grade]}22`, color: gradeColors[m.quality_grade], border: 'none', fontSize: 10 }}>
                        {m.quality_grade}
                      </span>
                    </td>
                    <td><StarRating score={m.quality_score} /></td>
                    <td style={{ color: 'var(--text-secondary)' }}>⭐ {m.supplier_rating}</td>
                    <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{formatNumber(m.quantity_available)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : compareType ? (
          <div className="text-center py-6" style={{ color: 'var(--text-muted)' }}>No data for selected material</div>
        ) : (
          <div className="text-center py-6" style={{ color: 'var(--text-muted)' }}>Select a material type to compare supplier prices</div>
        )}
      </div>

      {/* Materials table */}
      {isLoading ? (
        <div className="flex justify-center py-12"><div className="spinner" /></div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="p-4 border-b" style={{ borderColor: 'var(--border)' }}>
            <h3 className="font-semibold">All Materials</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Category</th>
                  <th>Supplier</th>
                  <th>Unit Price</th>
                  <th>Grade</th>
                  <th>Quality</th>
                  <th>Qty Available</th>
                  <th>Lead Time</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {materials.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-10" style={{ color: 'var(--text-muted)' }}>No materials. Add your first material entry.</td></tr>
                ) : materials.map(m => (
                  <tr key={m.id}>
                    <td>
                      <div className="font-medium">{m.type_name}</div>
                      {m.notes && <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.notes}</div>}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{m.category}</td>
                    <td>
                      <div>{m.supplier_name}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.city}</div>
                    </td>
                    <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: '#10b981' }}>
                      {formatCurrency(m.unit_price)} / {m.unit}
                    </td>
                    <td>
                      <span className="badge" style={{ background: `${gradeColors[m.quality_grade]}22`, color: gradeColors[m.quality_grade], border: 'none', fontSize: 10 }}>
                        {m.quality_grade}
                      </span>
                    </td>
                    <td><StarRating score={m.quality_score} /></td>
                    <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{formatNumber(m.quantity_available) || '—'}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{m.lead_time_days ? `${m.lead_time_days}d` : '—'}</td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn-secondary text-xs py-1 px-2" onClick={() => { setEditMat(m); setShowModal(true); }}>Edit</button>
                        <button className="btn-danger text-xs py-1 px-2" onClick={() => { if (confirm('Remove material?')) deleteMut.mutate(m.id); }}>Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <MaterialModal
          material={editMat}
          types={types}
          suppliers={suppliers}
          onClose={() => { setShowModal(false); setEditMat(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
