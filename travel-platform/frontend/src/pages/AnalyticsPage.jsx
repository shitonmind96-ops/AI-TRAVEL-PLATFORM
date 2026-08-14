import React, { useState, useEffect } from 'react';
import { analyticsAPI } from '../services/api';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import { TrendingUp, Sparkles, DollarSign, Map, Award } from 'lucide-react';
import toast from 'react-hot-toast';
import styles from './AnalyticsPage.module.css';

const CAT_COLORS = { accommodation:'#4f8ef7', transport:'#22c97a', food:'#f5a623', activities:'#a78bfa', shopping:'#f25757', other:'#545e74' };
const CAT_ICONS  = { accommodation:'🏨', transport:'✈️', food:'🍽️', activities:'🎭', shopping:'🛍️', other:'📦' };

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#181b22', border: '1px solid #1e2332', borderRadius: 10, padding: '8px 14px', fontSize: 12 }}>
      <div style={{ color: '#8892a4', marginBottom: 4 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color || '#eef0f6', fontWeight: 600 }}>
          {p.name}: ${typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
        </div>
      ))}
    </div>
  );
};

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, insightsRes] = await Promise.all([
          analyticsAPI.getDashboard(),
          analyticsAPI.getInsights()
        ]);
        setData(statsRes.data.data);
        setInsights(insightsRes.data.data || []);
      } catch { toast.error('Failed to load analytics'); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) return (
    <div className={styles.loadingGrid}>
      {[...Array(6)].map((_, i) => <div key={i} className={`skeleton ${styles.skelCard}`} />)}
    </div>
  );
  if (!data) return null;

  const { overview, categoryBreakdown, monthlySpending, topDestinations } = data;

  const pieData = (categoryBreakdown || []).map(c => ({
    name: c._id, value: Math.round(c.total), color: CAT_COLORS[c._id] || '#545e74'
  }));

  const savingsRate = overview.totalBudget > 0
    ? Math.max(0, ((overview.totalBudget - overview.totalSpent) / overview.totalBudget) * 100) : 0;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Travel Analytics</h1>
        <p className={styles.subtitle}>Deep insights into your travel spending patterns</p>
      </div>

      {/* KPI Row */}
      <div className={styles.kpiRow}>
        {[
          { icon: <DollarSign size={18} />, label: 'Total Spent', value: `$${(overview.totalSpent || 0).toLocaleString()}`, color: 'var(--accent)' },
          { icon: <TrendingUp size={18} />, label: 'Avg/Day', value: `$${(overview.avgDailySpend || 0).toFixed(0)}`, color: 'var(--emerald)' },
          { icon: <Map size={18} />, label: 'Trips Taken', value: overview.totalTrips, color: 'var(--amber)' },
          { icon: <Award size={18} />, label: 'Savings Rate', value: `${savingsRate.toFixed(0)}%`, color: 'var(--violet)' }
        ].map((kpi, i) => (
          <div key={i} className={styles.kpiCard}>
            <div className={styles.kpiIcon} style={{ background: `${kpi.color}18`, color: kpi.color }}>{kpi.icon}</div>
            <div className={styles.kpiValue}>{kpi.value}</div>
            <div className={styles.kpiLabel}>{kpi.label}</div>
          </div>
        ))}
      </div>

      {/* Charts grid */}
      <div className={styles.chartsGrid}>
        {/* Monthly trend */}
        <div className={`card ${styles.wideCard}`}>
          <h3 className={styles.cardTitle}>Monthly Spending Trend</h3>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={monthlySpending} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="ag1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f8ef7" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#4f8ef7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2332" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#545e74', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => v.slice(5)} />
              <YAxis tick={{ fill: '#545e74', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v >= 1000 ? `${(v/1000).toFixed(1)}k` : v}`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="total" name="Spent" stroke="#4f8ef7" strokeWidth={2.5} fill="url(#ag1)" dot={{ fill: '#4f8ef7', r: 4 }} activeDot={{ r: 6 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Category donut */}
        <div className="card">
          <h3 className={styles.cardTitle}>Spending by Category</h3>
          {pieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value" paddingAngle={4}>
                    {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#181b22', border: '1px solid #1e2332', borderRadius: 10, fontSize: 12 }}
                    formatter={v => [`$${v.toLocaleString()}`, 'Spent']} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {pieData.map(d => {
                  const pct = overview.totalSpent > 0 ? ((d.value / overview.totalSpent) * 100).toFixed(0) : 0;
                  return (
                    <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.78rem' }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: d.color, flexShrink: 0 }} />
                      <span style={{ color: 'var(--text-secondary)', flex: 1, textTransform: 'capitalize' }}>{CAT_ICONS[d.name]} {d.name}</span>
                      <span style={{ fontWeight: 600 }}>${d.value.toLocaleString()}</span>
                      <span style={{ color: 'var(--text-muted)' }}>{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No data yet</div>}
        </div>

        {/* Bar chart per-category */}
        <div className="card">
          <h3 className={styles.cardTitle}>Category Comparison</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={categoryBreakdown} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2332" vertical={false} />
              <XAxis dataKey="_id" tick={{ fill: '#545e74', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#545e74', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} />
              <Tooltip contentStyle={{ background: '#181b22', border: '1px solid #1e2332', borderRadius: 10, fontSize: 12 }}
                formatter={v => [`$${v.toLocaleString()}`, 'Total']} />
              <Bar dataKey="total" name="Total" radius={[6, 6, 0, 0]}>
                {(categoryBreakdown || []).map((entry, i) => (
                  <Cell key={i} fill={CAT_COLORS[entry._id] || '#4f8ef7'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top destinations */}
        {topDestinations?.length > 0 && (
          <div className="card">
            <h3 className={styles.cardTitle}><Map size={14} /> Top Destinations</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.75rem' }}>
              {topDestinations.map((d, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 8,
                    background: `hsl(${i * 60 + 200}, 60%, 50%)20`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.8rem', fontWeight: 700,
                    color: `hsl(${i * 60 + 200}, 70%, 60%)`
                  }}>#{i + 1}</div>
                  <div style={{ flex: 1, fontSize: '0.85rem', fontWeight: 500 }}>{d.destination}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{d.count} trip{d.count !== 1 ? 's' : ''}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI Insights panel */}
        <div className={`card ${styles.wideCard}`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1rem' }}>
            <Sparkles size={16} style={{ color: 'var(--accent)' }} />
            <h3 className={styles.cardTitle}>AI Spending Insights</h3>
          </div>
          {insights.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '0.6rem' }}>
              {insights.map((ins, i) => (
                <div key={i} style={{
                  display: 'flex', gap: '10px', alignItems: 'flex-start',
                  padding: '0.75rem', background: 'var(--bg-elevated)',
                  borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)'
                }}>
                  <span style={{ fontSize: '1.1rem' }}>{ins.icon}</span>
                  <div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: 3, color: 'var(--text-primary)' }}>{ins.title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{ins.message}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '1rem' }}>
              Log more expenses to unlock personalized AI insights
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
