"""Open WebSockets, grouped by the person they belong to."""

import logging
from collections import defaultdict
from collections.abc import Iterable

from fastapi import WebSocket

log = logging.getLogger("uvicorn.error")


class Hub:
    """A person can have several tabs open. Each one is its own socket."""

    def __init__(self) -> None:
        self._sockets: dict[int, set[WebSocket]] = defaultdict(set)

    def add(self, user_id: int, socket: WebSocket) -> None:
        self._sockets[user_id].add(socket)

    def remove(self, user_id: int, socket: WebSocket) -> None:
        self._sockets[user_id].discard(socket)
        if not self._sockets[user_id]:
            del self._sockets[user_id]

    async def send(self, user_ids: Iterable[int], event: dict) -> None:
        for user_id in user_ids:
            for socket in list(self._sockets.get(user_id, ())):
                try:
                    await socket.send_json(event)
                except Exception as error:  # the tab went away mid-send
                    log.info("Dropped a socket for user %s: %r", user_id, error)
                    self.remove(user_id, socket)


hub = Hub()
