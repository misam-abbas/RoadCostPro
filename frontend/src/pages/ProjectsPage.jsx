import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api, { formatCurrency, formatDate, getStatusClass } from '../utils/api';

const ProjectModal = ({ project, onClose, onSave }) => {
  const [form, setForm] = useState(project || {
    name: '', description: '', location: '', road_length_km: '', road_width_m: '',
    number_of_lanes: 2, road_type: 'asphalt', traffic_category: 'medium',
    start_date: '', end_date: '', status: 'planning'
  });

  const handleSave = async () => {
    await onSave(form);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="page-title text-xl">{project ? 'Edit Project' : 'New Project'}</h2>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }}>✕</button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Project Name *</label>
            <input className="form-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="e.g. N-55 Lahore Bypass Phase II" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Description</label>
            <textarea className="form-input" rows={2} value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Location</label>
            <input className="form-input" value={form.location || ''} onChange={e => setForm({...form, location: e.target.value})} placeholder="Province / City" />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Status</label>
            <select className="form-input" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
              {['planning','active','completed','on_hold'].map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Road Length (km)</label>
            <input type="number" className="form-input" value={form.road_length_km || ''} onChange={e => setForm({...form, road_length_km: e.target.value})} placeholder="e.g. 15.5" />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Road Width (m)</label>
            <input type="number" className="form-input" value={form.road_width_m || ''} onChange={e => setForm({...form, road_width_m: e.target.value})} placeholder="e.g. 10.0" />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Number of Lanes</label>
            <select className="form-input" value={form.number_of_lanes} onChange={e => setForm({...form, number_of_lanes: e.target.value})}>
              {[1,2,3,4,6,8].map(n => <option key={n} value={n}>{n} lane{n>1?'s':''}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Road Type</label>
            <select className="form-input" value={form.road_type} onChange={e => setForm({...form, road_type: e.target.value})}>
              {['asphalt','concrete','gravel'].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Traffic Category</label>
            <select className="form-input" value={form.traffic_category} onChange={e => setForm({...form, traffic_category: e.target.value})}>
              {['light','medium','heavy'].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Start Date</label>
            <input type="date" className="form-input" value={form.start_date?.split('T')[0] || ''} onChange={e => setForm({...form, start_date: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>End Date</label>
            <input type="date" className="form-input" value={form.end_date?.split('T')[0] || ''} onChange={e => setForm({...form, end_date: e.target.value})} />
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button className="btn-primary flex-1" onClick={handleSave}>Save Project</button>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default function ProjectsPage() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['projects', statusFilter],
    queryFn: () => api.get(`/projects${statusFilter ? `?status=${statusFilter}` : ''}`).then(r => r.data),
  });

  const createMut = useMutation({
    mutationFn: (d) => api.post('/projects', d),
    onSuccess: () => qc.invalidateQueries(['projects']),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, ...d }) => api.put(`/projects/${id}`, d),
    onSuccess: () => qc.invalidateQueries(['projects']),
  });

  const deleteMut = useMutation({
    mutationFn: (id) => api.delete(`/projects/${id}`),
    onSuccess: () => qc.invalidateQueries(['projects']),
  });

  const handleSave = async (form) => {
    if (editProject) {
      await updateMut.mutateAsync({ id: editProject.id, ...form });
    } else {
      await createMut.mutateAsync(form);
    }
    setEditProject(null);
  };

  const projects = data?.projects || [];

  return (
    <div className="p-6 space-y-6 animate-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            {data?.total || 0} total projects in portfolio
          </p>
        </div>
        <button className="btn-primary" onClick={() => { setEditProject(null); setShowModal(true); }}>
          + New Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {['', 'planning', 'active', 'completed', 'on_hold'].map(s => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={statusFilter === s ? 'btn-primary text-xs py-1.5 px-3' : 'btn-secondary text-xs py-1.5 px-3'}
          >
            {s ? s.replace('_',' ') : 'All'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><div className="spinner" /></div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Location</th>
                  <th>Type</th>
                  <th>Length</th>
                  <th>Lanes</th>
                  <th>Traffic</th>
                  <th>Total Cost</th>
                  <th>Status</th>
                  <th>Start Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.length === 0 ? (
                  <tr><td colSpan={10} className="text-center py-12" style={{ color: 'var(--text-muted)' }}>No projects found. Create your first project.</td></tr>
                ) : projects.map(p => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/projects/${p.id}`} className="font-medium hover:underline" style={{ color: '#6b8fff' }}>
                        {p.name}
                      </Link>
                      {p.description && <div className="text-xs truncate max-w-xs" style={{ color: 'var(--text-muted)' }}>{p.description}</div>}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{p.location || '—'}</td>
                    <td className="capitalize" style={{ color: 'var(--text-secondary)' }}>{p.road_type}</td>
                    <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{p.road_length_km ? `${p.road_length_km}km` : '—'}</td>
                    <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{p.number_of_lanes || '—'}</td>
                    <td className="capitalize" style={{ color: 'var(--text-secondary)' }}>{p.traffic_category || '—'}</td>
                    <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: '#10b981' }}>{formatCurrency(p.total_cost, true)}</td>
                    <td><span className={`badge ${getStatusClass(p.status)}`}>{p.status?.replace('_',' ')}</span></td>
                    <td style={{ color: 'var(--text-secondary)' }}>{formatDate(p.start_date)}</td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn-secondary text-xs py-1 px-2" onClick={() => { setEditProject(p); setShowModal(true); }}>Edit</button>
                        <button className="btn-danger text-xs py-1 px-2" onClick={() => { if (confirm('Delete project?')) deleteMut.mutate(p.id); }}>Del</button>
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
        <ProjectModal
          project={editProject}
          onClose={() => { setShowModal(false); setEditProject(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
