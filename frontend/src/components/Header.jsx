import { useState, useRef, useEffect, useCallback } from "react";
import { markRead } from "../api/api";
import UserSwitcher from "./UserSwitcher";

function formatTime(iso) {
  const d = new Date(iso), now = new Date();
  const m = Math.floor((now - d) / 60000);
  if (m < 1)  return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function Header({ users, selectedUser, onSelect, unreadCount, notifications, onUpdate, feedRef }) {
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);

  useEffect(() => {
    if (!bellOpen) return;
    const handler = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) setBellOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [bellOpen]);

  const scrollToFeed = () => {
    setBellOpen(false);
    feedRef?.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleDropdownMarkRead = useCallback(async (recipientId) => {
    try {
      await markRead(recipientId);
      onUpdate(recipientId, true);
    } catch { /* ignore */ }
  }, [onUpdate]);

  const recentNotifs = notifications.slice(0, 5);

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-200 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center shadow-sm">
            <svg viewBox="0 0 20 20" fill="white" className="w-5 h-5">
              <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z"/>
            </svg>
          </div>
          <span className="text-lg font-bold text-gray-900 tracking-tight">Rolecall</span>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-4">
          <UserSwitcher users={users} selectedUser={selectedUser} onSelect={onSelect} />

          {/* Interactive Bell */}
          <div className="relative" ref={bellRef}>
            <button
              onClick={() => setBellOpen(!bellOpen)}
              className={`relative p-2.5 rounded-xl transition-colors ${bellOpen || unreadCount > 0 ? 'bg-blue-50 text-blue-600' : 'text-gray-500 hover:bg-gray-100'}`}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/>
              </svg>
              {unreadCount > 0 && (
                <span className="absolute 0 top-1 right-1 w-4 h-4 flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold border-2 border-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Dropdown */}
            {bellOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden origin-top-right transform transition-all">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/50">
                  <span className="text-sm font-semibold text-gray-900">Notifications</span>
                  {unreadCount > 0 && <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">{unreadCount} unread</span>}
                </div>
                
                {recentNotifs.length === 0 ? (
                  <div className="p-6 text-center text-sm text-gray-500">No notifications yet</div>
                ) : (
                  <ul className="max-h-[300px] overflow-y-auto">
                    {recentNotifs.map((n) => (
                      <li
                        key={n.recipient_id}
                        onClick={() => { if (!n.is_read) handleDropdownMarkRead(n.recipient_id); scrollToFeed(); }}
                        className={`flex gap-3 px-4 py-3 cursor-pointer border-b border-gray-50 hover:bg-gray-50 transition-colors ${n.is_read ? '' : 'bg-blue-50/30'}`}
                      >
                        <div className="mt-1.5 shrink-0">
                          <span className={`block w-2 h-2 rounded-full ${n.is_read ? 'bg-gray-300' : 'bg-blue-500'}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm truncate ${n.is_read ? 'text-gray-600 font-medium' : 'text-gray-900 font-semibold'}`}>{n.title}</p>
                          <p className="text-xs text-gray-500 truncate mt-0.5">{n.message}</p>
                          <p className="text-xs text-gray-400 mt-1">{formatTime(n.created_at)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <button onClick={scrollToFeed} className="w-full py-3 text-sm font-semibold text-blue-600 bg-gray-50 hover:bg-gray-100 transition-colors">
                  View all notifications ↓
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
