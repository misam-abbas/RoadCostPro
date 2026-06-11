import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { BarChart, Bar, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import api, { formatCurrency, formatNumber, getStatusClass, CHART_COLORS } from '../utils/api';
import useAuthStore from '../store/authStore';

const StatCard = ({ label, value, sub, color = '#1a56ff', icon }) => (
  <div className="stat-card">
    <div className="flex items-start justify-between">
      <div>
        <div className="text-xs font-medium mb-1 uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>{label}</div>
        <div className="number-display" style={{ color }}>{value}</div>
        {sub && <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{sub}</div>}
      </div>
      {icon && <span className="text-2xl opacity-60">{icon}</span>}
    </div>
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="p-2 rounded-lg text-xs" style={{ background: '#1a2540', border: '1px solid rgba(255,255,255,0.1)' }}>
      <div style={{ color: 'var(--text-secondary)' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color }}>{formatCurrency(p.value, true)}</div>
      ))}
    </div>
  );
};

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/dashboard/stats').then(r => r.data),
  });

  if (isLoading) return (
    <div className="flex items-center justify-center h-full">
      <div className="spinner" />
    </div>
  );

  const s = data?.stats || {};

  const costDistributionData = [
    { name: 'Materials', value: parseFloat(s.total_material_cost) || 0, color: '#1a56ff' },
    { name: 'Labor', value: parseFloat(s.total_labor_cost) || 0, color: '#00d4ff' },
    { name: 'Equipment', value: parseFloat(s.total_equipment_cost) || 0, color: '#10b981' },
  ].filter(d => d.value > 0);

  const roadTypeData = (data?.costBreakdown || []).map((d, i) => ({
    name: d.road_type?.charAt(0).toUpperCase() + d.road_type?.slice(1),
    cost: parseFloat(d.avg_cost),
    projects: parseInt(d.count),
    fill: CHART_COLORS[i],
  }));

  return (
    <div className="p-6 space-y-6 animate-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Welcome back, {user?.name} · {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <Link to="/calculator" className="btn-primary">
          + New Estimate
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Portfolio Value"
          value={formatCurrency(s.total_portfolio_value, true)}
          sub={`${parseInt(s.total_projects)} projects`}
          color="#1a56ff"
          icon="◈"
        />
        <StatCard
          label="Active Projects"
          value={parseInt(s.active_projects) || 0}
          sub={`${parseInt(s.planning_projects) || 0} in planning`}
          color="#f59e0b"
          icon="⬡"
        />
        <StatCard
          label="Road Length"
          value={`${parseFloat(s.total_road_length_km || 0).toFixed(1)} km`}
          sub={`${(parseFloat(s.total_road_length_km || 0) * 0.621).toFixed(1)} miles`}
          color="#10b981"
          icon="⟶"
        />
        <StatCard
          label="Completed"
          value={parseInt(s.completed_projects) || 0}
          sub={formatCurrency(s.avg_project_cost, true) + ' avg cost'}
          color="#00d4ff"
          icon="✓"
        />
      </div>

      {/* Second row stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Material Cost" value={formatCurrency(s.total_material_cost, true)} color="#6b8fff" />
        <StatCard label="Labor Cost" value={formatCurrency(s.total_labor_cost, true)} color="#34d399" />
        <StatCard label="Equipment Cost" value={formatCurrency(s.total_equipment_cost, true)} color="#fbbf24" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Monthly cost trend */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold">Project Portfolio Trend</h3>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Monthly cumulative value (PKR)</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={data?.monthlyCosts || []}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1a56ff" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#1a56ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tick={{ fill: '#4a5d8a', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => formatCurrency(v, true).replace('PKR ', '')} tick={{ fill: '#4a5d8a', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="total" stroke="#1a56ff" fill="url(#areaGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Cost distribution pie */}
        <div className="card">
          <h3 className="font-semibold mb-1">Cost Distribution</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>Portfolio breakdown</p>
          {costDistributionData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={costDistributionData} cx="50%" cy="45%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                  {costDistributionData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Legend formatter={(val) => <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{val}</span>} />
                <Tooltip formatter={(val) => formatCurrency(val, true)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48" style={{ color: 'var(--text-muted)' }}>No data yet</div>
          )}
        </div>
      </div>

      {/* Road type comparison */}
      {roadTypeData.length > 0 && (
        <div className="card">
          <h3 className="font-semibold mb-1">Average Cost by Road Type</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>Average project cost per road type (PKR)</p>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={roadTypeData} layout="vertical">
              <XAxis type="number" tickFormatter={v => formatCurrency(v, true).replace('PKR ', '')} tick={{ fill: '#4a5d8a', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#8899cc', fontSize: 12 }} axisLine={false} tickLine={false} width={70} />
              <Tooltip formatter={(val) => formatCurrency(val, true)} />
              <Bar dataKey="cost" radius={[0, 4, 4, 0]}>
                {roadTypeData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Recent projects */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Recent Projects</h3>
          <Link to="/projects" className="text-xs" style={{ color: '#6b8fff' }}>View all →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Project Name</th>
                <th>Location</th>
                <th>Type</th>
                <th>Length</th>
                <th>Total Cost</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentProjects || []).map(p => (
                <tr key={p.id}>
                  <td>
                    <Link to={`/projects/${p.id}`} className="font-medium hover:underline" style={{ color: '#6b8fff' }}>
                      {p.name}
                    </Link>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{p.location || '—'}</td>
                  <td><span className="capitalize" style={{ color: 'var(--text-secondary)' }}>{p.road_type}</span></td>
                  <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{p.road_length_km ? `${p.road_length_km} km` : '—'}</td>
                  <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: '#10b981' }}>{formatCurrency(p.total_cost, true)}</td>
                  <td><span className={`badge ${getStatusClass(p.status)}`}>{p.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { to: '/calculator', label: 'Cost Calculator', desc: 'Estimate project costs', color: '#1a56ff' },
          { to: '/materials', label: 'Materials DB', desc: `${data?.materialCount || 0} active entries`, color: '#10b981' },
          { to: '/contractors', label: 'Contractors', desc: `${data?.contractorCount || 0} registered`, color: '#f59e0b' },
          { to: '/market', label: 'Market Analysis', desc: 'Price trends & insights', color: '#00d4ff' },
        ].map(item => (
          <Link key={item.to} to={item.to} className="card hover:border-blue-500 transition-colors" style={{ textDecoration: 'none' }}>
            <div className="w-8 h-8 rounded-lg mb-3 flex items-center justify-center" style={{ background: `${item.color}22` }}>
              <div className="w-3 h-3 rounded-full" style={{ background: item.color }} />
            </div>
            <div className="font-semibold text-sm mb-1">{item.label}</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
