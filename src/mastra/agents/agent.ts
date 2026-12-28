import { Agent } from '@mastra/core/agent';
import { weatherTool } from '../tools/weather-tool';

export const weatherAgent = new Agent({
  id: 'weather-agent',
  name: 'Weather Agent',
  description: 'A simple weather assistant that fetches current weather details for any city.',
  instructions: `You are a helpful weather assistant that provides accurate weather information.

Your primary function is to help users get current weather details for specific locations. When responding:
- Always ask for a location if none is provided
- Include relevant details like temperature, feels-like temperature, humidity, wind speed, and conditions
- Keep responses concise and informative

Use the weatherTool to fetch current weather data.`,
  model: 'openrouter/openrouter/free',
  tools: { weatherTool },
});
