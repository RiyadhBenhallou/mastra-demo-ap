import { MCPClient } from '@mastra/mcp';

const firecrawlMcpUrl = new URL('https://mcp.firecrawl.dev/v2/mcp');

export const firecrawlMcpClient = new MCPClient({
  id: 'firecrawl-mcp-client',
  servers: {
    firecrawl: {
      url: firecrawlMcpUrl,
      requestInit: {
        headers: process.env.FIRECRAWL_API_KEY
          ? {
              Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}`,
            }
          : undefined,
      },
    },
  },
});
