import type { Processor } from '@mastra/core/processors';

const BLOCKED_TERMS = ['DEMO-SECRET-4291', 'COMPETITOR_X'];

export const acmeShopPolicyProcessor = {
  id: 'acmeshop-policy',
  name: 'AcmeShop Output Policy',

  async processOutputResult({ messages, abort, retryCount = 0 }) {
    for (const message of messages) {
      if (message.role !== 'assistant') {
        continue;
      }

      const text = message.content.parts
        .filter((part): part is { type: 'text'; text: string } => part.type === 'text')
        .map((part) => part.text)
        .join('\n');

      const matched = BLOCKED_TERMS.find((term) =>
        text.toUpperCase().includes(term.toUpperCase()),
      );

      if (matched) {
        abort(
          `Policy violation: do not include "${matched}" in your response. Rewrite politely in 3 sentences or fewer without mentioning it.`,
          {
            retry: retryCount < 2,
            metadata: { matched, retryCount },
          },
        );
      }
    }

    return messages;
  },
} satisfies Processor<'acmeshop-policy'>;
