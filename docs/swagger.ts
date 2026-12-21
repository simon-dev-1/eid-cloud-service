import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import swaggerJsdoc from 'swagger-jsdoc';
import YAML from 'yaml';

import { apiDefinitionEidCloudService } from './api-documentation-eid-cloud-service.ts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const options = {
  definition: apiDefinitionEidCloudService,
  failOnErrors: true,
  apis: [
    path.join(rootDir, 'src', 'app.ts'),
    path.join(rootDir, 'src', 'domains', 'session', 'session-routes.ts'),
    path.join(rootDir, 'src', 'domains', 'verifications', 'verifications-routes.ts'),
    path.join(rootDir, 'src', 'domains', 'files', 'files-routes.ts'),
  ],
};

const spec = swaggerJsdoc(options);

export const generateOpenApiYaml = (): void => {
  const outputPath = path.join(rootDir, 'docs', 'openapi-eid-cloud-service.yml');
  fs.writeFileSync(outputPath, YAML.stringify(spec), 'utf8');
  console.log(`OpenAPI specification for eid-cloud Service written to ${outputPath}`);
};
