const BASE = "http://localhost:8000";

// Fetch all users (with their roles)
export async function fetchUsers() {
  const res = await fetch(`${BASE}/users`);
  if (!res.ok) throw new Error("Failed to fetch users");
  return res.json();
}

// Fetch all roles
export async function fetchRoles() {
  const res = await fetch(`${BASE}/roles`);
  if (!res.ok) throw new Error("Failed to fetch roles");
  return res.json();
}

// Fetch notifications for a given user (newest first)
export async function fetchNotifications(userId) {
  const res = await fetch(`${BASE}/notifications/${userId}`);
  if (!res.ok) throw new Error("Failed to fetch notifications");
  return res.json();
}

// Create and dispatch a new notification
export async function sendNotification(payload) {
  const res = await fetch(`${BASE}/notifications`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to send notification");
  return res.json();
}

// Mark a notification recipient row as read
export async function markRead(recipientId) {
  const res = await fetch(`${BASE}/notifications/read/${recipientId}`, {
    method: "PATCH",
  });
  if (!res.ok) throw new Error("Failed to mark as read");
  return res.json();
}

// Mark a notification recipient row as unread
export async function markUnread(recipientId) {
  const res = await fetch(`${BASE}/notifications/unread/${recipientId}`, {
    method: "PATCH",
  });
  if (!res.ok) throw new Error("Failed to mark as unread");
  return res.json();
}
