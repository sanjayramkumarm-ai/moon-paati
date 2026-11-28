import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pino from 'pino';
import pinoHttp from 'pino-http';

const logger = pino({ level: process.env.LOG_LEVEL ?? 'info' });
const app = express();
const port = Number(process.env.API_PORT ?? 4000);
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '32kb' }));
app.use(pinoHttp({ logger }));
app.get('/health', (_request, response) => response.status(200).json({ status: 'ok', service: 'moon-paati-api', timestamp: new Date().toISOString() }));
app.use((_request, response) => response.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested resource was not found.' } }));
app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  logger.error({ err: error }, 'Unhandled request error');
  response.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' } });
});
if (process.env.NODE_ENV !== 'test') app.listen(port, () => logger.info({ port }, 'MOON PAATI API listening'));
export { app };
