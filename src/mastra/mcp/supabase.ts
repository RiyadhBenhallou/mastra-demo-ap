import { MCPClient } from '@mastra/mcp';

const supabaseMcpUrl = new URL('https://mcp.supabase.com/mcp');

if (process.env.SUPABASE_PROJECT_REF) {
  supabaseMcpUrl.searchParams.set('project_ref', process.env.SUPABASE_PROJECT_REF);
}

// Uncomment to restrict Supabase MCP queries to read-only mode:
// supabaseMcpUrl.searchParams.set('read_only', 'true');

export const supabaseMcpClient = new MCPClient({
  id: 'supabase-mcp-client',
  servers: {
    supabase: {
      url: supabaseMcpUrl,
      requestInit: {
        headers: process.env.SUPABASE_ACCESS_TOKEN
          ? {
              Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`,
            }
          : undefined,
      },
    },
  },
});
