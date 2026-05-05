import { useEffect, useRef, useState } from "react";

const WS_BASE = "ws://localhost:8000/ws";

/**
 * Custom hook that manages a WebSocket connection for a given userId.
 * Reconnects automatically when userId changes.
 * Returns the latest raw message object received from the server.
 */
export function useWebSocket(userId) {
  const [latestMessage, setLatestMessage] = useState(null);
  const wsRef = useRef(null);

  useEffect(() => {
    if (!userId) return;

    // Close any existing connection before opening a new one
    if (wsRef.current) {
      wsRef.current.close();
    }

    const ws = new WebSocket(`${WS_BASE}/${userId}`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log(`WebSocket connected for user ${userId}`);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setLatestMessage(data);
      } catch (e) {
        console.error("Invalid WS message:", e);
      }
    };

    ws.onerror = (err) => {
      console.error("WebSocket error:", err);
    };

    // Cleanup: close socket when userId changes or component unmounts
    return () => {
      ws.close();
    };
  }, [userId]);

  return { latestMessage };
}
