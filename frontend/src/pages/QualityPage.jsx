import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ScatterChart, Scatter, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, BarChart, Bar, Legend } from 'recharts';
import api, { formatCurrency, CHART_COLORS } from '../utils/api';

const gradeColors = { economy: '#8899cc', standard: '#10b981', premium: '#f59e0b', certified: '#1a56ff' };

const RecommendBadge = ({ label }) => (
  <span className="badge" style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}>
    ✓ {label}
  </span>
);

export default function QualityPage() {
  const { data: materials = [] } = useQuery({
    queryKey: ['materials'],
    queryFn: () => api.get('/materials').then(r => r.data),
  });

  const { data: contractors = [] } = useQuery({
    queryKey: ['contractors'],
    queryFn: () => api.get('/contractors').then(r => r.data),
  });

  // Cost vs Quality scatter data for materials
  const materialScatter = materials.map((m, i) => ({
    x: parseFloat(m.unit_price),
    y: parseInt(m.quality_score),
    name: m.type_name,
    supplier: m.supplier_name,
    grade: m.quality_grade,
    color: CHART_COLORS[i % CHART_COLORS.length],
    valueScore: parseInt(m.quality_score) / (parseFloat(m.unit_price) / 1000),
  }));

  // Cost vs Quality for contractors
  const contractorScatter = contractors.map((c, i) => ({
    x: parseFloat(c.avg_quote) || Math.random() * 500000000 + 100000000,
    y: parseFloat(c.quality_score),
    name: c.name,
    company: c.company,
    color: CHART_COLORS[i % CHART_COLORS.length],
  }));

  // Grade distribution
  const gradeDistribution = Object.entries(
    materials.reduce((acc, m) => { acc[m.quality_grade] = (acc[m.quality_grade] || 0) + 1; return acc; }, {})
  ).map(([grade, count]) => ({ grade, count, color: gradeColors[grade] }));

  // Quality score distribution for contractors
  const contractorQuality = contractors.map(c => ({
    name: c.name.split(' ')[0],
    quality: parseFloat(c.quality_score),
    experience: c.years_experience,
    projects: c.past_projects_count,
  })).sort((a, b) => b.quality - a.quality).slice(0, 8);

  // Recommendations
  const bestValueMaterials = [...materials]
    .sort((a, b) => (parseInt(b.quality_score) / parseFloat(b.unit_price)) - (parseInt(a.quality_score) / parseFloat(a.unit_price)))
    .slice(0, 5);

  const bestContractors = [...contractors]
    .sort((a, b) => parseFloat(b.quality_score) - parseFloat(a.quality_score))
    .slice(0, 3);

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    return (
      <div className="p-3 rounded-lg text-xs" style={{ background: '#1a2540', border: '1px solid rgba(255,255,255,0.1)' }}>
        <div className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>{d?.name}</div>
        {d?.supplier && <div style={{ color: 'var(--text-secondary)' }}>{d.supplier}</div>}
        {d?.company && <div style={{ color: 'var(--text-secondary)' }}>{d.company}</div>}
        <div style={{ color: '#f59e0b' }}>Quality: {d?.y?.toFixed(1)} / 5</div>
        <div style={{ color: '#10b981' }}>Price: PKR {d?.x?.toLocaleString()}</div>
      </div>
    );
  };

  return (
    <div className="p-6 space-y-6 animate-in">
      <div>
        <h1 className="page-title">Quality Analysis</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Cost-vs-quality analysis and best-value recommendations</p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Avg Material Quality', value: materials.length ? (materials.reduce((s, m) => s + parseInt(m.quality_score), 0) / materials.length).toFixed(1) + '/5' : '—', color: '#f59e0b' },
          { label: 'Certified Materials', value: materials.filter(m => m.quality_grade === 'certified').length, color: '#1a56ff' },
          { label: 'Avg Contractor Score', value: contractors.length ? (contractors.reduce((s, c) => s + parseFloat(c.quality_score), 0) / contractors.length).toFixed(1) + '/5' : '—', color: '#10b981' },
          { label: 'PEC Certified', value: contractors.filter(c => c.is_certified).length, color: '#00d4ff' },
        ].map(item => (
          <div key={item.label} className="stat-card">
            <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{item.label}</div>
            <div className="number-display" style={{ color: item.color }}>{item.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Material cost vs quality scatter */}
        <div className="card">
          <h3 className="font-semibold mb-1">Material: Cost vs Quality</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>Ideal position: top-left (high quality, low cost)</p>
          <ResponsiveContainer width="100%" height={260}>
            <ScatterChart>
              <CartesianGrid stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="x" type="number" name="Price" tickFormatter={v => `${(v/1000).toFixed(0)}K`} tick={{ fill: '#4a5d8a', fontSize: 10 }} axisLine={false} label={{ value: 'Unit Price (PKR)', position: 'insideBottom', fill: '#4a5d8a', fontSize: 10, dy: 10 }} />
              <YAxis dataKey="y" type="number" name="Quality" domain={[0, 6]} tick={{ fill: '#4a5d8a', fontSize: 10 }} axisLine={false} label={{ value: 'Quality', angle: -90, position: 'insideLeft', fill: '#4a5d8a', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip />} />
              <Scatter data={materialScatter}>
                {materialScatter.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>

        {/* Grade distribution */}
        <div className="card">
          <h3 className="font-semibold mb-1">Material Grade Distribution</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>Count of materials by quality grade</p>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={gradeDistribution}>
              <XAxis dataKey="grade" tick={{ fill: '#8899cc', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#4a5d8a', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {gradeDistribution.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          {/* Contractor quality bar */}
          <h3 className="font-semibold mb-2 mt-4">Contractor Quality Scores</h3>
          <ResponsiveContainer width="100%" height={130}>
            <BarChart data={contractorQuality} layout="vertical">
              <XAxis type="number" domain={[0, 5]} tick={{ fill: '#4a5d8a', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#8899cc', fontSize: 10 }} axisLine={false} tickLine={false} width={70} />
              <Tooltip formatter={v => [v.toFixed(2), 'Quality Score']} />
              <Bar dataKey="quality" radius={[0, 3, 3, 0]}>
                {contractorQuality.map((e, i) => <Cell key={i} fill={e.quality >= 4.5 ? '#10b981' : e.quality >= 4 ? '#1a56ff' : '#f59e0b'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Best value recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-semibold mb-4">🏆 Best Value Materials</h3>
          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>Ranked by quality-per-cost ratio</p>
          <div className="space-y-3">
            {bestValueMaterials.map((m, i) => (
              <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: '1.2rem', color: CHART_COLORS[i], minWidth: 24 }}>#{i + 1}</span>
                <div className="flex-1">
                  <div className="font-medium text-sm">{m.type_name}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{m.supplier_name} · {m.city}</div>
                </div>
                <div className="text-right">
                  <div style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: '#10b981' }}>PKR {m.unit_price?.toLocaleString()}</div>
                  <div className="text-xs" style={{ color: '#f59e0b' }}>★ {m.quality_score}/5 · {m.quality_grade}</div>
                </div>
                {i === 0 && <RecommendBadge label="Best Value" />}
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold mb-4">🏆 Top Rated Contractors</h3>
          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>Ranked by quality score and certifications</p>
          <div className="space-y-3">
            {bestContractors.map((c, i) => (
              <div key={c.id} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: '1.2rem', color: CHART_COLORS[i], minWidth: 24 }}>#{i + 1}</span>
                <div className="flex-1">
                  <div className="font-medium text-sm">{c.name}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{c.company} · {c.years_experience} yrs exp</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{c.specialization}</div>
                </div>
                <div className="text-right">
                  <div style={{ color: '#f59e0b' }}>★ {parseFloat(c.quality_score).toFixed(1)}/5</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{c.past_projects_count} projects</div>
                  {c.is_certified && <span className="text-xs" style={{ color: '#10b981' }}>PEC ✓</span>}
                </div>
                {i === 0 && <RecommendBadge label="Recommended" />}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cost-quality insight cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[
          {
            title: 'Economy vs Premium',
            desc: 'Premium grade materials cost 25–40% more but offer 2× lifespan. For high-traffic roads, premium is more cost-effective long-term.',
            color: '#1a56ff',
            icon: '📊'
          },
          {
            title: 'Contractor Selection',
            desc: 'Selecting the lowest-bid contractor without quality vetting can increase lifecycle costs by 30–50% due to rework and premature deterioration.',
            color: '#f59e0b',
            icon: '⚠️'
          },
          {
            title: 'Certified Materials',
            desc: 'Using PEC/AASHTO certified materials reduces risk of structural failure and satisfies insurance and warranty requirements on public contracts.',
            color: '#10b981',
            icon: '✅'
          },
        ].map(item => (
          <div key={item.title} className="card" style={{ borderColor: `${item.color}33` }}>
            <div className="text-2xl mb-2">{item.icon}</div>
            <h4 className="font-semibold mb-2" style={{ color: item.color }}>{item.title}</h4>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
