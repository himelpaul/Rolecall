import { useState } from "react";
import { markRead, markUnread } from "../api/api";

// Format ISO timestamp to a readable relative or absolute string
function formatTime(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/**
 * NotificationList — Displays all notifications for the current user.
 * Supports search filtering, mark-as-read, and mark-as-unread.
 */
export default function NotificationList({ notifications, onUpdate }) {
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState(null);

  // Filter notifications by title or message
  const filtered = notifications.filter((n) => {
    const q = search.toLowerCase();
    return n.title.toLowerCase().includes(q) || n.message.toLowerCase().includes(q);
  });

  const handleMarkRead = async (recipientId) => {
    setLoadingId(recipientId);
    try {
      await markRead(recipientId);
      onUpdate(recipientId, true);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingId(null);
    }
  };

  const handleMarkUnread = async (e, recipientId) => {
    e.stopPropagation(); // prevent card click from firing
    setLoadingId(recipientId);
    try {
      await markUnread(recipientId);
      onUpdate(recipientId, false);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="notification-section">
      {/* Header with search */}
      <div className="notification-header">
        <h2 className="section-title" style={{ margin: 0 }}>
          <span className="icon">🗂</span> Notifications
          <span className="notif-count">{notifications.length}</span>
        </h2>
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            id="notification-search"
            className="search-input"
            type="text"
            placeholder="Search notifications..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Notification cards */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📭</span>
          <p>{search ? "No results match your search." : "No notifications yet."}</p>
        </div>
      ) : (
        <ul className="notification-list">
          {filtered.map((n) => (
            <li
              key={n.recipient_id}
              className={`notif-card ${n.is_read ? "is-read" : "is-unread"}`}
              onClick={() => !n.is_read && handleMarkRead(n.recipient_id)}
              title={n.is_read ? "" : "Click to mark as read"}
            >
              <div className="notif-card-left">
                <span className={`notif-dot ${n.is_read ? "dot-read" : "dot-unread"}`} />
              </div>
              <div className="notif-card-body">
                <div className="notif-card-top">
                  <span className="notif-title">{n.title}</span>
                  <div className="notif-meta">
                    <span className={`status-badge ${n.is_read ? "badge-read" : "badge-unread"}`}>
                      {n.is_read ? "Read" : "New"}
                    </span>
                    <span className="notif-time">{formatTime(n.created_at)}</span>
                  </div>
                </div>
                <p className="notif-message">{n.message}</p>
                <div className="notif-actions">
                  <span className="notif-target-label">
                    {n.target === "all" ? "📣 All users" : "🎯 Role-based"}
                  </span>
                  {n.is_read && (
                    <button
                      className="btn-ghost"
                      onClick={(e) => handleMarkUnread(e, n.recipient_id)}
                      disabled={loadingId === n.recipient_id}
                      id={`mark-unread-${n.recipient_id}`}
                    >
                      Mark as Unread
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
