import { Router } from 'express';
import multer from 'multer';

import { deleteFile, downloadFile, listFiles, uploadFile } from './files-controller.js';
import { fileIdParams } from './files-schemas.js';
import { config } from '../../config.js';
import { uploadRateLimiter } from '../../middlewares/rate-limit.js';
import { validate } from '../../middlewares/request-validator.js';

export const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.maxUploadBytes,
    files: 1,
    fields: 10,
    fieldSize: 1024,
    parts: 11,
  },
});

/**
 * @swagger
 * /api/v1/files:
 *   post:
 *     summary: Upload a file to the vault
 *     tags: [Files]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: File to upload
 *     responses:
 *       '201':
 *         description: File uploaded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/FileDto'
 *       '400':
 *         $ref: '#/components/responses/badRequest'
 *       '401':
 *         $ref: '#/components/responses/unauthorized'
 *       '403':
 *         $ref: '#/components/responses/forbidden'
 *       '413':
 *         $ref: '#/components/responses/payloadTooLarge'
 *       '429':
 *         $ref: '#/components/responses/tooManyRequests'
 *   get:
 *     summary: List vault files
 *     tags: [Files]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       '200':
 *         description: Files in the authenticated vault
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/FileDto'
 *       '401':
 *         $ref: '#/components/responses/unauthorized'
 *
 * /api/v1/files/{id}:
 *   get:
 *     summary: Download a vault file
 *     tags: [Files]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: File id
 *     responses:
 *       '200':
 *         description: File content
 *         headers:
 *           Content-Disposition:
 *             description: "`attachment` with the original file name"
 *             schema:
 *               type: string
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 *       '400':
 *         $ref: '#/components/responses/validationError'
 *       '401':
 *         $ref: '#/components/responses/unauthorized'
 *       '404':
 *         $ref: '#/components/responses/notFound'
 *   delete:
 *     summary: Delete a vault file
 *     tags: [Files]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: File id
 *     responses:
 *       '204':
 *         description: File deleted
 *       '400':
 *         $ref: '#/components/responses/validationError'
 *       '401':
 *         $ref: '#/components/responses/unauthorized'
 *       '403':
 *         $ref: '#/components/responses/forbidden'
 *       '404':
 *         $ref: '#/components/responses/notFound'
 */
router.post('/api/v1/files', uploadRateLimiter, upload.single('file'), uploadFile);
router.get('/api/v1/files', listFiles);
router.get('/api/v1/files/:id', validate({ params: fileIdParams }), downloadFile);
router.delete('/api/v1/files/:id', validate({ params: fileIdParams }), deleteFile);
