import type { Server, IncomingMessage } from "http";
import type { Request, Response } from "express";
import { WebSocketServer, WebSocket } from "ws";
import { sessionMiddleware } from "./auth.js";
import { storage } from "./storage.js";
import type { InsertNotification, Notification } from "../shared/schema.js";

// userId -> open sockets (a user may have several tabs open)
const clients = new Map<number, Set<WebSocket>>();

function send(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

/** Reads the logged-in user from the session cookie on the WebSocket handshake. */
function getSessionUserId(req: IncomingMessage): Promise<number | null> {
  return new Promise((resolve) => {
    const res = { getHeader() {}, setHeader() {}, end() {} } as unknown as Response;
    sessionMiddleware(req as Request, res, () => {
      const userId = (req as Request).session?.passport?.user;
      resolve(typeof userId === "number" ? userId : null);
    });
  });
}

export function setupRealtime(server: Server) {
  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", async (ws, req) => {
    const userId = await getSessionUserId(req);
    if (!userId) {
      ws.close(4401, "Not authenticated");
      return;
    }

    if (!clients.has(userId)) clients.set(userId, new Set());
    clients.get(userId)!.add(ws);

    // Send the current unread count straight away
    send(ws, { type: "notification_count", count: await storage.getUnreadNotificationCount(userId) });

    ws.on("message", (raw) => {
      try {
        const data = JSON.parse(raw.toString());
        if (data.type === "ping") send(ws, { type: "pong" });
        // "authenticate" messages are accepted but ignored: identity comes from the session
      } catch {
        // ignore malformed messages
      }
    });

    ws.on("close", () => {
      const sockets = clients.get(userId);
      sockets?.delete(ws);
      if (sockets && sockets.size === 0) clients.delete(userId);
    });

    ws.on("error", (err) => console.error("WebSocket error:", err.message));
  });

  return wss;
}

/** Saves a notification and pushes it live to the user if they are online. */
export async function notify(notification: InsertNotification): Promise<Notification> {
  const saved = await storage.createNotification(notification);
  clients.get(notification.userId)?.forEach((ws) => send(ws, { type: "new_notification", notification: saved }));
  return saved;
}

/** Pushes the latest unread count to all of a user's open tabs. */
export async function pushUnreadCount(userId: number) {
  const sockets = clients.get(userId);
  if (!sockets?.size) return;
  const count = await storage.getUnreadNotificationCount(userId);
  sockets.forEach((ws) => send(ws, { type: "notification_count", count }));
}
