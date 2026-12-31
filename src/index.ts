import { createServer } from "node:http";
import { app } from "./app.js";
import { env } from "./env.js";

// One HTTP server for both Express routes and (from Day 27) the WebSocket
// upgrade handler, so REST and realtime share a port and lifecycle.
const server = createServer(app);

server.listen(env.PORT, () => {
  console.log(`chat-api listening on http://localhost:${env.PORT}`);
});
