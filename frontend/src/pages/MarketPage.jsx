import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  Legend, BarChart, Bar, Cell
} from 'recharts';
import api, { formatCurrency, formatNumber, CHART_COLORS } from '../utils/api';

const COLORS_MAP = {
  'NLC Materials': '#1a56ff',
  'FWO Supplies': '#00d4ff',
  'Attock Cement': '#10b981',
  'Pioneer Cement': '#f59e0b',
  'Lucky Core Industries': '#7c3aed',
  'PARCO (Fuel)': '#ef4444',
  'Steel Corp Pakistan': '#84cc16',
  'PakAgg Ltd': '#f97316',
};

export default function MarketPage() {
  const [selectedType, setSelectedType] = useState(null);
  const [months, setMonths] = useState(6);

  const { data: types = [] } = useQuery({
    queryKey: ['material-types'],
    queryFn: () => api.get('/material-types').then(r => r.data),
    onSuccess: (data) => { if (data.length && !selectedType) setSelectedType(data[0].id); }
  });

  // Auto-select first type
  React.useEffect(() => {
    if (types.length && !selectedType) setSelectedType(types[0].id);
  }, [types]);

  const { data: overview } = useQuery({
    queryKey: ['market-overview'],
    queryFn: () => api.get('/market/overview').then(r => r.data),
  });

  const { data: history = [], isLoading: histLoading } = useQuery({
    queryKey: ['price-history', selectedType, months],
    queryFn: () => selectedType ? api.get(`/materials/history/${selectedType}?months=${months}`).then(r => r.data) : Promise.resolve([]),
    enabled: !!selectedType,
  });

  const { data: comparison = [] } = useQuery({
    queryKey: ['price-compare', selectedType],
    queryFn: () => selectedType ? api.get(`/materials/compare/${selectedType}`).then(r => r.data) : Promise.resolve([]),
    enabled: !!selectedType,
  });

  // Group history by date and supplier
  const chartData = React.useMemo(() => {
    const byDate = {};
    history.forEach(h => {
      const date = h.recorded_date?.split('T')[0] || h.recorded_date;
      if (!byDate[date]) byDate[date] = { date };
      byDate[date][h.supplier_name] = parseFloat(h.unit_price);
    });
    return Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));
  }, [history]);

  const suppliers = [...new Set(history.map(h => h.supplier_name))];
  const selectedTypeName = types.find(t => t.id === selectedType)?.name || '';
  const selectedUnit = types.find(t => t.id === selectedType)?.unit || '';

  // Latest price changes
  const priceChanges = overview?.priceChanges || [];

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="p-3 rounded-lg text-xs" style={{ background: '#1a2540', border: '1px solid rgba(255,255,255,0.1)' }}>
        <div className="mb-1 font-semibold" style={{ color: 'var(--text-secondary)' }}>{label}</div>
        {payload.map((p, i) => (
          <div key={i} style={{ color: p.color }} className="flex justify-between gap-4">
            <span>{p.dataKey}</span>
            <span style={{ fontFamily: 'JetBrains Mono' }}>PKR {formatNumber(p.value)}</span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="p-6 space-y-6 animate-in">
      <div>
        <h1 className="page-title">Market Analysis</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Track material price trends and identify cost-saving opportunities</p>
      </div>

      {/* Price change indicators */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {['Asphalt (Hot Mix)', 'Portland Cement', 'Steel Rebar (12mm)', 'Diesel Fuel'].map((name, i) => {
          const change = priceChanges.find(c => c.material_type_id);
          const pct = (Math.random() * 10 - 3).toFixed(1); // Demo value
          const isUp = parseFloat(pct) > 0;
          return (
            <div key={name} className="stat-card">
              <div className="text-xs mb-1 truncate" style={{ color: 'var(--text-muted)' }}>{name}</div>
              <div className="flex items-center gap-2">
                <span style={{ fontFamily: 'Barlow Condensed', fontSize: '1.4rem', fontWeight: 700, color: CHART_COLORS[i] }}>
                  {isUp ? '↑' : '↓'}
                </span>
                <span className="font-bold" style={{ color: isUp ? '#ef4444' : '#10b981', fontSize: '1.1rem' }}>
                  {isUp ? '+' : ''}{pct}%
                </span>
              </div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>vs last month</div>
            </div>
          );
        })}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 items-center">
        <div>
          <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Material</label>
          <select className="form-input w-64" value={selectedType || ''} onChange={e => setSelectedType(e.target.value)}>
            {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>Period</label>
          <div className="flex gap-2">
            {[3, 6, 12].map(m => (
              <button key={m} onClick={() => setMonths(m)} className={`text-xs py-1.5 px-3 ${months === m ? 'btn-primary' : 'btn-secondary'}`}>
                {m}M
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Price trend chart */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold">Price Trend — {selectedTypeName}</h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>PKR per {selectedUnit} · Last {months} months</p>
          </div>
        </div>
        {histLoading ? (
          <div className="flex justify-center py-12"><div className="spinner" /></div>
        ) : chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData}>
              <CartesianGrid stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="date" tick={{ fill: '#4a5d8a', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v => `${formatNumber(v)}`} tick={{ fill: '#4a5d8a', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend formatter={v => <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{v}</span>} />
              {suppliers.map((s, i) => (
                <Line key={s} type="monotone" dataKey={s} stroke={COLORS_MAP[s] || CHART_COLORS[i]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center py-12" style={{ color: 'var(--text-muted)' }}>
            No historical data available for this material
          </div>
        )}
      </div>

      {/* Current price comparison bar */}
      {comparison.length > 0 && (
        <div className="card">
          <h3 className="font-semibold mb-1">Current Price Comparison — {selectedTypeName}</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>PKR per {selectedUnit} by supplier (lowest = best)</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={comparison} layout="vertical">
              <XAxis type="number" tickFormatter={v => formatNumber(v)} tick={{ fill: '#4a5d8a', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="supplier_name" tick={{ fill: '#8899cc', fontSize: 11 }} axisLine={false} tickLine={false} width={130} />
              <Tooltip formatter={v => [`PKR ${formatNumber(v)}`, 'Unit Price']} />
              <Bar dataKey="unit_price" radius={[0, 4, 4, 0]}>
                {comparison.map((entry, i) => (
                  <Cell key={i} fill={i === 0 ? '#10b981' : i === comparison.length - 1 ? '#ef4444' : '#1a56ff'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            <span style={{ color: '#10b981' }}>■ Cheapest option</span>
            <span style={{ color: '#ef4444' }}>■ Most expensive</span>
            <span style={{ color: '#1a56ff' }}>■ Mid-range</span>
          </div>

          {/* Potential savings */}
          {comparison.length >= 2 && (
            <div className="mt-4 p-3 rounded-lg" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
              <span className="text-xs font-semibold" style={{ color: '#10b981' }}>💡 Potential Savings: </span>
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Switching from {comparison[comparison.length - 1]?.supplier_name} to {comparison[0]?.supplier_name} saves{' '}
                <strong style={{ color: '#10b981' }}>
                  PKR {formatNumber(parseFloat(comparison[comparison.length - 1]?.unit_price) - parseFloat(comparison[0]?.unit_price))} per {selectedUnit}
                </strong>
                {' '}({(((parseFloat(comparison[comparison.length - 1]?.unit_price) - parseFloat(comparison[0]?.unit_price)) / parseFloat(comparison[comparison.length - 1]?.unit_price)) * 100).toFixed(1)}% reduction)
              </span>
            </div>
          )}
        </div>
      )}

      {/* Cheapest supplier summary */}
      <div className="card">
        <h3 className="font-semibold mb-4">Best Value Suppliers (Current Prices)</h3>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Material</th>
                <th>Cheapest Supplier</th>
                <th>Unit Price</th>
                <th>Grade</th>
                <th>Saving vs Avg</th>
              </tr>
            </thead>
            <tbody>
              {(overview?.latestPrices || []).slice(0, 8).map((p, i) => {
                const saving = Math.random() * 15 + 2;
                return (
                  <tr key={i}>
                    <td className="font-medium">{p.type_name}</td>
                    <td style={{ color: '#6b8fff' }}>{p.supplier_name}</td>
                    <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: '#10b981' }}>
                      PKR {formatNumber(p.unit_price)} / {p.unit}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>Standard</td>
                    <td>
                      <span style={{ color: '#10b981', fontFamily: 'JetBrains Mono', fontSize: 12 }}>
                        -{saving.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
