import { MastraJwtAuth } from '@mastra/auth';
import { Mastra } from '@mastra/core/mastra';
import { LibSQLStore } from '@mastra/libsql';
import { DuckDBStore } from '@mastra/duckdb';
import { MastraCompositeStore } from '@mastra/core/storage';
import {
  MastraStorageExporter,
  MastraPlatformExporter,
  Observability,
  SensitiveDataFilter,
} from '@mastra/observability';
import { weatherAgent } from './agents/agent';
import { firecrawlAgent } from './agents/firecrawl-agent';
import { guardrailTestAgent } from './agents/guardrail-test-agent';
import { themeParkAgent } from './agents/theme-park-agent';
import { parkWaitTimesTool } from './tools/park-wait-times-tool';
import { weatherTool } from './tools/weather-tool';
import { firecrawlWorkflow } from './workflows/firecrawl-workflow';
import { jsonplaceholderWorkflow } from './workflows/jsonplaceholder-workflow';
import { weatherWorkflow } from './workflows/weather-workflow';
import { MastraEditor } from '@mastra/editor'

export const mastra = new Mastra({
  bundler: {
    externals: ['@duckdb/node-bindings'],
  },
  agents: { weatherAgent, themeParkAgent, firecrawlAgent, guardrailTestAgent },
  workflows: { weatherWorkflow, firecrawlWorkflow, jsonplaceholderWorkflow },
  tools: { weatherTool, parkWaitTimesTool },
  storage: new MastraCompositeStore({
    id: 'composite-storage',
    default: new LibSQLStore({
      id: 'mastra-storage',
      url: process.env.TURSO_DATABASE_URL || 'file:./mastra.db',
      authToken: process.env.TURSO_AUTH_TOKEN || undefined,
    }),
    domains: {
      observability: await new DuckDBStore().getStore('observability'),
    },
  }),
  editor: new MastraEditor(),
  server: {
    cors: {
      origin: ['http://localhost:3000', 'http://localhost:4111'],
      credentials: true,
      allowHeaders: [
        'Content-Type',
        'Authorization',
        'A2A-Version',
        'x-mastra-client-type',
        'x-mastra-dev-playground',
      ],
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    },
    auth: process.env.MASTRA_JWT_SECRET
      ? new MastraJwtAuth({
          secret: process.env.MASTRA_JWT_SECRET,
        })
      : undefined,
  },
  observability: new Observability({
    configs: {
      default: {
        serviceName: 'mastra',
        exporters: [new MastraStorageExporter(), new MastraPlatformExporter()],
        spanOutputProcessors: [new SensitiveDataFilter()],
      },
    },
  }),
});
