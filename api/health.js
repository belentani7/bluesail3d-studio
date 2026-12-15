// Liveness probe for the public (Vercel) deployment. Mirrors GET /api/health in server.ts.
export default function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  if (req.method === 'HEAD') return res.status(200).end();
  return res.status(200).json({ ok: true, timestamp: new Date().toISOString() });
}
