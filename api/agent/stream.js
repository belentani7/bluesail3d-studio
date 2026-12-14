// La versión pública responde JSON {reply, actions: []}; el drawer lo acepta
// igual que el stream SSE del servidor local (sin acciones en este despliegue).
import { conciergeHandler } from '../_agent.js';
export default conciergeHandler;
