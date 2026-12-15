import http from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { GameRoom } from './game/GameRoom';
import type { ClientMessage } from '../../shared/protocol';

const PORT = Number(process.env.PORT) || 8080;

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({ server, path: '/ws' });
const room = new GameRoom();
room.start();

wss.on('connection', (ws: WebSocket) => {
  let id: string | null = null;

  ws.on('message', (raw: Buffer) => {
    const text = raw.toString();

    if (id === null) {
      try {
        const msg: ClientMessage = JSON.parse(text);
        if (msg.type === 'join') {
          id = room.addPlayer(ws, msg.name);
        }
      } catch {
        ws.close();
      }
      return;
    }

    room.handleMessage(id, text);
  });

  ws.on('close', () => {
    if (id) room.removePlayer(id);
  });
});

process.on('SIGTERM', () => {
  room.stop();
  server.close(() => process.exit(0));
});

server.listen(PORT, () => {
  console.log(`Gremlin FPS server listening on :${PORT}`);
});
