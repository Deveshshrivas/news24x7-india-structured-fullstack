import { Router, type Response } from 'express';
import { authenticate } from '../security.js';
import type { AuthedRequest } from '../types.js';

export const notificationsRouter = Router();

// Store active SSE connections
const clients = new Set<Response>();

export function closeUserNotificationStreams(userId: string) {
  for (const client of clients) {
    if (client.locals.userId !== userId) continue;
    clients.delete(client);
    client.end();
  }
}

/**
 * Broadcast a message to all connected admins.
 * This can be imported and called from any other route.
 */
export function broadcastNotification(message: string, actionUrl?: string, roles?: string[]) {
  const payload = JSON.stringify({ message, actionUrl, timestamp: new Date().toISOString() });
  for (const client of clients) {
    if (roles && !roles.includes(client.locals.role)) continue;
    try {
      client.write(`data: ${payload}\n\n`);
      if ((client as any).flush) (client as any).flush();
    } catch (err) {
      clients.delete(client);
    }
  }
}

// Heartbeat to keep connections alive
setInterval(() => {
  for (const client of clients) {
    try {
      client.write(': heartbeat\n\n');
      if ((client as any).flush) (client as any).flush();
    } catch (err) {
      clients.delete(client);
    }
  }
}, 15000).unref();

notificationsRouter.get('/stream', authenticate, (req: AuthedRequest, res) => {
  res.locals.role = req.user!.role;
  res.locals.userId = String(req.user!._id);
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  
  // Send initial connected event
  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
  
  clients.add(res);
  
  req.on('close', () => {
    clients.delete(res);
  });
});
