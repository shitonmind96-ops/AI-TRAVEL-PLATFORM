import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { tripsAPI } from '../services/api';
import { Plus, Search, Map, Calendar, DollarSign, Users, Sparkles, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import { format, differenceInDays } from 'date-fns';
import TripModal from '../components/trips/TripModal';
import styles from './TripsPage.module.css';

const STATUS_FILTERS = ['all', 'planning', 'active', 'completed', 'cancelled'];

function TripCard({ trip, onClick }) {
  const pct = trip.budget?.total > 0 ? Math.min(100, (trip.totalSpent / trip.budget.total) * 100) : 0;
  const barColor = pct >= 90 ? 'var(--rose)' : pct >= 70 ? 'var(--amber)' : 'var(--emerald)';
  const duration = differenceInDays(new Date(trip.endDate), new Date(trip.startDate));

  return (
    <div className={styles.tripCard} onClick={onClick}>
      <div className={styles.tripCardTop}>
        <div className={styles.tripMeta}>
          <span className={`badge badge-${trip.status}`}>{trip.status}</span>
          {trip.collaborators?.length > 0 && (
            <span className={styles.collabBadge}><Users size={11} /> {trip.collaborators.length + 1}</span>
          )}
        </div>
        {trip.aiInsights?.riskScore > 0 && (
          <div className={styles.aiScore} title="AI Risk Score">
            <Sparkles size={11} />
            <span>{trip.aiInsights.riskScore}%</span>
          </div>
        )}
      </div>

      <h3 className={styles.tripTitle}>{trip.title}</h3>
      <div className={styles.tripDest}>
        <Map size={13} />
        {trip.destination?.city}, {trip.destination?.country}
      </div>

      <div className={styles.tripDates}>
        <Calendar size={12} />
        {format(new Date(trip.startDate), 'MMM d')} — {format(new Date(trip.endDate), 'MMM d, yyyy')}
        <span className={styles.duration}>· {duration}d</span>
      </div>

      <div className={styles.budgetSection}>
        <div className={styles.budgetRow}>
          <span className={styles.budgetSpent}>${trip.totalSpent?.toLocaleString() || 0} spent</span>
          <span className={styles.budgetTotal}>of ${trip.budget?.total?.toLocaleString()}</span>
        </div>
        <div className="progress-bar" style={{ marginTop: 6 }}>
          <div className="progress-fill" style={{ width: `${pct}%`, background: barColor }} />
        </div>
      </div>

      {trip.tags?.length > 0 && (
        <div className={styles.tags}>
          {trip.tags.slice(0, 3).map(tag => (
            <span key={tag} className={styles.tag}>#{tag}</span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TripsPage() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 1 });

  const fetchTrips = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page: 1, limit: 20 };
      if (search) params.search = search;
      if (statusFilter !== 'all') params.status = statusFilter;
      const res = await tripsAPI.getAll(params);
      setTrips(res.data.data);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed to load trips'); }
    finally { setLoading(false); }
  }, [search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(fetchTrips, search ? 400 : 0);
    return () => clearTimeout(t);
  }, [fetchTrips]);

  const handleCreated = (trip) => {
    setTrips(prev => [trip, ...prev]);
    setShowModal(false);
    toast.success('Trip created!');
    navigate(`/trips/${trip._id}`);
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>My Trips</h1>
          <p className={styles.subtitle}>{pagination.total} trip{pagination.total !== 1 ? 's' : ''} total</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} /> New Trip
        </button>
      </div>

      {/* Filters */}
      <div className={styles.filters}>
        <div className={styles.searchWrap}>
          <Search size={15} className={styles.searchIcon} />
          <input
            className={styles.searchInput}
            placeholder="Search trips, destinations…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className={styles.statusFilters}>
          {STATUS_FILTERS.map(s => (
            <button
              key={s}
              className={`${styles.filterBtn} ${statusFilter === s ? styles.filterActive : ''}`}
              onClick={() => setStatusFilter(s)}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className={styles.grid}>
          {[...Array(6)].map((_, i) => <div key={i} className={`skeleton ${styles.skeletonCard}`} />)}
        </div>
      ) : trips.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}><Map size={36} /></div>
          <h3>No trips found</h3>
          <p>{search ? 'Try a different search' : 'Create your first trip to get started'}</p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={15} /> Create Trip
          </button>
        </div>
      ) : (
        <div className={styles.grid}>
          {trips.map(trip => (
            <TripCard key={trip._id} trip={trip} onClick={() => navigate(`/trips/${trip._id}`)} />
          ))}
        </div>
      )}

      {showModal && (
        <TripModal onClose={() => setShowModal(false)} onCreated={handleCreated} />
      )}
    </div>
  );
}
