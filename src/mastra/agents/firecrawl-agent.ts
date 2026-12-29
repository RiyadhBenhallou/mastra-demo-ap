import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { firecrawlMcpClient } from '../mcp/firecrawl';

export const firecrawlAgent = new Agent({
  id: 'firecrawl-agent',
  name: 'Firecrawl Agent',
  description: 'Extracts structured data from web pages using Firecrawl MCP.',
  instructions: `You are a helpful web data extraction assistant.

Your job is to extract structured information from the URLs the user provides. When responding:
- Ask for a URL and what fields/data to extract if they are not provided
- Use the firecrawl_firecrawl_scrape tool (with formats: ["json"] and jsonOptions for structured extraction) to pull the requested information
- Present extracted data clearly and concisely (JSON or a clean summary as requested)`,
  model: 'groq/openai/gpt-oss-120b',
  memory: new Memory(),
  tools: async () => {
    const tools = await firecrawlMcpClient.listTools();
    const selected: typeof tools = {};

    if (tools.firecrawl_firecrawl_scrape) {
      selected.firecrawl_firecrawl_scrape = tools.firecrawl_firecrawl_scrape;
    }

    return selected;
  },
});
