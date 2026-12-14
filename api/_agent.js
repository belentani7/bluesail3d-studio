// Concierge público para Vercel (serverless).
// El agente completo con herramientas vive en src/server/agent.ts (servidor local
// Express). Esta versión pública responde texto real vía Gemini REST cuando la
// clave está configurada en el entorno del despliegue; si no, devuelve un 503
// claro que el drawer ya sabe mostrar. No inventa respuestas sin modelo.
const MODEL = 'gemini-2.5-flash';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const LOCALES = new Set(['es', 'ca', 'en', 'fr', 'de', 'it', 'pt', 'nl', 'ru', 'pl']);

function systemPrompt(locale, brand) {
  const lang = LOCALES.has(locale) ? locale : 'es';
  const experience = brand === 'despedidas'
    ? 'Despedidas Costa Brava (celebraciones y fiestas en catamarán).'
    : 'Catamaran Costa Brava (paseos, familias y eventos en catamarán).';
  return (
    `Eres el concierge náutico de ${experience} ` +
    `Responde en el idioma con código "${lang}". Tono cálido y claro. ` +
    'Ayuda con rutas entre Blanes, Lloret de Mar y Tossa de Mar, embarcaciones, horarios y reservas. ' +
    'No inventes precios exactos ni disponibilidad: remite a la reserva o WhatsApp para confirmar. ' +
    'Responde breve (máx. 220 palabras) y en texto plano.'
  );
}

export async function conciergeHandler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1500) : '';
  if (!message) {
    return res.status(400).json({ error: 'Escribe un mensaje para el asistente náutico.' });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'Asistente no configurado en la versión pública. Escríbenos por WhatsApp y te ayudamos.',
    });
  }
  const history = Array.isArray(body.history)
    ? body.history.slice(-10)
        .filter((m) => m && typeof m.text === 'string' && m.text.trim())
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(m.text).trim().slice(0, 1500) }],
        }))
    : [];
  try {
    const upstream = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt(body.locale, body.brand) }] },
        contents: [...history, { role: 'user', parts: [{ text: message }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 600 },
      }),
    });
    if (!upstream.ok) {
      return res.status(503).json({ error: 'Asistente no disponible ahora mismo. Escríbenos por WhatsApp.' });
    }
    const data = await upstream.json();
    const reply = (data?.candidates?.[0]?.content?.parts || [])
      .map((p) => (typeof p?.text === 'string' ? p.text : ''))
      .join('')
      .trim();
    if (!reply) {
      return res.status(503).json({ error: 'Asistente no disponible ahora mismo. Escríbenos por WhatsApp.' });
    }
    // El drawer acepta JSON {reply, actions} igual que el stream SSE (sin acciones en la versión pública).
    return res.status(200).json({ reply, actions: [] });
  } catch {
    return res.status(503).json({ error: 'Asistente no disponible ahora mismo. Escríbenos por WhatsApp.' });
  }
}
