import React, { useState, useEffect, useCallback } from 'react';
import { expensesAPI, tripsAPI } from '../services/api';
import { DollarSign, Filter, Plus, Search, Mic, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import ExpenseModal from '../components/expenses/ExpenseModal';
import VoiceExpenseModal from '../components/expenses/VoiceExpenseModal';
import styles from './ExpensesPage.module.css';

const CATEGORIES = ['all', 'accommodation', 'transport', 'food', 'activities', 'shopping', 'other'];
const CAT_ICONS = { accommodation:'🏨', transport:'✈️', food:'🍽️', activities:'🎭', shopping:'🛍️', other:'📦' };
const CAT_COLORS = { accommodation:'#4f8ef7', transport:'#22c97a', food:'#f5a623', activities:'#a78bfa', shopping:'#f25757', other:'#545e74' };

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [tripFilter, setTripFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedTrip, setSelectedTrip] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    tripsAPI.getAll({ limit: 50 }).then(r => setTrips(r.data.data || [])).catch(() => {});
  }, []);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (category !== 'all') params.category = category;
      if (tripFilter) params.tripId = tripFilter;
      const res = await expensesAPI.getAll(params);
      let data = res.data.data || [];
      if (search) data = data.filter(e => e.title.toLowerCase().includes(search.toLowerCase()));
      setExpenses(data);
      setTotal(data.reduce((s, e) => s + e.amount, 0));
    } catch { toast.error('Failed to load expenses'); }
    finally { setLoading(false); }
  }, [category, tripFilter, search]);

  useEffect(() => {
    const t = setTimeout(fetchExpenses, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [fetchExpenses]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await expensesAPI.delete(id);
      setExpenses(prev => prev.filter(e => e._id !== id));
      toast.success('Deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const handleCreated = (expense) => {
    setExpenses(prev => [expense, ...prev]);
    setShowAddModal(false);
    setShowVoiceModal(false);
    toast.success('Expense logged!');
  };

  const activeTrip = trips.find(t => t.status === 'active') || trips[0];

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>All Expenses</h1>
          <p className={styles.subtitle}>
            {expenses.length} expenses · Total: <strong>${total.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
          </p>
        </div>
        <div className={styles.headerActions}>
          <button className="btn btn-ghost" onClick={() => setShowVoiceModal(true)} style={{ fontSize: '0.85rem' }}>
            <Mic size={15} /> Voice
          </button>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)} style={{ fontSize: '0.85rem' }}>
            <Plus size={15} /> Add
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className={styles.filters}>
        <div className={styles.searchWrap}>
          <Search size={14} className={styles.searchIcon} />
          <input placeholder="Search expenses…" value={search} onChange={e => setSearch(e.target.value)} className={styles.searchInput} />
        </div>
        <select value={tripFilter} onChange={e => setTripFilter(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="">All Trips</option>
          {trips.map(t => <option key={t._id} value={t._id}>{t.title}</option>)}
        </select>
        <div className={styles.catFilters}>
          {CATEGORIES.map(c => (
            <button key={c} className={`${styles.catBtn} ${category === c ? styles.catActive : ''}`}
              onClick={() => setCategory(c)}>
              {c !== 'all' && CAT_ICONS[c]} {c.charAt(0).toUpperCase() + c.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className={styles.loadingList}>
          {[...Array(8)].map((_, i) => <div key={i} className={`skeleton ${styles.skelRow}`} />)}
        </div>
      ) : expenses.length === 0 ? (
        <div className={styles.empty}>
          <DollarSign size={36} />
          <h3>No expenses found</h3>
          <p>Start tracking your spending by adding your first expense</p>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}><Plus size={14} /> Add Expense</button>
        </div>
      ) : (
        <div className={styles.expenseTable}>
          <div className={styles.tableHeader}>
            <span>Description</span>
            <span>Category</span>
            <span>Trip</span>
            <span>Date</span>
            <span>Amount</span>
            <span />
          </div>
          {expenses.map(e => (
            <div key={e._id} className={styles.tableRow}>
              <div className={styles.expTitle}>
                <span className={styles.catDot} style={{ background: CAT_COLORS[e.category] }} />
                {e.title}
                {e.isVoiceEntry && <span className={styles.voicePill}><Mic size={9} /> voice</span>}
              </div>
              <span className={styles.expCat}>{CAT_ICONS[e.category]} {e.category}</span>
              <span className={styles.expTrip}>{e.trip?.title || '—'}</span>
              <span className={styles.expDate}>{format(new Date(e.date), 'MMM d, yyyy')}</span>
              <span className={styles.expAmount}>${e.amount.toLocaleString('en', { minimumFractionDigits: 2 })}</span>
              <button className={styles.delBtn} onClick={() => handleDelete(e._id)}><Trash2 size={13} /></button>
            </div>
          ))}
        </div>
      )}

      {showAddModal && activeTrip && (
        <ExpenseModal tripId={activeTrip._id} onClose={() => setShowAddModal(false)} onCreated={handleCreated} />
      )}
      {showAddModal && !activeTrip && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card" style={{ maxWidth: 360, padding: '2rem', textAlign: 'center' }}>
            <p>Create a trip first before adding expenses.</p>
            <button className="btn btn-ghost" style={{ marginTop: '1rem' }} onClick={() => setShowAddModal(false)}>Close</button>
          </div>
        </div>
      )}
      {showVoiceModal && activeTrip && (
        <VoiceExpenseModal tripId={activeTrip._id} onClose={() => setShowVoiceModal(false)} onCreated={handleCreated} />
      )}
    </div>
  );
}
