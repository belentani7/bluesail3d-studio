import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  BOARDING_PORTS,
  DEFAULT_SITE_SETTINGS,
  EXPERIENCES_CATALOG,
  GALLERY_PHOTOS,
  INITIAL_VESSELS,
  ROUTES_ITINERARIES,
} from '../src/lib/catalog.ts';

export const PUBLIC_STATE = Object.freeze({
  vessels: INITIAL_VESSELS,
  ports: BOARDING_PORTS,
  experiences: EXPERIENCES_CATALOG,
  itineraries: ROUTES_ITINERARIES,
  gallery: GALLERY_PHOTOS,
  settings: DEFAULT_SITE_SETTINGS,
  capabilities: {
    catalog: true,
    liveAvailability: false,
    bookingSubmission: false,
    concierge: false,
    administration: false,
    persistence: false,
  },
});

interface StateResponse {
  statusCode: number;
  setHeader(name: string, value: string): unknown;
  end(body?: string): unknown;
}

export function handlePublicStateRequest(
  request: Pick<IncomingMessage, 'method'>,
  response: StateResponse
): void {
  response.setHeader('Allow', 'GET, HEAD');
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.statusCode = 405;
    response.end(request.method === 'HEAD' ? undefined : JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  response.statusCode = 200;
  response.end(request.method === 'HEAD' ? undefined : JSON.stringify(PUBLIC_STATE));
}

export default function stateHandler(request: IncomingMessage, response: ServerResponse): void {
  handlePublicStateRequest(request, response);
}
