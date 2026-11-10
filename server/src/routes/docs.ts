import { Router, Request, Response } from 'express';

const router = Router();

const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'JalSentry API',
    description: 'Community Water Quality Incident Reporting & Response Platform (Smart India Hackathon 2026)',
    version: '1.0.0',
    contact: {
      name: 'Team 54 (Ayush, Hitesh Yadav, Abhiram)',
    },
  },
  servers: [
    {
      url: '/api',
      description: 'Local JalSentry Instance',
    },
  ],
  paths: {
    '/sources': {
      get: {
        summary: 'List all registered water sources',
        description: 'Returns all water sources with geographic coordinates, type, operational status, and recent FTK testing logs.',
        responses: { '200': { description: 'Success' } },
      },
      post: {
        summary: 'Register a new water source',
        description: 'Generates a unique QR code and GPS record for a newly commissioned water point.',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/reports': {
      get: {
        summary: 'List all citizen water quality reports',
        responses: { '200': { description: 'Success' } },
      },
      post: {
        summary: 'Submit citizen report',
        description: 'Receives GPS, photo evidence, issue categories. Automatically executes PostGIS ST_DWithin spatial clustering and risk scoring.',
        responses: { '201': { description: 'Report Registered' } },
      },
    },
    '/reports/sync-offline': {
      post: {
        summary: 'Offline batch queue synchronization',
        description: 'Bulk ingests reports collected during low/no connectivity periods from citizen PWA or field worker SQLite queue.',
        responses: { '200': { description: 'Batch Processed' } },
      },
    },
    '/clusters': {
      get: {
        summary: 'Get all spatial incident clusters',
        responses: { '200': { description: 'Success' } },
      },
    },
    '/clusters/{id}/assign': {
      post: {
        summary: 'Assign incident cluster to field worker',
        responses: { '200': { description: 'Assigned' } },
      },
    },
    '/clusters/{id}/resolve': {
      post: {
        summary: 'Submit field worker FTK inspection results & repair proof',
        description: 'Validates pH, Turbidity, TDS, Free Chlorine, H2S Coliform against BIS 10500 standards and logs corrective remedy.',
        responses: { '200': { description: 'Resolved' } },
      },
    },
    '/clusters/{id}/verify-close': {
      post: {
        summary: 'Official verified resolution closure',
        description: 'Authority approves closure and broadcasts resolution updates to all linked citizen reports.',
        responses: { '200': { description: 'Closed' } },
      },
    },
    '/authority/analytics': {
      get: {
        summary: 'Get executive KPI dashboard metrics',
        description: 'Returns real-time SLA metrics, compliance rates, active clusters, and Gram Panchayat coverage.',
        responses: { '200': { description: 'Success' } },
      },
    },
  },
};

router.get('/openapi.json', (_req: Request, res: Response) => {
  res.json(openApiSpec);
});

router.get('/', (_req: Request, res: Response) => {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>JalSentry API Documentation (OpenAPI 3.0)</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui.css" />
  <style>
    body { margin: 0; background: #0b1120; }
    .topbar { display: none; }
    .swagger-ui { background: #0f172a; color: #f8fafc; padding: 20px; font-family: sans-serif; }
    .swagger-ui .info .title { color: #38bdf8; }
    .swagger-ui .info p, .swagger-ui .info li { color: #cbd5e1; }
    .swagger-ui .scheme-container { background: #1e293b; box-shadow: none; border-radius: 8px; }
    .swagger-ui .opblock { border-radius: 8px; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.11.0/swagger-ui-bundle.js"></script>
  <script>
    SwaggerUIBundle({
      url: '/api/docs/openapi.json',
      dom_id: '#swagger-ui',
      deepLinking: true,
      presets: [
        SwaggerUIBundle.presets.apis,
        SwaggerUIBundle.SwaggerUIStandalonePreset
      ]
    });
  </script>
</body>
</html>`;
  res.setHeader('Content-Type', 'text/html');
  res.send(html);
});

export default router;

