import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

export const weatherTool = createTool({
  id: 'weather-tool',
  description: 'Get current weather for a location',
  inputSchema: z.object({
    location: z.string().describe('City name'),
  }),
  outputSchema: z.object({
    location: z.string(),
    temperatureCelsius: z.number(),
    feelsLikeCelsius: z.number(),
    humidity: z.number(),
    windKmph: z.number(),
    conditions: z.string(),
  }),
  execute: async ({ location }, { abortSignal }) => {
    const response = await fetch(
      `https://wttr.in/${encodeURIComponent(location)}?format=j1`,
      { signal: abortSignal },
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch weather for "${location}" (${response.status})`);
    }

    const data = await response.json();
    const current = data.current_condition?.[0];

    if (!current) {
      throw new Error(`No weather data found for "${location}"`);
    }

    return {
      location,
      temperatureCelsius: Number(current.temp_C),
      feelsLikeCelsius: Number(current.FeelsLikeC),
      humidity: Number(current.humidity),
      windKmph: Number(current.windspeedKmph),
      conditions: current.weatherDesc?.[0]?.value ?? 'Unknown',
    };
  },
});
