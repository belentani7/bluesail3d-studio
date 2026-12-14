// Gestión (reservas/flota/ajustes) en la versión pública de Vercel.
// El servidor Express local (server.ts) sí persiste en .data/store.json; este
// despliegue público es de solo lectura y no almacena datos personales, así
// que responde 503 claro en vez de un 404 HTML opaco. El modal de operaciones
// ya muestra data.error al usuario.
export function adminUnavailable(allowed) {
  return function handler(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    if (!allowed.includes(req.method)) {
      res.setHeader('Allow', allowed.join(', '));
      return res.status(405).json({ error: 'method_not_allowed' });
    }
    return res.status(503).json({
      error: 'Gestión no disponible en la versión pública. Usa el servidor local o escríbenos por WhatsApp.',
    });
  };
}
