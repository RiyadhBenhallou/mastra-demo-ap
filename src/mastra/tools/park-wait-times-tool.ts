import { createTool } from '@mastra/core/tools';
import { z } from 'zod';

interface QueueTimesPark {
  id: number;
  name: string;
  country: string;
  continent: string;
  timezone: string;
}

interface QueueTimesGroup {
  id: number;
  name: string;
  parks: QueueTimesPark[];
}

interface QueueTimesRide {
  id: number;
  name: string;
  is_open: boolean;
  wait_time: number;
  last_updated: string;
}

interface QueueTimesResponse {
  lands: Array<{
    id: number;
    name: string;
    rides: QueueTimesRide[];
  }>;
  rides: QueueTimesRide[];
}

const rideSchema = z.object({
  name: z.string(),
  isOpen: z.boolean(),
  waitMinutes: z.number(),
  lastUpdated: z.string(),
});

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function findMatchingParks(
  parks: QueueTimesPark[],
  query: string,
): { match: QueueTimesPark | null; suggestions: string[] } {
  const normalizedQuery = normalize(query);
  const queryTokens = normalizedQuery.split(' ').filter(Boolean);

  const exact = parks.find((p) => normalize(p.name) === normalizedQuery);
  if (exact) {
    return { match: exact, suggestions: [] };
  }

  const contains = parks.filter((p) => normalize(p.name).includes(normalizedQuery));
  if (contains.length === 1) {
    return { match: contains[0], suggestions: [] };
  }
  if (contains.length > 1) {
    // Prefer the shortest (most specific) match when multiple parks include the query.
    const sorted = [...contains].sort((a, b) => a.name.length - b.name.length);
    return { match: sorted[0], suggestions: sorted.slice(1, 6).map((p) => p.name) };
  }

  const scored = parks
    .map((p) => {
      const nameTokens = new Set(normalize(p.name).split(' ').filter(Boolean));
      const overlap = queryTokens.filter((t) => nameTokens.has(t)).length;
      return { park: p, overlap };
    })
    .filter((entry) => entry.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap || a.park.name.length - b.park.name.length);

  if (scored.length > 0 && scored[0].overlap === queryTokens.length) {
    return { match: scored[0].park, suggestions: scored.slice(1, 6).map((s) => s.park.name) };
  }

  return { match: null, suggestions: scored.slice(0, 8).map((s) => s.park.name) };
}

export const parkWaitTimesTool = createTool({
  id: 'get-park-wait-times',
  description:
    'Look up live ride wait times and open/closed status for a theme park by name using Queue-Times.com.',
  inputSchema: z.object({
    parkName: z
      .string()
      .describe('Name of the theme park, e.g. "Magic Kingdom", "Disneyland Paris", "Europa-Park"'),
  }),
  outputSchema: z.object({
    found: z.boolean(),
    park: z
      .object({
        id: z.number(),
        name: z.string(),
        country: z.string(),
        timezone: z.string(),
      })
      .nullable(),
    suggestions: z.array(z.string()),
    attribution: z.string(),
    lands: z.array(
      z.object({
        name: z.string(),
        rides: z.array(rideSchema),
      }),
    ),
    unassignedRides: z.array(rideSchema),
  }),
  execute: async ({ parkName }, { abortSignal }) => {
    const parksResponse = await fetch('https://queue-times.com/parks.json', {
      signal: abortSignal,
    });

    if (!parksResponse.ok) {
      throw new Error(`Failed to fetch park list (${parksResponse.status})`);
    }

    const groups = (await parksResponse.json()) as QueueTimesGroup[];
    const allParks = groups.flatMap((g) => g.parks);
    const { match, suggestions } = findMatchingParks(allParks, parkName);

    if (!match) {
      return {
        found: false,
        park: null,
        suggestions,
        attribution: 'Powered by Queue-Times.com (https://queue-times.com)',
        lands: [],
        unassignedRides: [],
      };
    }

    const waitTimesResponse = await fetch(
      `https://queue-times.com/parks/${match.id}/queue_times.json`,
      { signal: abortSignal },
    );

    if (!waitTimesResponse.ok) {
      throw new Error(`Failed to fetch wait times for "${match.name}" (${waitTimesResponse.status})`);
    }

    const data = (await waitTimesResponse.json()) as QueueTimesResponse;

    const mapRide = (ride: QueueTimesRide) => ({
      name: ride.name,
      isOpen: ride.is_open,
      waitMinutes: ride.wait_time,
      lastUpdated: ride.last_updated,
    });

    return {
      found: true,
      park: {
        id: match.id,
        name: match.name,
        country: match.country,
        timezone: match.timezone,
      },
      suggestions,
      attribution: 'Powered by Queue-Times.com (https://queue-times.com)',
      lands: (data.lands ?? []).map((land) => ({
        name: land.name,
        rides: (land.rides ?? []).map(mapRide),
      })),
      unassignedRides: (data.rides ?? []).map(mapRide),
    };
  },
});
