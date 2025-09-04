const WebSocket = require("ws");
const dotenv = require("dotenv");
dotenv.config();

const port = process.env.SOCKET_PORT || 8802;
const wss = new WebSocket.Server({ port: port });

console.log(`WebSocket server listening on ws://localhost:${port}`);

const map = new Map();
let counter = 0;

wss.on("connection", async (ws, req) => {
  const params = new URLSearchParams(req.url.split("?")[1]);
  const id = params?.get("id");
  const isServer = params?.get("isServer") === "true";

  console.log(`→ connection: id=${id} isServer=${isServer}`);

  if (!id) {
    console.log("  ✖ Invalid: no id provided");
    ws.terminate();
    return;
  }
  if (!isServer && (!map.has(id) || map.get(id).server === undefined)) {
    console.log("  ✖ Invalid: no server socket for this id");
    ws.terminate();
    return;
  }

  if (!map.has(id)) map.set(id, {});

  if (isServer) {
    map.get(id).server = ws;
  } else {
    map.get(id).client = ws;
  }

  ws.on("message", (data, isBinary) => {
    const peer = isServer ? map.get(id).client : map.get(id).server;
    if (peer && peer.readyState === WebSocket.OPEN) {
      peer.send(data, { binary: isBinary });
    }
  });

  ws.on("close", () => {
    console.log(`← close: id=${id} isServer=${isServer}`);
    const peer = isServer ? map.get(id).client : map.get(id).server;
    if (peer) peer.terminate();
    map.delete(id);
  });
});
