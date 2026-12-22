import { useEffect, useEffectEvent, useState } from 'react'
import api, { IS_DEMO } from './api'

/**
 * Keeps one WebSocket open for a person and reconnects when it drops. In the
 * live demo there is no server, so it listens to this browser's other tabs.
 *
 * onEvent gets each message. onReconnect runs after a gap, so the caller can
 * reload whatever was missed. Returns false while the connection is down.
 */
export function useLive(userId, onEvent, onReconnect) {
  const [connected, setConnected] = useState(true)
  const handleEvent = useEffectEvent(onEvent)
  const handleReconnect = useEffectEvent(onReconnect)

  useEffect(() => {
    if (!userId) return
    if (IS_DEMO) return api.listen(handleEvent)

    let socket
    let timer
    let failures = 0
    let stopped = false

    function connect() {
      const scheme = location.protocol === 'https:' ? 'wss' : 'ws'
      socket = new WebSocket(`${scheme}://${location.host}/ws/${userId}`)
      socket.onopen = () => {
        if (stopped) return socket.close()
        if (failures > 0) handleReconnect()
        failures = 0
        setConnected(true)
      }
      socket.onmessage = (message) => {
        if (!stopped) handleEvent(JSON.parse(message.data))
      }
      socket.onclose = () => {
        if (stopped) return
        failures += 1
        setConnected(false)
        timer = setTimeout(connect, Math.min(1000 * 2 ** (failures - 1), 15_000))
      }
    }

    connect()
    return () => {
      stopped = true
      clearTimeout(timer)
      // Closing a socket that is still opening logs an error, so onopen does it.
      if (socket.readyState === WebSocket.OPEN) socket.close()
    }
  }, [userId])

  return connected
}
