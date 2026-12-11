import serverless from 'serverless-http';
import { app } from '../../server.ts';

const serverlessApp = serverless(app);

interface NetlifyEvent {
  path?: string;
  rawUrl?: string;
  [key: string]: unknown;
}

export async function handler(event: NetlifyEvent, context: Record<string, unknown>) {
  const normalizedEvent: NetlifyEvent = { ...event };

  if (typeof normalizedEvent.path === 'string') {
    if (normalizedEvent.path.startsWith('/.netlify/functions/api')) {
      const suffix = normalizedEvent.path.slice('/.netlify/functions/api'.length);
      normalizedEvent.path = `/api${suffix || ''}`;
    }
  }

  return serverlessApp(normalizedEvent, context);
}
