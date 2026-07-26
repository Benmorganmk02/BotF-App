import { createEndpoint, Campaigns, CampaignCharacters, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'Delete a campaign and all its characters (GM only)',
  inputSchema: z.object({ campaignId: z.string() }),
  outputSchema: z.object({ success: z.boolean() }),
  execute: async ({ input, context }) => {
    const campaign = await Campaigns.findOne({ id: input.campaignId });
    if (!campaign) throw new ZiteError({ code: 'NOT_FOUND', message: 'Campaign not found.' });

    const gmId = Array.isArray(campaign.gm) ? campaign.gm[0] : campaign.gm;
    if (gmId !== context.user.id) {
      throw new ZiteError({ code: 'FORBIDDEN', message: 'Only the GM can delete this campaign.' });
    }

    // Delete all campaign characters first
    const { records } = await CampaignCharacters.findAll({ filters: { campaign: input.campaignId } });
    await Promise.all(records.map(cc => CampaignCharacters.delete({ id: cc.id })));

    await Campaigns.delete({ id: input.campaignId });
    return { success: true };
  },
});
