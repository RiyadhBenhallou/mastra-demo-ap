import { createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { weatherAgent } from '../agents/agent';
import { weatherTool } from '../tools/weather-tool';

export const weatherWorkflow = createWorkflow({
  id: 'weather-workflow',
  description: 'Fetches current weather for a location and summarizes it with practical advice.',
  inputSchema: z.object({
    location: z.string().describe('City name'),
  }),
  outputSchema: z.object({
    text: z.string(),
  }),
})
  .tool(weatherTool)
  .map(async ({ inputData }) => ({
    prompt: `Summarize the current weather for ${inputData.location} and give brief practical advice (what to wear or bring).

Current conditions:
- Conditions: ${inputData.conditions}
- Temperature: ${inputData.temperatureCelsius}°C (feels like ${inputData.feelsLikeCelsius}°C)
- Humidity: ${inputData.humidity}%
- Wind: ${inputData.windKmph} km/h`,
  }))
  .agent(weatherAgent)
  .commit();
