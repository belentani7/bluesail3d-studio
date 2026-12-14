import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { runConciergeAgent, runConciergeAgentStream } from './src/server/agent.ts';
import {
  createBookingRecord,
  getPublicState,
  toggleVesselStatus,
  updateBookingStatus,
  updateSiteSettings,
} from './src/server/store.ts';
import type { BookingInput, BrandMode, LocaleCode, VesselStatus } from './src/lib/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Simple in-memory rate limiter for API routes (60 req / min per IP)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function apiRateLimiter(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const ip = req.ip || 'local';
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [key, entry] of rateBuckets.entries()) {
      if (now > entry.resetAt) {
        rateBuckets.delete(key);
      }
    }
  }
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  if (bucket.count >= 60) {
    return res.status(429).json({
      error: 'Demasiadas peticiones seguidas. Espera unos segundos antes de intentarlo de nuevo.',
    });
  }
  bucket.count += 1;
  return next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', apiRateLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/state', (_req, res) => {
    res.json(getPublicState());
  });

  app.post('/api/bookings', (req, res) => {
    const body = req.body as BookingInput;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Solicitud inválida.' });
    }
    const result = createBookingRecord(body);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }
    return res.status(201).json({ booking: result.booking });
  });

  app.patch('/api/bookings/:id', (req, res) => {
    const { id } = req.params;
    const { status, adults } = req.body || {};
    if (
      status !== undefined &&
      status !== 'pending_review' &&
      status !== 'confirmed' &&
      status !== 'cancelled'
    ) {
      return res.status(400).json({ error: 'Estado de reserva inválido.' });
    }
    if (adults !== undefined && (typeof adults !== 'number' || !Number.isInteger(adults) || adults < 1)) {
      return res.status(400).json({ error: 'Número de adultos inválido.' });
    }
    const updated = updateBookingStatus(id, { status, adults });
    if (!updated) {
      return res.status(404).json({ error: 'Reserva no encontrada.' });
    }
    return res.json({ booking: updated });
  });

  app.patch('/api/fleet/:id', (req, res) => {
    const { id } = req.params;
    const status = req.body?.status as VesselStatus;
    if (status !== 'available' && status !== 'maintenance') {
      return res.status(400).json({ error: 'Estado de embarcación inválido.' });
    }
    const updated = toggleVesselStatus(id, status);
    if (!updated) {
      return res.status(404).json({ error: 'Embarcación no encontrada.' });
    }
    return res.json({ id, status: updated });
  });

  app.patch('/api/settings', (req, res) => {
    const updated = updateSiteSettings(req.body || {});
    return res.json({ settings: updated });
  });

  const ALLOWED_LOCALES = new Set<LocaleCode>([
    'es',
    'ca',
    'en',
    'fr',
    'de',
    'it',
    'pt',
    'nl',
    'ru',
    'pl',
  ]);

  function parseAgentPayload(body: unknown) {
    const { message, history, locale, brand, currentBooking } = (body || {}) as Record<
      string,
      unknown
    >;
    if (typeof message !== 'string' || !message.trim()) {
      return { ok: false as const, error: 'Escribe un mensaje para el asistente náutico.' };
    }
    const safeLocale: LocaleCode =
      typeof locale === 'string' && ALLOWED_LOCALES.has(locale as LocaleCode)
        ? (locale as LocaleCode)
        : 'es';
    const safeBrand: BrandMode = brand === 'despedidas' ? 'despedidas' : 'catamaran';
    const safeHistory: { role: 'user' | 'assistant'; text: string }[] = Array.isArray(history)
      ? history
          .slice(-10)
          .filter(
            (item): item is { role?: unknown; text?: unknown } =>
              Boolean(item) && typeof item === 'object'
          )
          .map((item) => ({
            role: (item.role === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
            text: typeof item.text === 'string' ? item.text.trim().slice(0, 1500) : '',
          }))
          .filter((item) => item.text.length > 0)
      : [];

    return {
      ok: true as const,
      payload: {
        message: message.trim().slice(0, 1500),
        history: safeHistory,
        locale: safeLocale,
        brand: safeBrand,
        currentBooking: currentBooking as BookingInput,
      },
    };
  }

  app.post('/api/agent/chat', async (req, res) => {
    try {
      const parsed = parseAgentPayload(req.body);
      if (!parsed.ok) {
        return res.status(400).json({ error: parsed.error });
      }
      const response = await runConciergeAgent(parsed.payload);
      return res.json(response);
    } catch (error) {
      const errMsg =
        error instanceof Error ? error.message : 'Error al conectar con el asistente náutico.';
      const status =
        errMsg.includes('GEMINI_API_KEY') ||
        errMsg.includes('503') ||
        errMsg.includes('UNAVAILABLE')
          ? 503
          : errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      return res.status(status).json({ error: errMsg });
    }
  });

  app.post('/api/agent/stream', async (req, res) => {
    const parsed = parseAgentPayload(req.body);
    if (!parsed.ok) {
      return res.status(400).json({ error: parsed.error });
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const ac = new AbortController();
    const onClose = () => {
      if (!res.writableFinished) {
        ac.abort();
      }
    };
    res.on('close', onClose);

    await runConciergeAgentStream(
      parsed.payload,
      (event) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify(event)}\n\n`);
        }
      },
      ac.signal
    );

    res.off('close', onClose);
    if (!res.writableEnded) {
      res.end();
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Costa Brava platform listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
