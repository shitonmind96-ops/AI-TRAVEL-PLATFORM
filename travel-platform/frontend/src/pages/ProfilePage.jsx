import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { authAPI, notificationsAPI } from '../services/api';
import { Bell, User, Lock, Trash2, CheckCheck, Settings } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import styles from './ProfilePage.module.css';

function NotifItem({ n, onRead, onDelete }) {
  const typeColors = {
    budget_alert: 'var(--rose)', trip_reminder: 'var(--accent)',
    expense_added: 'var(--emerald)', collaborator_joined: 'var(--violet)',
    ai_insight: 'var(--accent)', weather_alert: 'var(--amber)', system: 'var(--text-muted)'
  };
  return (
    <div className={`${styles.notifItem} ${!n.isRead ? styles.notifUnread : ''}`}>
      <div className={styles.notifDot} style={{ background: !n.isRead ? typeColors[n.type] : 'transparent', border: !n.isRead ? 'none' : '1px solid var(--border)' }} />
      <div className={styles.notifBody}>
        <div className={styles.notifTitle}>{n.title}</div>
        <div className={styles.notifMsg}>{n.message}</div>
        <div className={styles.notifTime}>{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</div>
      </div>
      <div className={styles.notifActions}>
        {!n.isRead && <button className={styles.notifActionBtn} onClick={() => onRead(n._id)} title="Mark read"><CheckCheck size={13} /></button>}
        <button className={styles.notifActionBtn} onClick={() => onDelete(n._id)} title="Delete"><Trash2 size={13} /></button>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [tab, setTab] = useState('notifications');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profile, setProfile] = useState({ name: user?.name || '', currency: user?.currency || 'USD' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (tab === 'notifications') {
      notificationsAPI.getAll({ limit: 30 }).then(r => {
        setNotifications(r.data.data || []);
        setUnreadCount(r.data.unreadCount || 0);
      }).catch(() => {});
    }
  }, [tab]);

  const markRead = async (id) => {
    await notificationsAPI.markRead(id);
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const deleteNotif = async (id) => {
    await notificationsAPI.delete(id);
    setNotifications(prev => prev.filter(n => n._id !== id));
  };

  const markAllRead = async () => {
    await notificationsAPI.markAllRead();
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
    toast.success('All marked as read');
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authAPI.updateProfile({ name: profile.name, currency: profile.currency });
      updateUser(res.data.user);
      toast.success('Profile updated!');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to update'); }
    finally { setSaving(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirm) return toast.error('Passwords do not match');
    if (passwords.newPassword.length < 6) return toast.error('Password must be at least 6 characters');
    setSaving(true);
    try {
      await authAPI.changePassword({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword });
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed!');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to change password'); }
    finally { setSaving(false); }
  };

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.avatar}>{initials}</div>
        <div>
          <h1 className={styles.name}>{user?.name}</h1>
          <p className={styles.email}>{user?.email}</p>
        </div>
      </div>

      <div className={styles.tabs}>
        {['notifications', 'profile', 'security'].map(t => (
          <button key={t} className={`${styles.tabBtn} ${tab === t ? styles.tabActive : ''}`} onClick={() => setTab(t)}>
            {t === 'notifications' && <Bell size={14} />}
            {t === 'profile' && <User size={14} />}
            {t === 'security' && <Lock size={14} />}
            {t.charAt(0).toUpperCase() + t.slice(1)}
            {t === 'notifications' && unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
          </button>
        ))}
      </div>

      {tab === 'notifications' && (
        <div className={styles.notifSection}>
          <div className={styles.notifHeader}>
            <h3 className={styles.sectionTitle}>Notifications</h3>
            {unreadCount > 0 && (
              <button className={styles.markAllBtn} onClick={markAllRead}>
                <CheckCheck size={13} /> Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <div className={styles.empty}><Bell size={28} /><p>No notifications</p></div>
          ) : (
            <div className={styles.notifList}>
              {notifications.map(n => (
                <NotifItem key={n._id} n={n} onRead={markRead} onDelete={deleteNotif} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <div className={`card ${styles.formCard}`}>
          <h3 className={styles.sectionTitle}><User size={15} /> Profile Settings</h3>
          <form onSubmit={handleUpdateProfile} className={styles.form}>
            <div className={styles.field}>
              <label>Full Name</label>
              <input value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className={styles.field}>
              <label>Email</label>
              <input value={user?.email} disabled style={{ opacity: 0.5 }} />
            </div>
            <div className={styles.field}>
              <label>Default Currency</label>
              <select value={profile.currency} onChange={e => setProfile(p => ({ ...p, currency: e.target.value }))}>
                {['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'INR'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
          </form>
        </div>
      )}

      {tab === 'security' && (
        <div className={`card ${styles.formCard}`}>
          <h3 className={styles.sectionTitle}><Lock size={15} /> Change Password</h3>
          <form onSubmit={handleChangePassword} className={styles.form}>
            <div className={styles.field}>
              <label>Current Password</label>
              <input type="password" value={passwords.currentPassword} onChange={e => setPasswords(p => ({ ...p, currentPassword: e.target.value }))} />
            </div>
            <div className={styles.field}>
              <label>New Password</label>
              <input type="password" value={passwords.newPassword} onChange={e => setPasswords(p => ({ ...p, newPassword: e.target.value }))} />
            </div>
            <div className={styles.field}>
              <label>Confirm New Password</label>
              <input type="password" value={passwords.confirm} onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Changing…' : 'Change Password'}</button>
          </form>
        </div>
      )}
    </div>
  );
}
