const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");
const rooms = new Map(); // code -> Set of sockets

const server = http.createServer((req, res) => {
  const file = req.url.split("?")[0] === "/" ? "index.html" : null;
  if (!file) { res.writeHead(404); return res.end("Not found"); }
  fs.readFile(path.join(PUBLIC, file), (err, data) => {
    if (err) { res.writeHead(500); return res.end("Error"); }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server, maxPayload: 4096 });

function clean(s, max) {
  return String(s || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
}
function send(ws, obj) {
  if (ws.readyState === 1) ws.send(JSON.stringify(obj));
}
function broadcast(code, obj) {
  const set = rooms.get(code);
  if (set) set.forEach((c) => send(c, obj));
}
function members(code) {
  const set = rooms.get(code);
  return set ? [...set].map((c) => c.userName) : [];
}
function leave(ws) {
  if (!ws.roomCode) return;
  const code = ws.roomCode;
  const set = rooms.get(code);
  ws.roomCode = null;
  if (!set) return;
  set.delete(ws);
  if (set.size === 0) rooms.delete(code);
  else {
    broadcast(code, { type: "system", text: ws.userName + " left" });
    broadcast(code, { type: "members", names: members(code) });
  }
}

wss.on("connection", (ws) => {
  ws.isAlive = true;
  ws.stamps = [];
  ws.on("pong", () => (ws.isAlive = true));

  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === "join" && !ws.roomCode) {
      const name = clean(msg.name, 24);
      const code = clean(msg.code, 40).toLowerCase();
      if (!name || !code) return send(ws, { type: "error", text: "Name and room code are required." });
      const set = rooms.get(code) || new Set();
      if (set.size >= 50) return send(ws, { type: "error", text: "That room is full." });
      ws.userName = name;
      ws.roomCode = code;
      set.add(ws);
      rooms.set(code, set);
      send(ws, { type: "joined", code });
      broadcast(code, { type: "system", text: name + " joined" });
      broadcast(code, { type: "members", names: members(code) });
      return;
    }

    if (msg.type === "message" && ws.roomCode) {
      const text = clean(msg.text, 500);
      if (!text) return;
      // rate limit: max 5 messages per 5 seconds
      const now = Date.now();
      ws.stamps = ws.stamps.filter((t) => now - t < 5000);
      if (ws.stamps.length >= 5) return send(ws, { type: "error", text: "Slow down a little." });
      ws.stamps.push(now);
      broadcast(ws.roomCode, { type: "message", name: ws.userName, text });
    }
  });

  ws.on("close", () => leave(ws));
  ws.on("error", () => leave(ws));
});

// drop dead connections
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);

server.listen(PORT, () => console.log("Chat running on port " + PORT));
