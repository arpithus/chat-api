import type { Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";

type LiveSocket = WebSocket & { isAlive?: boolean };

export interface WebSocketOptions {
  /** How often to ping clients; a client that misses a pong is terminated. */
  heartbeatMs?: number;
}

/**
 * Attach the realtime layer to the shared HTTP server (same port as REST).
 *
 * Protocol (JSON messages):
 * - server -> client on connect: { type: "welcome", clients: number }
 * - client -> server: { type: "ping" }  =>  { type: "pong" }
 * - anything else (for now): { type: "error", error: string }
 *
 * Rooms, auth and presence land in the next steps of the roadmap.
 */
export function attachWebSocketServer(
  server: Server,
  { heartbeatMs = 30_000 }: WebSocketOptions = {},
): WebSocketServer {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (socket: LiveSocket) => {
    socket.isAlive = true;
    socket.on("pong", () => {
      socket.isAlive = true;
    });

    socket.send(JSON.stringify({ type: "welcome", clients: wss.clients.size }));

    socket.on("message", (data) => {
      let message: unknown;
      try {
        message = JSON.parse(data.toString());
      } catch {
        socket.send(JSON.stringify({ type: "error", error: "Invalid JSON" }));
        return;
      }
      if (
        typeof message === "object" &&
        message !== null &&
        (message as { type?: unknown }).type === "ping"
      ) {
        socket.send(JSON.stringify({ type: "pong" }));
      } else {
        socket.send(JSON.stringify({ type: "error", error: "Unknown message type" }));
      }
    });
  });

  // Heartbeat: TCP can leave half-open sockets behind when a client
  // vanishes without a close frame. Ping every interval; a socket that
  // did not pong since the last ping is terminated so presence/rooms
  // (next steps) never count ghosts.
  const heartbeat = setInterval(() => {
    for (const client of wss.clients as Set<LiveSocket>) {
      if (client.isAlive === false) {
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, heartbeatMs);
  heartbeat.unref();

  wss.on("close", () => clearInterval(heartbeat));

  return wss;
}
