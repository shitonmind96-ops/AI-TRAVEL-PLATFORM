import React, { useState } from 'react';
import { tripsAPI } from '../../services/api';
import { X, MapPin, Calendar, DollarSign, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import styles from './TripModal.module.css';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'INR', 'SGD', 'THB'];

export default function TripModal({ onClose, onCreated, trip }) {
  const isEdit = !!trip;
  const [form, setForm] = useState({
    title: trip?.title || '',
    description: trip?.description || '',
    city: trip?.destination?.city || '',
    country: trip?.destination?.country || '',
    startDate: trip?.startDate ? trip.startDate.split('T')[0] : '',
    endDate: trip?.endDate ? trip.endDate.split('T')[0] : '',
    budget: trip?.budget?.total || '',
    currency: trip?.budget?.currency || 'USD',
    tags: trip?.tags?.join(', ') || '',
    status: trip?.status || 'planning'
  });
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.city || !form.country || !form.startDate || !form.endDate || !form.budget) {
      return toast.error('Please fill in all required fields');
    }
    if (new Date(form.endDate) <= new Date(form.startDate)) {
      return toast.error('End date must be after start date');
    }
    if (parseFloat(form.budget) <= 0) return toast.error('Budget must be greater than 0');

    const payload = {
      title: form.title,
      description: form.description,
      destination: { city: form.city, country: form.country },
      startDate: form.startDate,
      endDate: form.endDate,
      budget: { total: parseFloat(form.budget), currency: form.currency },
      tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      status: form.status
    };

    setLoading(true);
    try {
      let res;
      if (isEdit) {
        res = await tripsAPI.update(trip._id, payload);
        onCreated(res.data.data);
        toast.success('Trip updated!');
      } else {
        res = await tripsAPI.create(payload);
        onCreated(res.data.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save trip');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2 className={styles.title}>{isEdit ? 'Edit Trip' : 'Create New Trip'}</h2>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label>Trip Title *</label>
            <input placeholder="e.g., Tokyo Cherry Blossom 2025" value={form.title} onChange={e => set('title', e.target.value)} required />
          </div>

          <div className={styles.field}>
            <label>Description</label>
            <textarea placeholder="What's this trip about?" value={form.description} onChange={e => set('description', e.target.value)} rows={2} />
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label><MapPin size={12} /> City *</label>
              <input placeholder="Tokyo" value={form.city} onChange={e => set('city', e.target.value)} required />
            </div>
            <div className={styles.field}>
              <label>Country *</label>
              <input placeholder="Japan" value={form.country} onChange={e => set('country', e.target.value)} required />
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label><Calendar size={12} /> Start Date *</label>
              <input type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)} required />
            </div>
            <div className={styles.field}>
              <label>End Date *</label>
              <input type="date" value={form.endDate} min={form.startDate} onChange={e => set('endDate', e.target.value)} required />
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field} style={{ flex: 2 }}>
              <label><DollarSign size={12} /> Total Budget *</label>
              <input type="number" min="1" step="0.01" placeholder="2500" value={form.budget} onChange={e => set('budget', e.target.value)} required />
            </div>
            <div className={styles.field}>
              <label>Currency</label>
              <select value={form.currency} onChange={e => set('currency', e.target.value)}>
                {CURRENCIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {isEdit && (
            <div className={styles.field}>
              <label>Status</label>
              <select value={form.status} onChange={e => set('status', e.target.value)}>
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          )}

          <div className={styles.field}>
            <label><Tag size={12} /> Tags (comma separated)</label>
            <input placeholder="backpacking, beach, culture" value={form.tags} onChange={e => set('tags', e.target.value)} />
          </div>

          <div className={styles.actions}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Trip'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
