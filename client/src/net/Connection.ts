import type { ClientMessage, ServerMessage } from '../../../shared/protocol';

export type ServerMessageHandler = (msg: ServerMessage) => void;

function defaultWsUrl(): string {
  const configured = import.meta.env.VITE_WS_URL as string | undefined;
  if (configured) return configured;
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}

export class Connection {
  private ws: WebSocket | null = null;

  connect(name: string, onMessage: ServerMessageHandler, onClose: () => void): Promise<void> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(defaultWsUrl());
      this.ws = ws;

      ws.addEventListener('open', () => {
        this.send({ type: 'join', name });
        resolve();
      });

      ws.addEventListener('message', (event) => {
        try {
          onMessage(JSON.parse(event.data as string));
        } catch {
          // ignore malformed frames
        }
      });

      ws.addEventListener('close', () => onClose());
      ws.addEventListener('error', () => reject(new Error('Could not connect to the game server.')));
    });
  }

  send(msg: ClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  close(): void {
    this.ws?.close();
    this.ws = null;
  }
}
