import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import api, { formatCurrency, formatNumber, CHART_COLORS } from '../utils/api';

const InputField = ({ label, value, onChange, type = 'number', min, step, children }) => (
  <div>
    <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>{label}</label>
    {children || (
      <input
        type={type}
        className="form-input"
        value={value}
        onChange={e => onChange(e.target.value)}
        min={min}
        step={step}
      />
    )}
  </div>
);

export default function CalculatorPage() {
  const [form, setForm] = useState({
    road_length_km: 10,
    road_width_m: 10,
    number_of_lanes: 2,
    road_type: 'asphalt',
    traffic_category: 'medium',
  });
  const [result, setResult] = useState(null);

  const calcMut = useMutation({
    mutationFn: (d) => api.post('/calculator/estimate', d).then(r => r.data),
    onSuccess: (data) => setResult(data),
  });

  const handleCalculate = () => {
    calcMut.mutate({
      ...form,
      road_length_km: parseFloat(form.road_length_km),
      road_width_m: parseFloat(form.road_width_m),
      number_of_lanes: parseInt(form.number_of_lanes),
    });
  };

  const f = v => setForm(p => ({ ...p, ...v }));

  const pieData = result ? [
    { name: 'Materials', value: result.costs.material_cost, color: '#1a56ff' },
    { name: 'Labor', value: result.costs.labor_cost, color: '#00d4ff' },
    { name: 'Equipment', value: result.costs.equipment_cost, color: '#10b981' },
    { name: 'Contingency', value: result.costs.contingency_cost, color: '#f59e0b' },
  ] : [];

  const breakdownData = result ? Object.entries(result.breakdown).map(([key, val], i) => ({
    name: key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    cost: Math.round(val.cost),
    fill: CHART_COLORS[i % CHART_COLORS.length],
  })) : [];

  return (
    <div className="p-6 space-y-6 animate-in">
      <div>
        <h1 className="page-title">Cost Calculator</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Estimate road construction costs based on specifications
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Panel */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-sm uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Road Specifications</h2>

          <InputField label="Road Length (km)" value={form.road_length_km} onChange={v => f({road_length_km: v})} step="0.1" min="0.1" />
          <InputField label="Road Width (m)" value={form.road_width_m} onChange={v => f({road_width_m: v})} step="0.5" min="3" />

          <InputField label="Number of Lanes">
            <select className="form-input" value={form.number_of_lanes} onChange={e => f({number_of_lanes: e.target.value})}>
              {[1,2,3,4,6,8].map(n => <option key={n} value={n}>{n} {n===1?'Lane':'Lanes'}</option>)}
            </select>
          </InputField>

          <InputField label="Road Type">
            <select className="form-input" value={form.road_type} onChange={e => f({road_type: e.target.value})}>
              <option value="asphalt">Asphalt (Flexible)</option>
              <option value="concrete">Concrete (Rigid)</option>
              <option value="gravel">Gravel (Unpaved)</option>
            </select>
          </InputField>

          <InputField label="Traffic Category">
            <select className="form-input" value={form.traffic_category} onChange={e => f({traffic_category: e.target.value})}>
              <option value="light">Light (ADT &lt; 2,000)</option>
              <option value="medium">Medium (ADT 2,000–8,000)</option>
              <option value="heavy">Heavy (ADT &gt; 8,000)</option>
            </select>
          </InputField>

          {/* Summary preview */}
          <div className="p-3 rounded-lg text-xs space-y-1" style={{ background: 'rgba(26,86,255,0.08)', border: '1px solid rgba(26,86,255,0.2)' }}>
            <div style={{ color: '#6b8fff' }} className="font-semibold mb-2">Specification Summary</div>
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Road Area:</span> <span style={{ fontFamily: 'JetBrains Mono' }}>{formatNumber(form.road_length_km * 1000 * form.road_width_m)} m²</span></div>
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Lane Area:</span> <span style={{ fontFamily: 'JetBrains Mono' }}>{formatNumber(form.road_length_km * 1000 * (form.road_width_m / form.number_of_lanes))} m²/lane</span></div>
            <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Length (miles):</span> <span style={{ fontFamily: 'JetBrains Mono' }}>{(form.road_length_km * 0.621).toFixed(2)} mi</span></div>
          </div>

          <button
            className="btn-primary w-full py-3 text-base"
            onClick={handleCalculate}
            disabled={calcMut.isPending}
          >
            {calcMut.isPending ? '⟳ Calculating...' : '⊞ Calculate Cost Estimate'}
          </button>
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-2 space-y-4">
          {!result && !calcMut.isPending && (
            <div className="card flex flex-col items-center justify-center py-16" style={{ borderStyle: 'dashed' }}>
              <div className="text-5xl mb-4 opacity-30">⊞</div>
              <div className="font-medium" style={{ color: 'var(--text-secondary)' }}>Enter specifications and click Calculate</div>
              <div className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Results will appear here with full breakdown</div>
            </div>
          )}

          {calcMut.isPending && (
            <div className="card flex items-center justify-center py-16">
              <div className="spinner" />
            </div>
          )}

          {result && (
            <>
              {/* Total cost highlight */}
              <div className="card" style={{ background: 'linear-gradient(135deg, rgba(26,86,255,0.15) 0%, rgba(0,212,255,0.05) 100%)', border: '1px solid rgba(26,86,255,0.3)' }}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>Estimated Total Project Cost</div>
                    <div style={{ fontFamily: 'Barlow Condensed', fontSize: '2.8rem', fontWeight: 800, color: '#6b8fff' }}>
                      {formatCurrency(result.costs.total_cost, true)}
                    </div>
                    <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                      {formatCurrency(result.metrics.cost_per_km, true)}/km · {formatCurrency(result.metrics.cost_per_lane_km, true)}/lane-km
                    </div>
                  </div>
                  <div className="text-right text-xs space-y-1" style={{ color: 'var(--text-secondary)' }}>
                    <div>Duration: <strong style={{ color: 'var(--text-primary)' }}>{result.metrics.estimated_duration_days} days</strong></div>
                    <div>Labor: <strong style={{ color: 'var(--text-primary)' }}>{formatNumber(result.metrics.labor_days_required)} man-days</strong></div>
                    <div>Fuel: <strong style={{ color: 'var(--text-primary)' }}>{formatNumber(result.metrics.fuel_liters_required)} L</strong></div>
                  </div>
                </div>
              </div>

              {/* Cost breakdown cards */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Material Cost', value: result.costs.material_cost, pct: result.percentages.material_pct, color: '#1a56ff' },
                  { label: 'Labor Cost', value: result.costs.labor_cost, pct: result.percentages.labor_pct, color: '#00d4ff' },
                  { label: 'Equipment Cost', value: result.costs.equipment_cost, pct: result.percentages.equipment_pct, color: '#10b981' },
                  { label: 'Contingency', value: result.costs.contingency_cost, pct: result.percentages.contingency_pct, color: '#f59e0b' },
                ].map(item => (
                  <div key={item.label} className="stat-card">
                    <div className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{item.label}</div>
                    <div className="font-bold" style={{ fontFamily: 'Barlow Condensed', fontSize: '1.3rem', color: item.color }}>{formatCurrency(item.value, true)}</div>
                    <div className="progress-bar mt-2"><div className="progress-fill" style={{ width: `${item.pct}%`, background: item.color }} /></div>
                    <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{item.pct}% of total</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Pie chart */}
                <div className="card">
                  <h3 className="text-sm font-semibold mb-3">Cost Distribution</h3>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="45%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                        {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                      <Legend formatter={v => <span style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{v}</span>} />
                      <Tooltip formatter={v => formatCurrency(v, true)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Material breakdown bar */}
                <div className="card">
                  <h3 className="text-sm font-semibold mb-3">Material Costs</h3>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={breakdownData} layout="vertical">
                      <XAxis type="number" tickFormatter={v => formatCurrency(v, true).replace('PKR ', '')} tick={{ fill: '#4a5d8a', fontSize: 9 }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="name" tick={{ fill: '#8899cc', fontSize: 9 }} axisLine={false} tickLine={false} width={90} />
                      <Tooltip formatter={v => formatCurrency(v, true)} />
                      <Bar dataKey="cost" radius={[0,3,3,0]}>
                        {breakdownData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Quantities table */}
              <div className="card">
                <h3 className="text-sm font-semibold mb-3">Material Quantities Required</h3>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Material</th>
                        <th>Quantity</th>
                        <th>Unit</th>
                        <th>Unit Price (PKR)</th>
                        <th>Total Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(result.breakdown).map(([key, val]) => (
                        <tr key={key}>
                          <td className="font-medium capitalize">{key.replace(/_/g,' ')}</td>
                          <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{formatNumber(val.quantity, 1)}</td>
                          <td style={{ color: 'var(--text-secondary)' }}>{val.unit}</td>
                          <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{formatNumber(val.unit_price)}</td>
                          <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: '#10b981' }}>{formatCurrency(val.cost, true)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
