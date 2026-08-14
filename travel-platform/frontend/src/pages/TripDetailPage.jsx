import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tripsAPI, expensesAPI, analyticsAPI, weatherAPI, uploadsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';
import {
  Map, Calendar, DollarSign, Users, Sparkles, Cloud, Upload,
  Plus, Trash2, Edit2, ArrowLeft, RefreshCw, Mic, MicOff,
  FileText, ChevronDown, ChevronUp, UserPlus, Clock
} from 'lucide-react';
import toast from 'react-hot-toast';
import { format, differenceInDays } from 'date-fns';
import TripModal from '../components/trips/TripModal';
import ExpenseModal from '../components/expenses/ExpenseModal';
import VoiceExpenseModal from '../components/expenses/VoiceExpenseModal';
import styles from './TripDetailPage.module.css';

const CATEGORY_COLORS = { accommodation:'#4f8ef7', transport:'#22c97a', food:'#f5a623', activities:'#a78bfa', shopping:'#f25757', other:'#545e74' };
const CATEGORY_ICONS = { accommodation:'🏨', transport:'✈️', food:'🍽️', activities:'🎭', shopping:'🛍️', other:'📦' };

function TabBtn({ active, onClick, children }) {
  return (
    <button className={`${styles.tabBtn} ${active ? styles.tabActive : ''}`} onClick={onClick}>
      {children}
    </button>
  );
}

