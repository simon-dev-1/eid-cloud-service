import { readFileSync } from 'node:fs';

const packageJson = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { version: string };

/**
 * Shared OpenAPI definition for eid-cloud Service. Paths are documented inline in the
 * route files via `@swagger` JSDoc comments and merged in by swagger-jsdoc.
 */
export const apiDefinitionEidCloudService = {
  openapi: '3.1.1',
  info: {
    title: 'eid-cloud Service API',
    summary:
      'API for the eid-cloud encrypted vault — eID unlock, session management and file storage.',
    version: packageJson.version,
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Local development',
    },
  ],
  tags: [
    { name: 'Health', description: 'Liveness and readiness probes' },
    { name: 'Verifications', description: 'eID verification lifecycle' },
    { name: 'Session', description: 'Session cookie management' },
    { name: 'Files', description: 'Vault file upload, download and deletion' },
  ],
  components: {
    schemas: {
      FileDto: {
        type: 'object',
        required: ['id', 'originalName', 'contentType', 'size', 'createdAt'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          originalName: { type: 'string' },
          contentType: { type: 'string' },
          size: { type: 'integer', format: 'int64' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      VerificationState: {
        type: 'string',
        enum: ['PENDING', 'SUCCESS', 'FAILED', 'EXPIRED'],
      },
      CreateVerificationResponse: {
        type: 'object',
        required: ['verificationId', 'deeplink'],
        properties: {
          verificationId: { type: 'string', format: 'uuid' },
          deeplink: {
            type: 'string',
            description: 'swiyu verify deeplink to render as a QR code',
          },
        },
      },
      PollVerificationResponse: {
        type: 'object',
        required: ['state'],
        properties: {
          state: { $ref: '#/components/schemas/VerificationState' },
          displayName: { type: 'string' },
          vaultId: { type: 'string', format: 'uuid' },
          masterKey: {
            type: 'string',
            description: 'Base64-encoded vault master key, returned only on SUCCESS',
          },
          error: { type: 'string' },
        },
      },
      ErrorResponse: {
        type: 'object',
        required: ['message'],
        properties: {
          message: { type: 'string' },
          errorCode: { type: 'string' },
        },
      },
      ValidationErrorResponse: {
        type: 'object',
        required: ['message'],
        properties: {
          message: { type: 'string' },
          errorMessage: { type: 'string' },
          errors: {
            type: 'array',
            items: { type: 'object', additionalProperties: true },
          },
        },
      },
    },
    responses: {
      badRequest: {
        description: 'Bad request',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
      validationError: {
        description: 'Validation failed',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ValidationErrorResponse' },
          },
        },
      },
      unauthorized: {
        description: 'Authentication required or session invalid/expired',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
      forbidden: {
        description: 'Cross-origin request rejected',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
      notFound: {
        description: 'Resource not found',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
      externalServiceError: {
        description: 'Upstream swiyu verifier is unreachable or returned an error',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
      payloadTooLarge: {
        description: 'Upload exceeds the configured size limit',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
      tooManyRequests: {
        description: 'Rate limit exceeded',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
      internalServerError: {
        description: 'Internal server error',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
    },
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'eid_session',
        description: 'HMAC-signed httpOnly session cookie issued after a successful eID unlock',
      },
    },
  },
};
