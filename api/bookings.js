// En producción el configurador confirma por WhatsApp y no llama a este endpoint
// (ver BookingConfigurator.tsx). Aquí se responde 503 claro en vez de 404:
// este despliegue público no almacena datos personales de reservas.
import { adminUnavailable } from './_admin.js';
export default adminUnavailable(['POST']);
