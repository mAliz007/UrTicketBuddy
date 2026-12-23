# Realtime Gateway (`@urticketbuddy/realtime`)

Socket.io WebSocket gateway that bridges Redis Pub/Sub seat state updates to connected event rooms.

## Events

- **Client -> Server**: `room:join` and `room:leave` with `{ eventId: string }` (plus legacy `join-event`). Adds or removes the socket in room `event:{eventId}`.
- **Redis Pub/Sub Listener**: Subscribes to `seat.state` and `seat-updates:*` via `ioredis`.
- **Server -> Client**: Broadcasts `seat:state` (and legacy `seats-updated`) to room `event:{eventId}` with `{ eventId, seatId?, seatIds?, state, userId?, expiresAt? }`.

## Handshake & CORS

- **JWT Auth**: Verifies HMAC-SHA256 JWT tokens passed via `handshake.auth.token`, `Authorization: Bearer <token>`, or `handshake.query.token`.
- **Credentialed CORS**: Uses `SOCKET_CORS_OPTIONS` from [`../cors.config.ts`](../cors.config.ts) to validate `CORS_ORIGINS` (plus `localhost` / `127.0.0.1` outside `production`) and echo the requesting `Origin` with `credentials: true` instead of a wildcard `*`.