export default function TripDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [trip, setTrip] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [weather, setWeather] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showCollabInput, setShowCollabInput] = useState(false);
  const [collabEmail, setCollabEmail] = useState('');
  const [refreshingInsights, setRefreshingInsights] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [expandedInsight, setExpandedInsight] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tripRes, analyticsRes] = await Promise.all([
        tripsAPI.getOne(id),
        analyticsAPI.getTripAnalytics(id)
      ]);
      setTrip(tripRes.data.data);
      setAnalytics(analyticsRes.data.data);
      setExpenses(analyticsRes.data.data.expenses || []);

      // Fetch weather & recs in background
      weatherAPI.getTripWeather(id).then(r => setWeather(r.data.data)).catch(() => {});
      weatherAPI.getRecommendations(id).then(r => setRecommendations(r.data.data)).catch(() => {});
    } catch {
      toast.error('Failed to load trip');
      navigate('/trips');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleExpenseCreated = (expense) => {
    setExpenses(prev => [expense, ...prev]);
    setShowExpenseModal(false);
    // Re-fetch analytics for updated charts
    analyticsAPI.getTripAnalytics(id).then(r => setAnalytics(r.data.data)).catch(() => {});
    tripsAPI.getOne(id).then(r => setTrip(r.data.data)).catch(() => {});
  };

  const handleDeleteExpense = async (expenseId) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await expensesAPI.delete(expenseId);
      setExpenses(prev => prev.filter(e => e._id !== expenseId));
      tripsAPI.getOne(id).then(r => setTrip(r.data.data)).catch(() => {});
      toast.success('Expense deleted');
    } catch { toast.error('Failed to delete expense'); }
  };

  const handleRefreshInsights = async () => {
    setRefreshingInsights(true);
    try {
      const res = await tripsAPI.refreshInsights(id);
      setTrip(prev => ({ ...prev, aiInsights: res.data.data }));
      toast.success('AI insights refreshed!');
    } catch { toast.error('Failed to refresh insights'); }
    finally { setRefreshingInsights(false); }
  };

  const handleAddCollab = async (e) => {
    e.preventDefault();
    if (!collabEmail) return;
    try {
      const res = await tripsAPI.addCollaborator(id, { email: collabEmail, role: 'editor' });
      setTrip(res.data.data);
      setCollabEmail('');
      setShowCollabInput(false);
      toast.success('Collaborator added!');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add collaborator'); }
  };

  const handleUploadDoc = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', file.name);
    setUploadingDoc(true);
    try {
      const res = await uploadsAPI.uploadTripDoc(id, formData);
      setTrip(prev => ({ ...prev, documents: [...(prev.documents || []), res.data.data] }));
      toast.success('Document uploaded!');
    } catch { toast.error('Upload failed'); }
    finally { setUploadingDoc(false); e.target.value = ''; }
  };

  if (loading) return (
    <div style={{ padding: '2rem' }}>
      <div className={`skeleton ${styles.skeletonHero}`} />
    </div>
  );
  if (!trip) return null;

  const pct = trip.budget.total > 0 ? Math.min(100, (trip.totalSpent / trip.budget.total) * 100) : 0;
  const barColor = pct >= 90 ? 'var(--rose)' : pct >= 70 ? 'var(--amber)' : 'var(--emerald)';
  const duration = differenceInDays(new Date(trip.endDate), new Date(trip.startDate));
  const isOwner = trip.owner._id === user?._id || trip.owner === user?._id;
  const { prediction, categoryBreakdown, dailySpending, cumulativeSpending, summary } = analytics || {};

  return (
    <div className={styles.page}>
      {/* Back */}
      <button className={styles.backBtn} onClick={() => navigate('/trips')}>
        <ArrowLeft size={16} /> All Trips
      </button>

      {/* Hero */}
      <div className={styles.hero}>
        <div className={styles.heroLeft}>
          <div className={styles.heroMeta}>
            <span className={`badge badge-${trip.status}`}>{trip.status}</span>
            <span className={styles.heroLocation}><Map size={13} /> {trip.destination.city}, {trip.destination.country}</span>
          </div>
          <h1 className={styles.heroTitle}>{trip.title}</h1>
          {trip.description && <p className={styles.heroDesc}>{trip.description}</p>}
          <div className={styles.heroStats}>
            <div className={styles.heroStat}>
              <Calendar size={14} />
              {format(new Date(trip.startDate), 'MMM d')} — {format(new Date(trip.endDate), 'MMM d, yyyy')}
              <span className={styles.heroStatBadge}>{duration}d</span>
            </div>
            <div className={styles.heroStat}>
              <Users size={14} />
              {1 + (trip.collaborators?.length || 0)} traveler{trip.collaborators?.length > 0 ? 's' : ''}
            </div>
          </div>
        </div>
        <div className={styles.heroRight}>
          <div className={styles.budgetWidget}>
            <div className={styles.bwHeader}>
              <span className={styles.bwLabel}>Budget</span>
              <span className={styles.bwCurrency}>{trip.budget.currency}</span>
            </div>
            <div className={styles.bwAmount}>${trip.totalSpent?.toLocaleString() || 0}</div>
            <div className={styles.bwOf}>of ${trip.budget.total.toLocaleString()}</div>
            <div className="progress-bar" style={{ margin: '10px 0' }}>
              <div className="progress-fill" style={{ width: `${pct}%`, background: barColor }} />
            </div>
            <div className={styles.bwFooter}>
              <span>{pct.toFixed(0)}% used</span>
              <span style={{ color: barColor }}>${(trip.budget.total - (trip.totalSpent || 0)).toLocaleString()} left</span>
            </div>
          </div>
          {isOwner && (
            <div className={styles.heroActions}>
              <button className="btn btn-ghost" style={{ fontSize: '0.8rem', padding: '0.45rem 0.8rem' }} onClick={() => setShowEditModal(true)}>
                <Edit2 size={13} /> Edit
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        {['overview', 'expenses', 'analytics', 'timeline', 'weather', 'docs'].map(t => (
          <TabBtn key={t} active={tab === t} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </TabBtn>
        ))}
      </div>

      {/* TAB: Overview */}
      {tab === 'overview' && (
        <div className={styles.overviewGrid}>
          {/* AI Insights */}
          <div className={`card ${styles.insightPanel}`}>
            <div className={styles.insightHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={16} style={{ color: 'var(--accent)' }} />
                <h3 className={styles.sectionTitle}>AI Insights</h3>
                <span className={styles.aiBadge}>Live</span>
              </div>
              <button className={styles.refreshBtn} onClick={handleRefreshInsights} disabled={refreshingInsights}>
                <RefreshCw size={13} className={refreshingInsights ? styles.spinning : ''} />
                Refresh
              </button>
            </div>
            {trip.aiInsights?.insights?.length > 0 ? (
              <>
                <div className={styles.insightsList}>
                  {trip.aiInsights.insights.map((ins, i) => (
                    <div key={i} className={styles.insightItem}><span className={styles.insightBullet} />  {ins}</div>
                  ))}
                </div>
                {trip.aiInsights.recommendations?.length > 0 && (
                  <div className={styles.recoSection}>
                    <div className={styles.recoLabel}>💡 Recommendations</div>
                    {trip.aiInsights.recommendations.map((r, i) => (
                      <div key={i} className={styles.recoItem}>{r}</div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No insights yet. Add expenses to generate AI analysis.</p>
            )}
          </div>

          {/* Budget prediction */}
          {prediction && (
            <div className={`card ${styles.predCard}`}>
              <h3 className={styles.sectionTitle}>Budget Prediction</h3>
              <div className={styles.predMain}>
                <div className={styles.predAmount}>${prediction.projectedTotal.toLocaleString()}</div>
                <div className={styles.predLabel}>projected total</div>
                <div className={`${styles.predDiff} ${prediction.willExceedBudget ? styles.predOver : styles.predUnder}`}>
                  {prediction.willExceedBudget ? '⚠️ Over by' : '✅ Under by'} ${Math.abs(prediction.projectedOverUnder).toLocaleString()}
                </div>
              </div>
              <div className={styles.predStats}>
                <div className={styles.predStat}>
                  <span>Daily rate</span>
                  <strong>${prediction.dailyRate}/d</strong>
                </div>
                <div className={styles.predStat}>
                  <span>Benchmark</span>
                  <strong>${prediction.benchmarkDailyRate}/d</strong>
                </div>
                <div className={styles.predStat}>
                  <span>Days left</span>
                  <strong>{summary?.daysLeft || 0}d</strong>
                </div>
                <div className={styles.predStat}>
                  <span>Confidence</span>
                  <strong style={{ color: prediction.confidence === 'high' ? 'var(--emerald)' : 'var(--amber)' }}>
                    {prediction.confidence}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* Collaborators */}
          <div className={`card ${styles.collabCard}`}>
            <div className={styles.collabHeader}>
              <h3 className={styles.sectionTitle}>Travelers</h3>
              {isOwner && (
                <button className={styles.addCollabBtn} onClick={() => setShowCollabInput(v => !v)}>
                  <UserPlus size={13} /> Add
                </button>
              )}
            </div>
            {showCollabInput && (
              <form onSubmit={handleAddCollab} className={styles.collabForm}>
                <input
                  type="email" placeholder="Email address"
                  value={collabEmail} onChange={e => setCollabEmail(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 0.8rem', fontSize: '0.8rem' }}>Add</button>
              </form>
            )}
            <div className={styles.collabList}>
              <div className={styles.collabItem}>
                <div className={styles.collabAvatar}>{trip.owner.name?.split(' ').map(n => n[0]).join('').slice(0,2)}</div>
                <div>
                  <div className={styles.collabName}>{trip.owner.name}</div>
                  <div className={styles.collabRole}>Owner</div>
                </div>
              </div>
              {trip.collaborators?.map(c => c.user && (
                <div key={c.user._id || c.user} className={styles.collabItem}>
                  <div className={styles.collabAvatar}>{c.user.name?.split(' ').map(n => n[0]).join('').slice(0,2) || '?'}</div>
                  <div>
                    <div className={styles.collabName}>{c.user.name || c.user.email}</div>
                    <div className={styles.collabRole}>{c.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Smart Recommendations */}
          {recommendations.length > 0 && (
            <div className={`card ${styles.recoCard}`}>
              <h3 className={styles.sectionTitle}>Smart Recommendations</h3>
              {recommendations.map((r, i) => (
                <div key={i} className={styles.recoBoxItem}>
                  <div className={styles.recoBoxPriority} style={{
                    color: r.priority === 'high' ? 'var(--rose)' : r.priority === 'medium' ? 'var(--amber)' : 'var(--emerald)'
                  }}>{r.priority}</div>
                  <div className={styles.recoBoxTitle}>{r.title}</div>
                  <div className={styles.recoBoxDesc}>{r.description}</div>
                  {r.savings > 0 && (
                    <div className={styles.recoBoxSavings}>💰 Save ~${Math.round(r.savings)}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: Expenses */}
      {tab === 'expenses' && (
        <div className={styles.expensesTab}>
          <div className={styles.expensesHeader}>
            <h3 className={styles.sectionTitle}>{expenses.length} Expenses</h3>
            <div className={styles.expensesActions}>
              <button className="btn btn-ghost" style={{ fontSize: '0.8rem' }} onClick={() => setShowVoiceModal(true)}>
                <Mic size={14} /> Voice
              </button>
              <button className="btn btn-primary" style={{ fontSize: '0.8rem' }} onClick={() => setShowExpenseModal(true)}>
                <Plus size={14} /> Add Expense
              </button>
            </div>
          </div>
          {expenses.length === 0 ? (
            <div className={styles.emptyExpenses}>
              <DollarSign size={36} />
              <p>No expenses yet. Add your first expense!</p>
              <button className="btn btn-primary" onClick={() => setShowExpenseModal(true)}><Plus size={14} /> Add Expense</button>
            </div>
          ) : (
            <div className={styles.expenseList}>
              {expenses.map(e => (
                <div key={e._id} className={styles.expenseRow}>
                  <div className={styles.expenseCatIcon} style={{ background: `${CATEGORY_COLORS[e.category]}18` }}>
                    {CATEGORY_ICONS[e.category]}
                  </div>
                  <div className={styles.expenseInfo}>
                    <div className={styles.expenseTitle}>{e.title}</div>
                    <div className={styles.expenseMeta}>
                      <span>{format(new Date(e.date), 'MMM d')}</span>
                      <span className={styles.expenseCat}>{e.category}</span>
                      {e.isVoiceEntry && <span className={styles.voiceBadge}><Mic size={10} /> voice</span>}
                      {e.aiCategorized && <span className={styles.aiBadgeSmall}>AI</span>}
                    </div>
                  </div>
                  <div className={styles.expenseAmount}>${e.amount.toLocaleString()}</div>
                  <button className={styles.deleteExpenseBtn} onClick={() => handleDeleteExpense(e._id)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: Analytics */}
      {tab === 'analytics' && analytics && (
        <div className={styles.analyticsTab}>
          <div className={styles.analyticsGrid}>
            <div className="card">
              <h3 className={styles.sectionTitle}>Daily Spending</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={dailySpending} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2332" vertical={false} />
                  <XAxis dataKey="_id" tick={{ fill: '#545e74', fontSize: 10 }} axisLine={false} tickLine={false}
                    tickFormatter={v => v.slice(5)} />
                  <YAxis tick={{ fill: '#545e74', fontSize: 10 }} axisLine={false} tickLine={false}
                    tickFormatter={v => `$${v}`} />
                  <Tooltip contentStyle={{ background: '#181b22', border: '1px solid #1e2332', borderRadius: 10, fontSize: 12 }}
                    formatter={v => [`$${v}`, 'Spent']} />
                  <Bar dataKey="total" fill="#4f8ef7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <h3 className={styles.sectionTitle}>Cumulative Spend</h3>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={cumulativeSpending} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id="cumGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c97a" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c97a" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2332" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#545e74', fontSize: 10 }} axisLine={false} tickLine={false}
                    tickFormatter={v => format(new Date(v), 'MMM d')} />
                  <YAxis tick={{ fill: '#545e74', fontSize: 10 }} axisLine={false} tickLine={false}
                    tickFormatter={v => `$${v}`} />
                  <Tooltip contentStyle={{ background: '#181b22', border: '1px solid #1e2332', borderRadius: 10, fontSize: 12 }}
                    formatter={v => [`$${v}`, 'Cumulative']} />
                  <Area type="monotone" dataKey="cumulative" stroke="#22c97a" strokeWidth={2} fill="url(#cumGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {categoryBreakdown?.length > 0 && (
            <div className="card" style={{ marginTop: '1rem' }}>
              <h3 className={styles.sectionTitle} style={{ marginBottom: '1rem' }}>Category Breakdown</h3>
              <div className={styles.catGrid}>
                {categoryBreakdown.map(c => (
                  <div key={c._id} className={styles.catItem}>
                    <div className={styles.catIcon}>{CATEGORY_ICONS[c._id]}</div>
                    <div className={styles.catName}>{c._id}</div>
                    <div className={styles.catAmount}>${Math.round(c.total).toLocaleString()}</div>
                    <div className={styles.catCount}>{c.count} expenses</div>
                    <div className="progress-bar" style={{ marginTop: 6 }}>
                      <div className="progress-fill" style={{
                        width: `${Math.min(100, (c.total / trip.budget.total) * 100)}%`,
                        background: CATEGORY_COLORS[c._id]
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: Timeline */}
      {tab === 'timeline' && (
        <div className={styles.timelineTab}>
          <div className={styles.timelineHeader}>
            <h3 className={styles.sectionTitle}>Trip Timeline</h3>
          </div>
          {trip.timeline?.length > 0 ? (
            <div className={styles.timeline}>
              {trip.timeline.map((event, i) => (
                <div key={i} className={styles.timelineItem}>
                  <div className={styles.timelineDot} />
                  <div className={styles.timelineContent}>
                    <div className={styles.timelineDate}>{format(new Date(event.date), 'MMM d, yyyy')}</div>
                    <div className={styles.timelineTitle}>{event.title}</div>
                    {event.description && <div className={styles.timelineDesc}>{event.description}</div>}
                    {event.location && <div className={styles.timelineLoc}><Map size={11} /> {event.location}</div>}
                    {event.cost > 0 && <div className={styles.timelineCost}><DollarSign size={11} /> ${event.cost}</div>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.emptyExpenses}>
              <Clock size={32} />
              <p>No timeline events yet.</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Add your itinerary events to visualize your trip</p>
            </div>
          )}
        </div>
      )}

      {/* TAB: Weather */}
      {tab === 'weather' && (
        <div className={styles.weatherTab}>
          <h3 className={styles.sectionTitle} style={{ marginBottom: '1rem' }}>
            <Cloud size={16} /> Weather Forecast — {trip.destination.city}
            {weather?.isMock && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginLeft: 8 }}>(AI estimated)</span>}
          </h3>
          {weather?.forecast ? (
            <div className={styles.weatherGrid}>
              {weather.forecast.map((day, i) => (
                <div key={i} className={styles.weatherCard}>
                  <div className={styles.weatherDate}>{format(new Date(day.date), 'EEE, MMM d')}</div>
                  <div className={styles.weatherIcon}>{typeof day.icon === 'string' && day.icon.startsWith('http')
                    ? <img src={day.icon} alt={day.condition} width={40} />
                    : <span style={{ fontSize: '2rem' }}>{day.icon || '🌤️'}</span>}
                  </div>
                  <div className={styles.weatherTemp}>{day.temp}°C</div>
                  <div className={styles.weatherRange}>{day.tempMin}° / {day.tempMax}°</div>
                  <div className={styles.weatherDesc}>{day.description}</div>
                  <div className={styles.weatherHumidity}>💧 {day.humidity}%</div>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.emptyExpenses}><Cloud size={32} /><p>Loading weather data…</p></div>
          )}
        </div>
      )}

      {/* TAB: Docs */}
      {tab === 'docs' && (
        <div className={styles.docsTab}>
          <div className={styles.docsHeader}>
            <h3 className={styles.sectionTitle}>Documents</h3>
            <label className={`btn btn-primary ${styles.uploadBtn}`} style={{ fontSize: '0.8rem', cursor: 'pointer' }}>
              {uploadingDoc ? 'Uploading…' : <><Upload size={13} /> Upload</>}
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,.gif,.webp" onChange={handleUploadDoc} style={{ display: 'none' }} disabled={uploadingDoc} />
            </label>
          </div>
          {trip.documents?.length > 0 ? (
            <div className={styles.docsList}>
              {trip.documents.map(doc => (
                <div key={doc._id} className={styles.docItem}>
                  <FileText size={18} style={{ color: 'var(--accent)' }} />
                  <div className={styles.docInfo}>
                    <div className={styles.docName}>{doc.name}</div>
                    <div className={styles.docMeta}>{format(new Date(doc.uploadedAt), 'MMM d, yyyy')}</div>
                  </div>
                  <a href={doc.url} target="_blank" rel="noreferrer" className="btn btn-ghost" style={{ fontSize: '0.75rem', padding: '0.35rem 0.7rem' }}>View</a>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.emptyExpenses}>
              <FileText size={32} />
              <p>No documents uploaded.</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Upload passports, visas, hotel bookings, etc.</p>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {showEditModal && <TripModal trip={trip} onClose={() => setShowEditModal(false)} onCreated={(t) => { setTrip(t); setShowEditModal(false); }} />}
      {showExpenseModal && <ExpenseModal tripId={id} onClose={() => setShowExpenseModal(false)} onCreated={handleExpenseCreated} />}
      {showVoiceModal && <VoiceExpenseModal tripId={id} onClose={() => setShowVoiceModal(false)} onCreated={handleExpenseCreated} />}
    </div>
  );
}
