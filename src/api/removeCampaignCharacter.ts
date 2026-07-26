import { createEndpoint, CampaignCharacters, Campaigns, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'GM removes a character from a campaign',
  inputSchema: z.object({ campaignCharacterId: z.string() }),
  outputSchema: z.object({ success: z.boolean() }),
  execute: async ({ input, context }) => {
    const cc = await CampaignCharacters.findOne({ id: input.campaignCharacterId });
    if (!cc) throw new ZiteError({ code: 'NOT_FOUND', message: 'Campaign character not found.' });

    const campaignId = Array.isArray(cc.campaign) ? cc.campaign[0] : cc.campaign;
    if (!campaignId) throw new ZiteError({ code: 'BAD_REQUEST', message: 'No campaign linked.' });

    const campaign = await Campaigns.findOne({ id: campaignId });
    const gmId = campaign ? (Array.isArray(campaign.gm) ? campaign.gm[0] : campaign.gm) : undefined;
    if (gmId !== context.user.id) {
      throw new ZiteError({ code: 'FORBIDDEN', message: 'Only the GM can remove characters from a campaign.' });
    }

    await CampaignCharacters.delete({ id: input.campaignCharacterId });
    return { success: true };
  },
});
