import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  CheckCircle2, 
  FileText, 
  Ticket, 
  Info, 
  CheckCheck,
  Filter,
  Calendar
} from 'lucide-react';
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../api/notifications';
import Spinner from '../components/Spinner';
import { useToast } from '../components/Toast';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'unread' | 'queue_called' | 'booking_confirmed' | 'health_record_ready'
  const { showToast } = useToast();

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const data = await getNotifications();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch (err) {
      showToast('Failed to load notifications history.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      showToast('Failed to mark notification as read.', 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast('Failed to mark all notifications as read.', 'error');
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'queue_called':
        return <Bell className="w-5 h-5 text-amber-500" />;
      case 'booking_confirmed':
        return <Ticket className="w-5 h-5 text-emerald-500" />;
      case 'health_record_ready':
        return <FileText className="w-5 h-5 text-blue-500" />;
      default:
        return <Info className="w-5 h-5 text-purple-500" />;
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (filterType === 'unread') return !n.is_read;
    if (filterType !== 'all') return n.type === filterType;
    return true;
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 page-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D8E8E2] pb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-[#16302B] font-heading flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E8F6EF] text-[#0F8A5F] flex items-center justify-center border border-[#A9D8C7]">
              <Bell className="w-5 h-5 text-[#0F8A5F]" />
            </div>
            Notifications Center
          </h1>
          <p className="text-sm text-[#526B65] mt-1">
            Real-time updates on queue calls, booking confirmations, and health records.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#E8F6EF] text-[#08704C] hover:bg-[#D4EFE2] border border-[#A9D8C7] transition shadow-sm text-sm font-semibold self-start sm:self-auto"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All Read ({unreadCount})</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2.5">
        <button
          onClick={() => setFilterType('all')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-sm ${
            filterType === 'all'
              ? 'bg-[#0F8A5F] text-white shadow-sm'
              : 'bg-white border border-[#D8E8E2] text-[#526B65] hover:text-[#16302B] hover:border-[#A9D8C7]'
          }`}
        >
          All Notifications ({notifications.length})
        </button>
        <button
          onClick={() => setFilterType('unread')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-sm ${
            filterType === 'unread'
              ? 'bg-[#0F8A5F] text-white shadow-sm'
              : 'bg-white border border-[#D8E8E2] text-[#526B65] hover:text-[#16302B] hover:border-[#A9D8C7]'
          }`}
        >
          Unread ({unreadCount})
        </button>
        <button
          onClick={() => setFilterType('queue_called')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-sm ${
            filterType === 'queue_called'
              ? 'bg-[#0F8A5F] text-white shadow-sm'
              : 'bg-white border border-[#D8E8E2] text-[#526B65] hover:text-[#16302B] hover:border-[#A9D8C7]'
          }`}
        >
          Queue Calls
        </button>
        <button
          onClick={() => setFilterType('booking_confirmed')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-sm ${
            filterType === 'booking_confirmed'
              ? 'bg-[#0F8A5F] text-white shadow-sm'
              : 'bg-white border border-[#D8E8E2] text-[#526B65] hover:text-[#16302B] hover:border-[#A9D8C7]'
          }`}
        >
          Bookings
        </button>
        <button
          onClick={() => setFilterType('health_record_ready')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-sm ${
            filterType === 'health_record_ready'
              ? 'bg-[#0F8A5F] text-white shadow-sm'
              : 'bg-white border border-[#D8E8E2] text-[#526B65] hover:text-[#16302B] hover:border-[#A9D8C7]'
          }`}
        >
          Health Checkups
        </button>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-3xl border border-[#D8E8E2] shadow-sm divide-y divide-[#E8F2EE] overflow-hidden">
        {filteredNotifications.length === 0 ? (
          <div className="p-16 text-center text-[#526B65] space-y-4">
            <div className="w-16 h-16 bg-[#E8F6EF] rounded-2xl flex items-center justify-center mx-auto mb-2 border border-[#A9D8C7]">
               <Bell className="w-8 h-8 text-[#08704C]" />
            </div>
            <h3 className="text-xl font-bold text-[#16302B] font-heading">No notifications found</h3>
            <p className="text-sm text-[#526B65]">You're all caught up! Updates will appear here in real time.</p>
          </div>
        ) : (
          filteredNotifications.map((n) => (
            <div
              key={n.id}
              className={`p-6 sm:p-8 transition-colors flex flex-col sm:flex-row sm:items-start space-y-4 sm:space-y-0 sm:space-x-5 ${
                !n.is_read 
                  ? 'bg-[#F8FCFA] hover:bg-[#F0F8F4]' 
                  : 'hover:bg-[#F8FCFA]/60'
              }`}
            >
              <div className="p-3.5 rounded-2xl bg-white border border-[#D8E8E2] shadow-sm flex-shrink-0">
                {getNotificationIcon(n.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <h3 className={`text-base font-bold font-heading ${!n.is_read ? 'text-[#16302B]' : 'text-[#526B65]'}`}>
                      {n.title}
                    </h3>
                    <p className="text-sm text-[#526B65] mt-1.5 leading-relaxed">
                      {n.message}
                    </p>
                  </div>

                  {!n.is_read && (
                    <button
                      onClick={() => handleMarkRead(n.id)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-[#08704C] bg-white border border-[#A9D8C7] hover:bg-[#E8F6EF] rounded-xl flex-shrink-0 transition shadow-sm"
                    >
                      Mark as read
                    </button>
                  )}
                </div>

                <div className="flex items-center space-x-2 mt-3 text-xs font-medium text-[#526B65]/70">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{new Date(n.created_at).toLocaleString()}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
