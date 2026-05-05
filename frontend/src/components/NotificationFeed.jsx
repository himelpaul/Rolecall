import { useState, useMemo } from "react";
import { markRead, markUnread } from "../api/api";

function formatTime(iso) {
  const d = new Date(iso), now = new Date();
  const m = Math.floor((now - d) / 60000);
  if (m < 1)  return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const dy = Math.floor(h / 24);
  if (dy < 7) return `${dy}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function NotificationFeed({ notifications, onUpdate }) {
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notifications;
    return notifications.filter(n => n.title.toLowerCase().includes(q) || n.message.toLowerCase().includes(q));
  }, [notifications, search]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const doMarkRead = async (recipientId) => {
    setLoadingId(recipientId);
    try { await markRead(recipientId); onUpdate(recipientId, true); } catch {} finally { setLoadingId(null); }
  };

  const doMarkUnread = async (e, recipientId) => {
    e.stopPropagation();
    setLoadingId(recipientId);
    try { await markUnread(recipientId); onUpdate(recipientId, false); } catch {} finally { setLoadingId(null); }
  };

  return (
    <section className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 border-b border-gray-100 bg-gray-50/50">
        <div className="flex items-center gap-3">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-gray-400"><path d="M3 8h14M3 12h14M3 16h6" /></svg>
          <h2 className="text-sm font-semibold text-gray-900">Notifications Feed</h2>
          <span className="px-2.5 py-0.5 rounded-full bg-gray-200 text-gray-700 text-xs font-bold">{notifications.length}</span>
          {unreadCount > 0 && <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">{unreadCount} new</span>}
        </div>

        <div className="relative w-full sm:w-64">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"><circle cx="9" cy="9" r="6"/><path d="M15 15l-3.5-3.5"/></svg>
          <input type="search" placeholder="Search notifications..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full bg-white border border-gray-200 text-gray-900 text-sm rounded-xl pl-9 pr-4 py-2 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm" />
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
          <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mb-4">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" className="w-8 h-8 text-gray-400"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"/></svg>
          </div>
          <p className="text-gray-900 font-semibold">{search ? "No matches found" : "You're all caught up!"}</p>
          <p className="text-gray-500 text-sm mt-1">{search ? "Try adjusting your search terms." : "You have no notifications yet."}</p>
          {search && <button onClick={() => setSearch("")} className="mt-4 text-sm font-semibold text-blue-600 hover:text-blue-700">Clear search</button>}
        </div>
      ) : (
        <ul className="divide-y divide-gray-100">
          {filtered.map((n) => (
            <li
              key={n.recipient_id}
              onClick={() => !n.is_read && !loadingId && doMarkRead(n.recipient_id)}
              className={`flex gap-4 p-5 transition-all ${n.is_read ? 'bg-white hover:bg-gray-50' : 'bg-blue-50/40 cursor-pointer'} ${loadingId === n.recipient_id ? 'opacity-50' : ''}`}
            >
              <div className="mt-1.5 shrink-0">
                <span className={`block w-2.5 h-2.5 rounded-full ${n.is_read ? 'bg-gray-300' : 'bg-blue-600 ring-4 ring-blue-100'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-1.5">
                  <h3 className={`text-base font-semibold ${n.is_read ? 'text-gray-700' : 'text-gray-900'}`}>{n.title}</h3>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${n.is_read ? 'bg-gray-100 text-gray-500' : 'bg-blue-600 text-white shadow-sm'}`}>{n.is_read ? 'Read' : 'New'}</span>
                    <time className="text-xs text-gray-400 font-medium">{formatTime(n.created_at)}</time>
                  </div>
                </div>
                <p className={`text-sm leading-relaxed mb-4 ${n.is_read ? 'text-gray-500' : 'text-gray-700'}`}>{n.message}</p>
                
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-50 border border-gray-200 text-gray-600 text-xs font-medium">
                    {n.target === "all" ? <span>📣 All users</span> : <span>🎯 Role-based</span>}
                  </span>
                  
                  {n.is_read && (
                    <button
                      onClick={(e) => doMarkUnread(e, n.recipient_id)}
                      disabled={loadingId === n.recipient_id}
                      className="text-xs font-semibold text-gray-500 hover:text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                    >
                      Mark as unread
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
