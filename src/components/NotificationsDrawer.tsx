import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Bell, BellRing, Truck, Tag, Crown, CheckCheck } from 'lucide-react';
import { AppNotification } from '../types';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: AppNotification[];
  browserPushGranted: boolean;
  onRequestBrowserPush: () => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  notifications,
  browserPushGranted,
  onRequestBrowserPush,
  onMarkAllRead,
  onClose,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.button
            type="button"
            aria-label="Close notifications backdrop"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#1F1915]/45 backdrop-blur-xs"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 w-full max-w-md bg-[#FAF6F0] h-full flex flex-col shadow-2xl border-l border-[#E8DFD1]"
            role="dialog"
            aria-modal="true"
            aria-label="Push Notifications"
          >
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#EAE1D3]">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#1F1915]">
                Order & Deal Alerts
              </h2>
              <p className="text-xs text-[#63584E]">
                Real-time dispatch & daily kitchen drops
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="h-9 w-9 rounded-full bg-[#F3ECE1] flex items-center justify-center text-[#1F1915] hover:bg-[#E7DDD0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Browser Push Opt-In */}
        <div className="p-4 bg-white border-b border-[#EAE1D3] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BellRing className="h-4 w-4 text-[#EA580C] shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#1F1915]">Device Push Notifications</p>
              <p className="text-[11px] text-[#63584E]">
                {browserPushGranted
                  ? 'Enabled for instant order status alerts'
                  : 'Get alerted the second your rider dispatches'}
              </p>
            </div>
          </div>
          {!browserPushGranted ? (
            <button
              type="button"
              onClick={onRequestBrowserPush}
              className="rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold px-3.5 py-1.5 whitespace-nowrap"
            >
              Enable Push
            </button>
          ) : (
            <span className="text-xs font-bold text-[#15803D]">Active</span>
          )}
        </div>

        <div className="px-5 py-2.5 flex justify-end">
          {notifications.some((n) => !n.read) && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-6 space-y-3">
          {notifications.length === 0 ? (
            <div className="py-16 text-center">
              <Bell className="h-10 w-10 text-[#D6CBBC] mx-auto mb-3" />
              <p className="font-display text-sm font-bold text-[#1F1915]">No alerts yet</p>
              <p className="mt-1 text-xs text-[#63584E]">
                Order updates, Lilac bonus points, and daily deal alerts will appear here.
              </p>
            </div>
          ) : (
            notifications.map((n) => {
              const Icon = n.type === 'order' ? Truck : n.type === 'loyalty' ? Crown : Tag;
              const badgeColor =
                n.type === 'order'
                  ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                  : n.type === 'loyalty'
                    ? 'bg-[#F3E8FF] text-[#9333EA]'
                    : 'bg-[#EA580C]/10 text-[#EA580C]';
              return (
                <div
                  key={n.id}
                  className={`rounded-2xl p-4 border transition-colors ${
                    n.read ? 'bg-white/70 border-[#EAE1D3]' : 'bg-white border-[#1D4ED8]/40 shadow-xs'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${badgeColor}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#1F1915]">{n.title}</p>
                        {!n.read && (
                          <span className="text-[10px] font-bold text-[#EA580C]">NEW</span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#574D44] leading-relaxed">{n.body}</p>
                      <p className="mt-1.5 text-[10px] text-[#8C7F72]">
                        {new Date(n.createdAtMs).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
