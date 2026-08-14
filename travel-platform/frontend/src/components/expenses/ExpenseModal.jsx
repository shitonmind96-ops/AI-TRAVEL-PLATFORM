import React, { useState } from 'react';
import { expensesAPI } from '../../services/api';
import { X, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import styles from '../trips/TripModal.module.css';

const CATEGORIES = ['accommodation', 'transport', 'food', 'activities', 'shopping', 'other'];

export default function ExpenseModal({ tripId, onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '', amount: '', category: 'food',
    date: new Date().toISOString().split('T')[0], notes: ''
  });
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.amount) return toast.error('Title and amount are required');
    if (parseFloat(form.amount) <= 0) return toast.error('Amount must be positive');
    setLoading(true);
    try {
      const res = await expensesAPI.create({
        trip: tripId, title: form.title,
        amount: parseFloat(form.amount),
        category: form.category, date: form.date, notes: form.notes
      });
      onCreated(res.data.data);
      toast.success('Expense added!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add expense');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2 className={styles.title}>Add Expense</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label>Description *</label>
            <input placeholder="e.g., Dinner at restaurant" value={form.title} onChange={e => set('title', e.target.value)} required />
          </div>
          <div className={styles.row}>
            <div className={styles.field}>
              <label><DollarSign size={12} /> Amount *</label>
              <input type="number" min="0.01" step="0.01" placeholder="0.00" value={form.amount} onChange={e => set('amount', e.target.value)} required />
            </div>
            <div className={styles.field}>
              <label>Date</label>
              <input type="date" value={form.date} onChange={e => set('date', e.target.value)} />
            </div>
          </div>
          <div className={styles.field}>
            <label>Category</label>
            <select value={form.category} onChange={e => set('category', e.target.value)}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
            </select>
          </div>
          <div className={styles.field}>
            <label>Notes (optional)</label>
            <textarea placeholder="Any additional notes…" value={form.notes} onChange={e => set('notes', e.target.value)} rows={2} />
          </div>
          <div className={styles.actions}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving…' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
