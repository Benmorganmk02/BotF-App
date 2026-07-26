import { createEndpoint, Campaigns } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'Create a new campaign (user becomes the GM)',
  inputSchema: z.object({ name: z.string().min(1) }),
  outputSchema: z.object({ campaignId: z.string(), name: z.string() }),
  execute: async ({ input, context }) => {
    const campaign = await Campaigns.create({
      record: { campaignName: input.name, gm: context.user.id },
    });
    return { campaignId: campaign.id, name: campaign.campaignName ?? input.name };
  },
});
