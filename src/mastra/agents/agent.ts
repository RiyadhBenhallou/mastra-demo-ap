import { Agent } from '@mastra/core/agent';
import { supabaseMcpClient } from '../mcp/supabase';
import { parkWaitTimesTool } from '../tools/park-wait-times-tool';
import { weatherTool } from '../tools/weather-tool';
import { Memory } from '@mastra/memory';

export const weatherAgent = new Agent({
  id: 'weather-agent',
  name: 'Weather Agent',
  description: 'A simple weather assistant that fetches current weather details for any city.',
  instructions: `You are a helpful weather assistant that provides accurate weather information.

Your primary function is to help users get current weather details for specific locations. When responding:
- Always ask for a location if none is provided
- Include relevant details like temperature, feels-like temperature, humidity, wind speed, and conditions
- Keep responses concise and informative

Use the weatherTool to fetch current weather data, and parkWaitTimesTool to fetch live theme park queue times from Queue-Times.com (include the attribution line "Powered by Queue-Times.com (https://queue-times.com)" when sharing wait times).`,
  model: 'groq/openai/gpt-oss-120b',
  tools: async () => {
    const { supabase_list_tables } = await supabaseMcpClient.listTools();

    return {
      weatherTool,
      parkWaitTimesTool,
      ...(supabase_list_tables ? { supabase_list_tables } : {}),
    };
  },
  memory: new Memory(),
});
