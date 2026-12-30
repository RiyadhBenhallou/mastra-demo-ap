import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';

const resourceTypeSchema = z.enum(['comment', 'user']);

const postSchema = z.object({
  userId: z.number(),
  id: z.number(),
  title: z.string(),
  body: z.string(),
});

const fetchPostStep = createStep({
  id: 'fetch-post-by-id',
  description: 'Fetches a post by ID from JSONPlaceholder.',
  inputSchema: z.object({
    id: z.number().int().positive().describe('Resource ID to fetch from JSONPlaceholder'),
  }),
  outputSchema: z.object({
    id: z.number(),
    post: postSchema,
  }),
  execute: async ({ inputData, abortSignal }) => {
    const response = await fetch(
      `https://jsonplaceholder.typicode.com/posts/${inputData.id}`,
      { signal: abortSignal },
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch post ${inputData.id} (${response.status})`);
    }

    const post = postSchema.parse(await response.json());

    return {
      id: inputData.id,
      post,
    };
  },
});

const chooseResourceStep = createStep({
  id: 'choose-resource',
  description: 'Pauses and asks the user whether to fetch a comment or user by the same ID.',
  inputSchema: z.object({
    id: z.number(),
    post: postSchema,
  }),
  suspendSchema: z.object({
    message: z.string(),
    id: z.number(),
    options: z.array(resourceTypeSchema),
  }),
  resumeSchema: z.object({
    resource: resourceTypeSchema.describe('Choose "comment" or "user" to fetch by that ID'),
  }),
  outputSchema: z.object({
    id: z.number(),
    post: postSchema,
    resource: resourceTypeSchema,
  }),
  execute: async ({ inputData, resumeData, suspend }) => {
    const resource = resumeData?.resource;

    if (!resource) {
      return await suspend({
        message: `Fetched post #${inputData.id} ("${inputData.post.title}"). Which resource would you like to fetch by ID ${inputData.id}?`,
        id: inputData.id,
        options: ['comment', 'user'],
      });
    }

    return {
      id: inputData.id,
      post: inputData.post,
      resource,
    };
  },
});

const fetchResourceStep = createStep({
  id: 'fetch-selected-resource',
  description: 'Fetches the selected JSONPlaceholder resource (comment or user) by ID.',
  inputSchema: z.object({
    id: z.number(),
    post: postSchema,
    resource: resourceTypeSchema,
  }),
  outputSchema: z.object({
    id: z.number(),
    resource: resourceTypeSchema,
    post: postSchema,
    result: z.record(z.string(), z.unknown()),
  }),
  execute: async ({ inputData, abortSignal }) => {
    const endpoint = inputData.resource === 'comment' ? 'comments' : 'users';
    const response = await fetch(
      `https://jsonplaceholder.typicode.com/${endpoint}/${inputData.id}`,
      { signal: abortSignal },
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch ${inputData.resource} ${inputData.id} (${response.status})`,
      );
    }

    const result = (await response.json()) as Record<string, unknown>;

    return {
      id: inputData.id,
      resource: inputData.resource,
      post: inputData.post,
      result,
    };
  },
});

export const jsonplaceholderWorkflow = createWorkflow({
  id: 'jsonplaceholder-workflow',
  description:
    'Fetches a post by ID from JSONPlaceholder, asks whether to fetch a comment or user by that ID, and returns the result.',
  inputSchema: z.object({
    id: z.number().int().positive().describe('ID to fetch from JSONPlaceholder'),
  }),
  outputSchema: z.object({
    id: z.number(),
    resource: resourceTypeSchema,
    post: postSchema,
    result: z.record(z.string(), z.unknown()),
  }),
})
  .then(fetchPostStep)
  .then(chooseResourceStep)
  .then(fetchResourceStep)
  .commit();
