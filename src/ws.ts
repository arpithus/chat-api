import type { Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { RoomRegistry, isValidRoomName } from "./rooms.js";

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
 * - { type: "join", room }  =>  { type: "joined", room, members }
 * - { type: "leave", room }  =>  { type: "left", room }
 * - { type: "message", room, text }  =>  broadcast to the room's other
 *   members as { type: "message", room, text }; sender must have joined
 * - anything else: { type: "error", error: string }
 *
 * Auth and presence land in the next steps of the roadmap.
 */
export function attachWebSocketServer(
  server: Server,
  { heartbeatMs = 30_000 }: WebSocketOptions = {},
): WebSocketServer {
  const wss = new WebSocketServer({ server, path: "/ws" });
  const rooms = new RoomRegistry<LiveSocket>();

  wss.on("connection", (socket: LiveSocket) => {
    socket.isAlive = true;
    socket.on("pong", () => {
      socket.isAlive = true;
    });

    socket.send(JSON.stringify({ type: "welcome", clients: wss.clients.size }));

    socket.on("close", () => rooms.leaveAll(socket));

    socket.on("message", (data) => {
      let message: unknown;
      try {
        message = JSON.parse(data.toString());
      } catch {
        socket.send(JSON.stringify({ type: "error", error: "Invalid JSON" }));
        return;
      }
      const send = (payload: object) => socket.send(JSON.stringify(payload));
      if (typeof message !== "object" || message === null) {
        send({ type: "error", error: "Unknown message type" });
        return;
      }
      const { type, room, text } = message as {
        type?: unknown;
        room?: unknown;
        text?: unknown;
      };
      if (type === "ping") {
        send({ type: "pong" });
      } else if (type === "join" && isValidRoomName(room)) {
        send({ type: "joined", room, members: rooms.join(room, socket) });
      } else if (type === "leave" && isValidRoomName(room)) {
        rooms.leave(room, socket);
        send({ type: "left", room });
      } else if (
        type === "message" &&
        isValidRoomName(room) &&
        typeof text === "string" &&
        text.length > 0 &&
        text.length <= 2000
      ) {
        if (!rooms.has(room, socket)) {
          send({ type: "error", error: "Join the room before sending" });
          return;
        }
        for (const member of rooms.members(room)) {
          if (member !== socket && member.readyState === WebSocket.OPEN) {
            member.send(JSON.stringify({ type: "message", room, text }));
          }
        }
      } else {
        send({ type: "error", error: "Unknown message type" });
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
