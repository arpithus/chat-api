import { createServer } from "node:http";
import { app } from "./app.js";
import { env } from "./env.js";
import { attachWebSocketServer } from "./ws.js";

// One HTTP server for both Express routes and the WebSocket upgrade
// handler, so REST and realtime share a port and lifecycle.
const server = createServer(app);
attachWebSocketServer(server);

server.listen(env.PORT, () => {
  console.log(`chat-api listening on http://localhost:${env.PORT} (ws: /ws)`);
});
