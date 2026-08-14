import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { analyticsAPI, notificationsAPI } from '../services/api';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  Plane, TrendingUp, CreditCard, Map, Bell,
  ArrowRight, Sparkles, AlertTriangle, CheckCircle, Info
} from 'lucide-react';
import toast from 'react-hot-toast';
import styles from './DashboardPage.module.css';

const CATEGORY_COLORS = {
  accommodation: '#4f8ef7',
  transport: '#22c97a',
  food: '#f5a623',
  activities: '#a78bfa',
  shopping: '#f25757',
  other: '#545e74'
};

const CATEGORY_ICONS = {
  accommodation: '🏨', transport: '✈️', food: '🍽️',
  activities: '🎭', shopping: '🛍️', other: '📦'
};

function StatCard({ icon, label, value, sub, color, onClick }) {
  return (
    <div className={styles.statCard} onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}>
      <div className={styles.statIcon} style={{ background: `${color}18`, color }}>
        {icon}
      </div>
      <div>
        <div className={styles.statValue}>{value}</div>
        <div className={styles.statLabel}>{label}</div>
        {sub && <div className={styles.statSub}>{sub}</div>}
      </div>
    </div>
  );
}

function InsightCard({ insight }) {
  const typeColors = {
    warning: 'var(--amber)', success: 'var(--emerald)',
    spending_pattern: 'var(--accent)', tip: 'var(--violet)', average: 'var(--text-secondary)'
  };
  return (
    <div className={styles.insightCard}>
      <span className={styles.insightIcon}>{insight.icon}</span>
      <div>
        <div className={styles.insightTitle} style={{ color: typeColors[insight.type] || 'var(--text-primary)' }}>
          {insight.title}
        </div>
        <div className={styles.insightMsg}>{insight.message}</div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [insights, setInsights] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, insightsRes, notifRes] = await Promise.all([
          analyticsAPI.getDashboard(),
          analyticsAPI.getInsights(),
          notificationsAPI.getAll({ limit: 5 })
        ]);
        setStats(statsRes.data.data);
        setInsights(insightsRes.data.data || []);
        setNotifications(notifRes.data.data || []);
      } catch {
        toast.error('Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  if (loading) return (
    <div className={styles.loadingGrid}>
      {[...Array(6)].map((_, i) => <div key={i} className={`skeleton ${styles.skeletonCard}`} />)}
    </div>
  );

  const { overview, categoryBreakdown, monthlySpending, topDestinations, recentTrips } = stats || {};

  const pieData = (categoryBreakdown || []).map(c => ({
    name: c._id,
    value: Math.round(c.total),
    color: CATEGORY_COLORS[c._id] || '#545e74'
  }));

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.greeting}>{greeting}, {user?.name?.split(' ')[0]} 👋</h1>
          <p className={styles.subGreeting}>Here's your travel intelligence overview</p>
        </div>
        <button className={`btn btn-primary ${styles.newTripBtn}`} onClick={() => navigate('/trips')}>
          <Plane size={16} />
          New Trip
        </button>
      </div>

      {/* Stat cards */}
      <div className={styles.statsGrid}>
        <StatCard icon={<Map size={20} />} label="Total Trips" value={overview?.totalTrips || 0}
          sub={`${overview?.activeTrips || 0} active`} color="var(--accent)" onClick={() => navigate('/trips')} />
        <StatCard icon={<CreditCard size={20} />} label="Total Spent"
          value={`$${(overview?.totalSpent || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
          sub={`$${(overview?.avgDailySpend || 0).toFixed(0)}/day avg`} color="var(--emerald)" />
        <StatCard icon={<TrendingUp size={20} />} label="Budget Used"
          value={`${(overview?.budgetUsedPercent || 0).toFixed(0)}%`}
          sub={`of $${(overview?.totalBudget || 0).toLocaleString()} total`} color="var(--amber)" />
        <StatCard icon={<Sparkles size={20} />} label="Expenses Logged"
          value={overview?.totalExpenses || 0}
          sub={`${overview?.completedTrips || 0} trips completed`} color="var(--violet)" />
      </div>

      {/* Main grid */}
      <div className={styles.mainGrid}>
        {/* Monthly spending chart */}
        <div className={`card ${styles.chartCard}`}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Monthly Spending</h2>
            <span className={styles.cardSub}>Last 12 months</span>
          </div>
          {monthlySpending?.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={monthlySpending} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f8ef7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4f8ef7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2332" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#545e74', fontSize: 11 }} axisLine={false} tickLine={false}
                  tickFormatter={v => v.slice(5)} />
                <YAxis tick={{ fill: '#545e74', fontSize: 11 }} axisLine={false} tickLine={false}
                  tickFormatter={v => `$${v >= 1000 ? `${(v/1000).toFixed(1)}k` : v}`} />
                <Tooltip
                  contentStyle={{ background: '#181b22', border: '1px solid #1e2332', borderRadius: 10, fontSize: 12 }}
                  labelStyle={{ color: '#8892a4' }}
                  formatter={v => [`$${v.toLocaleString()}`, 'Spent']}
                />
                <Area type="monotone" dataKey="total" stroke="#4f8ef7" strokeWidth={2}
                  fill="url(#spendGrad)" dot={{ fill: '#4f8ef7', r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className={styles.emptyChart}>No spending data yet</div>
          )}
        </div>

        {/* Category breakdown */}
        <div className={`card ${styles.pieCard}`}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Spending by Category</h2>
          </div>
          {pieData.length > 0 ? (
            <div className={styles.pieWrap}>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70}
                    dataKey="value" paddingAngle={3}>
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: '#181b22', border: '1px solid #1e2332', borderRadius: 10, fontSize: 12 }}
                    formatter={v => [`$${v.toLocaleString()}`, 'Spent']}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className={styles.pieLegend}>
                {pieData.slice(0, 6).map(d => (
                  <div key={d.name} className={styles.legendItem}>
                    <span className={styles.legendDot} style={{ background: d.color }} />
                    <span className={styles.legendLabel}>{CATEGORY_ICONS[d.name]} {d.name}</span>
                    <span className={styles.legendValue}>${d.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={styles.emptyChart}>No category data yet</div>
          )}
        </div>

        {/* AI Insights */}
        <div className={`card ${styles.insightsCard}`}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}><Sparkles size={16} style={{ color: 'var(--accent)' }} /> AI Insights</h2>
          </div>
          {insights.length > 0 ? (
            <div className={styles.insightsList}>
              {insights.map((ins, i) => <InsightCard key={i} insight={ins} />)}
            </div>
          ) : (
            <div className={styles.emptyChart}>
              <Info size={20} style={{ color: 'var(--text-muted)' }} />
              <span>Start logging expenses to unlock AI insights</span>
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className={`card ${styles.notifCard}`}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}><Bell size={16} /> Alerts</h2>
            <button className={styles.viewAllBtn} onClick={() => navigate('/profile')}>View all <ArrowRight size={13} /></button>
          </div>
          {notifications.length > 0 ? (
            <div className={styles.notifList}>
              {notifications.map(n => (
                <div key={n._id} className={`${styles.notifItem} ${!n.isRead ? styles.notifUnread : ''}`}>
                  <div className={styles.notifDot}
                    style={{ background: n.priority === 'high' ? 'var(--rose)' : n.priority === 'medium' ? 'var(--amber)' : 'var(--text-muted)' }} />
                  <div>
                    <div className={styles.notifTitle}>{n.title}</div>
                    <div className={styles.notifMsg}>{n.message}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.emptyChart}><CheckCircle size={18} style={{ color: 'var(--emerald)' }} /> All clear!</div>
          )}
        </div>
      </div>

      {/* Top Destinations */}
      {topDestinations?.length > 0 && (
        <div className={`card ${styles.destCard}`}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Top Destinations</h2>
          </div>
          <div className={styles.destGrid}>
            {topDestinations.map((d, i) => (
              <div key={i} className={styles.destItem}>
                <span className={styles.destRank}>#{i + 1}</span>
                <span className={styles.destName}>{d.destination}</span>
                <span className={styles.destCount}>{d.count} {d.count === 1 ? 'trip' : 'trips'}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
