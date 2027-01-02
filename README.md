# chat-api

Realtime chat API — phase 3 (Days 26–45) of my 100 Days of GitHub backend
track (TypeScript + Node.js/Express, 30 min/day).

## Roadmap

- [x] Day 26: scaffold — Express + TypeScript (ESM), env validation (Zod),
      `/health`, JSON 404, shared HTTP server ready for WebSocket upgrades
- [x] Day 27: WebSocket server (`ws`, `/ws`) with connection lifecycle,
      welcome/ping-pong JSON protocol and heartbeat (missed pong => terminate)
- [x] Day 28: rooms — join/leave, room-scoped broadcast (sender must have
      joined, text capped at 2000 chars), cleanup on socket close, unit tests
- [ ] Auth on socket connect (JWT from phase 2 patterns)
- [ ] Message history (PostgreSQL + Drizzle) with pagination
- [ ] Presence (online/offline) and typing indicators
- [ ] Redis pub/sub so broadcasts work across instances
- [ ] Redis caching for room/member lookups
- [ ] Rate limiting per socket and per IP
- [ ] Background jobs (message fan-out, cleanup) with a queue
- [ ] Tests (Vitest) for protocol handlers
- [ ] README API/protocol reference + architecture notes

## Run

```sh
npm install
cp .env.example .env
npm run dev
curl http://localhost:3000/health
```
