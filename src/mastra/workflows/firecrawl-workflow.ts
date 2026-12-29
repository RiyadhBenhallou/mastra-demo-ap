import { createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { firecrawlAgent } from '../agents/firecrawl-agent';

const extractionResultSchema = z.object({
  website: z.string().describe('The website URL that was analyzed'),
  searchIntent: z.string().describe('The original search intent'),
  summary: z.string().describe('Concise summary of findings relevant to the search intent'),
  items: z
    .array(
      z.object({
        title: z.string().describe('Short label, heading, or item name'),
        value: z.string().describe('Extracted detail, value, or fact'),
        sourceUrl: z.string().optional().describe('URL where this item was found'),
      }),
    )
    .describe('Structured key findings extracted from the website'),
  notFound: z
    .array(z.string())
    .describe('Requested details that could not be found on the website'),
});

export const firecrawlWorkflow = createWorkflow({
  id: 'firecrawl-workflow',
  description:
    'Scrapes a website for a given search intent using Firecrawl MCP and returns structured results.',
  inputSchema: z.object({
    website: z
      .string()
      .describe('Website URL to extract information from (e.g. https://example.com)'),
    searchIntent: z
      .string()
      .describe('What information to search for and extract from the website'),
  }),
  outputSchema: extractionResultSchema,
})
  .map(async ({ inputData }) => ({
    prompt: `Use the firecrawl_firecrawl_scrape tool to inspect the following website and extract everything relevant to the search intent.

Website: ${inputData.website}
Search intent: ${inputData.searchIntent}

Return only factual details found on the page. List anything requested that is missing in notFound.`,
  }))
  .agent(firecrawlAgent, {
    structuredOutput: {
      schema: extractionResultSchema,
    },
  })
  .commit();
