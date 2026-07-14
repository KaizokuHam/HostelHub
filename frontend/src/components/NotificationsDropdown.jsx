import { useState, useEffect, useRef } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function NotificationsDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications?limit=10');
      setNotifications(res || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000); // Poll every minute
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id, e) => {
    e.stopPropagation();
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      toast.error('Failed to mark as read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All marked as read');
    } catch (err) {
      toast.error('Failed to mark all as read');
    }
  };

  const formatTimeAgo = (dateStr) => {
    const date = new Date(dateStr);
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + "y ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + "mo ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m ago";
    return "just now";
  };

  return (
    <div className="notifications-container" ref={dropdownRef} style={{ position: 'relative' }}>
      <button 
        className="btn btn-ghost btn-icon" 
        onClick={() => setIsOpen(!isOpen)}
        style={{ position: 'relative', fontSize: '1.2rem' }}
        title="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: '0', right: '0',
            backgroundColor: 'var(--danger)', color: 'white',
            borderRadius: '50%', padding: '0.1rem 0.4rem',
            fontSize: '0.65rem', fontWeight: 'bold'
          }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="card" style={{
          position: 'absolute', top: '100%', right: '0',
          width: '320px', maxHeight: '400px', overflowY: 'auto',
          marginTop: '0.5rem', zIndex: 1000, padding: 0,
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ margin: 0, fontSize: '1rem' }}>Notifications</h3>
            {unreadCount > 0 && (
              <button className="btn btn-ghost" style={{ fontSize: '0.8rem', padding: '0.2rem 0.5rem' }} onClick={handleMarkAllRead}>
                Mark all read
              </button>
            )}
          </div>
          
          {notifications.length === 0 ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              No notifications yet.
            </div>
          ) : (
            <div>
              {notifications.map(notif => (
                <div key={notif.id} style={{
                  padding: '1rem',
                  borderBottom: '1px solid var(--border)',
                  backgroundColor: notif.isRead ? 'var(--bg)' : 'var(--surface-light)',
                  display: 'flex', gap: '0.75rem', alignItems: 'flex-start'
                }}>
                  <div style={{ fontSize: '1.2rem' }}>
                    {notif.type === 'PAYMENT' ? '💰' : notif.type === 'FEE' ? '📝' : notif.type === 'SYSTEM' ? '⚙️' : '🔔'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text)', marginBottom: '0.25rem' }}>{notif.message}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatTimeAgo(notif.createdAt)}</div>
                  </div>
                  {!notif.isRead && (
                    <button className="btn btn-ghost btn-icon" style={{ padding: '0.2rem' }} onClick={(e) => handleMarkAsRead(notif.id, e)} title="Mark as read">
                      ✓
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          <div style={{ padding: '0.75rem', textAlign: 'center', borderTop: '1px solid var(--border)', backgroundColor: 'var(--bg-secondary)', fontSize: '0.85rem' }}>
            <a href="#" style={{ color: 'var(--primary)', textDecoration: 'none' }}>View all</a>
          </div>
        </div>
      )}
    </div>
  );
}
