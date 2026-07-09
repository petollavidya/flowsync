import { useEffect, useRef, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import {
  Bell, BellOff,
  UserPlus, MessageSquare, AtSign, Clock, RefreshCw, Sparkles,
  CheckCheck,
} from 'lucide-react';
import { notificationApi } from '../../services/endpoints';

const TYPE_META = {
  TASK_ASSIGNED:      { icon: UserPlus,      label: 'Task Assigned',    color: '#6366f1' },
  COMMENT_ADDED:      { icon: MessageSquare, label: 'Comment',          color: '#3b82f6' },
  MENTION:            { icon: AtSign,        label: 'Mention',          color: '#818cf8' },
  DUE_DATE_REMINDER:  { icon: Clock,         label: 'Due Date',         color: '#f59e0b' },
  STATUS_CHANGE:      { icon: RefreshCw,     label: 'Status Change',    color: '#22c55e' },
  AI_SUGGESTION:      { icon: Sparkles,      label: 'AI Suggestion',    color: '#a78bfa' },
};

const dropdownVariants = {
  hidden: { opacity: 0, y: -8, scale: 0.96 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.18, ease: 'easeOut' } },
  exit:   { opacity: 0, y: -8, scale: 0.96, transition: { duration: 0.14 } },
};

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const intervalRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const data = await notificationApi.list();
      setNotifications(Array.isArray(data) ? data : []);
    } catch {
      // silently fail polling
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    intervalRef.current = setInterval(fetchNotifications, 30_000);
    return () => clearInterval(intervalRef.current);
  }, [fetchNotifications]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (id) => {
    try {
      await notificationApi.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {}
  };

  return (
    <div ref={ref} className="relative">
      {/* Bell button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative w-10 h-10 flex items-center justify-center rounded-xl transition-colors duration-200"
        style={{
          background: open ? 'rgba(99,102,241,0.18)' : 'transparent',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(99,102,241,0.12)')}
        onMouseLeave={(e) =>
          (e.currentTarget.style.background = open ? 'rgba(99,102,241,0.18)' : 'transparent')
        }
        aria-label="Notifications"
      >
        <Bell size={20} className="text-slate-300" />
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              key="badge"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute top-1.5 right-1.5 min-w-[16px] h-4 flex items-center justify-center rounded-full text-[10px] font-display font-bold text-white"
              style={{ background: '#ef4444', padding: '0 3px', lineHeight: 1 }}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="dropdown"
            variants={dropdownVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute right-0 mt-2 z-50 glass rounded-2xl overflow-hidden"
            style={{
              width: 360,
              maxHeight: 480,
              border: '1px solid rgba(99,102,241,0.25)',
              boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-4 py-3 flex-shrink-0"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
            >
              <div>
                <h3 className="text-sm font-display font-semibold text-white">Notifications</h3>
                {unreadCount > 0 && (
                  <p className="text-xs text-slate-500 font-body">{unreadCount} unread</p>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="flex items-center gap-1.5 text-xs font-body text-slate-400 hover:text-indigo-400 transition-colors"
                >
                  <CheckCheck size={13} />
                  Mark all read
                </button>
              )}
            </div>

            {/* List */}
            <div className="overflow-y-auto flex-1 py-1">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-12 px-6">
                  <BellOff size={32} className="text-slate-600" />
                  <p className="text-sm font-body text-slate-500 text-center">
                    You're all caught up
                  </p>
                </div>
              ) : (
                notifications.map((notif) => {
                  const meta = TYPE_META[notif.type] || TYPE_META.MENTION;
                  const Icon = meta.icon;
                  return (
                    <button
                      key={notif.id}
                      onClick={() => handleMarkRead(notif.id)}
                      className="w-full text-left flex items-start gap-3 px-4 py-3 transition-colors duration-150 group"
                      style={{
                        background: notif.read ? 'transparent' : 'rgba(99,102,241,0.07)',
                        borderLeft: notif.read ? '2px solid transparent' : `2px solid ${meta.color}`,
                      }}
                    >
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                        style={{ background: `${meta.color}22` }}
                      >
                        <Icon size={14} style={{ color: meta.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p
                          className="text-sm font-body leading-snug"
                          style={{ color: notif.read ? '#94a3b8' : '#e2e8f0' }}
                        >
                          {notif.message}
                        </p>
                        <p className="text-xs text-slate-600 mt-1">
                          {notif.createdAt
                            ? formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })
                            : ''}
                        </p>
                      </div>
                      {!notif.read && (
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                          style={{ background: meta.color }}
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
