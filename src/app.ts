import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import cors from 'cors';
import express, { Router } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';

import { config } from './config.js';
import { asyncContextMiddleware } from './middlewares/async-context.js';
import { errorHandler } from './middlewares/error-handler.js';
import { originCheck } from './middlewares/origin-check.js';
import { apiRateLimiter } from './middlewares/rate-limit.js';
import { requestLogger } from './middlewares/request-logger.js';
import { routes } from './routes/index.js';
import { logger } from './utils/logger.js';

import type { Application, Request, Response } from 'express';

const app: Application = express();

app.disable('x-powered-by');
if (config.http.trustProxy) {
  app.set('trust proxy', 1);
}
app.use(helmet());
app.use(
  cors(config.appOrigin ? { origin: [config.appOrigin], credentials: true } : { origin: true }),
);
app.use(requestLogger);
app.use(asyncContextMiddleware);

app.use(express.json({ limit: '1mb' }));

// Rate limit the whole API, with stricter per-route limits applied downstream.
app.use('/api', apiRateLimiter);

// Reject cross-origin state-changing requests (CSRF defense-in-depth).
app.use(originCheck);

/**
 * Loads the generated OpenAPI document for the Swagger UI. Returns `undefined` if the
 * file is missing or invalid so the API can still start without docs.
 */
const loadSwaggerDocument = (): Record<string, unknown> | undefined => {
  try {
    const documentPath = fileURLToPath(
      new URL('../docs/openapi-eid-cloud-service.yml', import.meta.url),
    );
    return YAML.parse(readFileSync(documentPath, 'utf8')) as Record<string, unknown>;
  } catch (error) {
    logger.warn({ err: error }, 'OpenAPI document could not be loaded; /docs disabled');
    return undefined;
  }
};

/**
 * @swagger
 * /status:
 *   get:
 *     summary: Liveness probe
 *     tags: [Health]
 *     responses:
 *       '200':
 *         description: Service is up
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *
 * /health:
 *   get:
 *     summary: Health probe
 *     tags: [Health]
 *     responses:
 *       '200':
 *         description: Service is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *
 * /ready:
 *   get:
 *     summary: Readiness probe
 *     tags: [Health]
 *     description: Checks database connectivity.
 *     responses:
 *       '200':
 *         description: Database reachable
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *       '503':
 *         description: Database unreachable
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: unavailable
 */
const healthRouter = Router();
healthRouter.get('/status', (_request: Request, response: Response): void => {
  response.status(200).send({ status: 'ok' });
});
healthRouter.get('/health', (_request: Request, response: Response): void => {
  response.status(200).send({ status: 'ok' });
});
healthRouter.get('/ready', async (_request: Request, response: Response): Promise<void> => {
  try {
    // Lazy import keeps knex out of the app module graph (so liveness/readiness
    // probing and unit tests don't require a database driver at import time).
    const { db } = await import('./database/db.js');
    await db.raw('select 1');
    response.status(200).send({ status: 'ok' });
  } catch {
    response.status(503).send({ status: 'unavailable' });
  }
});
app.use(healthRouter);

const swaggerDocument = loadSwaggerDocument();
if (swaggerDocument) {
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

app.use(routes);

app.use(errorHandler);

export default app;
