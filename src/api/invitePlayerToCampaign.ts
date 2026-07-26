import { createEndpoint, Campaigns, Users, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'GM invites a friend to a campaign as a player',
  inputSchema: z.object({ campaignId: z.string(), friendUserId: z.string() }),
  outputSchema: z.object({ success: z.boolean() }),
  execute: async ({ input, context }) => {
    const campaign = await Campaigns.findOne({ id: input.campaignId });
    if (!campaign) throw new ZiteError({ code: 'NOT_FOUND', message: 'Campaign not found.' });

    const gmId = Array.isArray(campaign.gm) ? campaign.gm[0] : campaign.gm;
    if (gmId !== context.user.id) {
      throw new ZiteError({ code: 'FORBIDDEN', message: 'Only the GM can invite players.' });
    }

    // Verify the friend exists
    const friend = await Users.findOne({ id: input.friendUserId });
    if (!friend) throw new ZiteError({ code: 'NOT_FOUND', message: 'User not found.' });

    // Get existing members
    const existing = Array.isArray(campaign.members)
      ? campaign.members
      : campaign.members ? [campaign.members] : [];

    if (existing.includes(input.friendUserId)) {
      return { success: true }; // already invited
    }

    await Campaigns.update({
      id: campaign.id,
      record: { members: [...existing, input.friendUserId] },
    });

    return { success: true };
  },
});
