import { useEffect, useState, useCallback, useRef } from "react";
import { fetchUsers, fetchRoles, fetchNotifications } from "./api/api";
import { useWebSocket } from "./hooks/useWebSocket";
import Header from "./components/Header";
import AdminPanel from "./components/AdminPanel";
import NotificationFeed from "./components/NotificationFeed";

export default function App() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const feedRef = useRef(null);
  const { latestMessage } = useWebSocket(selectedUser?.id);

  useEffect(() => {
    if (!latestMessage) return;
    setNotifications((prev) => {
      if (prev.some((n) => n.recipient_id === latestMessage.recipient_id)) return prev;
      return [latestMessage, ...prev];
    });
  }, [latestMessage]);

  useEffect(() => {
    (async () => {
      try {
        const [u, r] = await Promise.all([fetchUsers(), fetchRoles()]);
        setUsers(u);
        setRoles(r);
        if (u.length > 0) setSelectedUser(u[0]);
      } catch {
        setError("Cannot reach backend. Please ensure the FastAPI server is running.");
      }
    })();
  }, []);

  useEffect(() => {
    if (!selectedUser) return;
    setLoading(true);
    setError(null);
    fetchNotifications(selectedUser.id)
      .then(setNotifications)
      .catch(() => setError("Failed to load notifications."))
      .finally(() => setLoading(false));
  }, [selectedUser]);

  const handleUpdate = useCallback((recipientId, isRead) => {
    setNotifications((prev) =>
      prev.map((n) => (n.recipient_id === recipientId ? { ...n, is_read: isRead } : n))
    );
  }, []);

  const handleNotificationSent = useCallback(() => {
    if (!selectedUser) return;
    fetchNotifications(selectedUser.id).then(setNotifications).catch(() => {});
  }, [selectedUser]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const isAdmin = selectedUser?.role?.name === "Admin";

  return (
    <div className="min-h-screen bg-[#f2f2f7]">
      <Header
        users={users}
        selectedUser={selectedUser}
        onSelect={setSelectedUser}
        unreadCount={unreadCount}
        notifications={notifications}
        onUpdate={handleUpdate}
        feedRef={feedRef}
      />

      <main className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-8 flex flex-col gap-6">
        {error && (
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-sm font-medium">
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 flex-shrink-0">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
            </svg>
            {error}
          </div>
        )}

        {isAdmin && <AdminPanel roles={roles} onSent={handleNotificationSent} />}

        <div ref={feedRef}>
          {loading ? (
            <div className="flex items-center justify-center py-20 text-gray-500">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Loading notifications...
            </div>
          ) : (
            <NotificationFeed notifications={notifications} onUpdate={handleUpdate} />
          )}
        </div>
      </main>
    </div>
  );
}
