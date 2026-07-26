import { createEndpoint, CampaignCharacters, Campaigns, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'Save campaign character data (GM or owning player can edit)',
  inputSchema: z.object({
    campaignCharacterId: z.string(),
    name: z.string(),
    characterType: z.string(),
    level: z.number(),
    data: z.string(),
  }),
  outputSchema: z.object({ success: z.boolean() }),
  execute: async ({ input, context }) => {
    const cc = await CampaignCharacters.findOne({ id: input.campaignCharacterId });
    if (!cc) throw new ZiteError({ code: 'NOT_FOUND', message: 'Campaign character not found.' });

    const playerId = Array.isArray(cc.player) ? cc.player[0] : cc.player;
    const isPlayer = playerId === context.user.id;

    // Check if GM
    const campaignId = Array.isArray(cc.campaign) ? cc.campaign[0] : cc.campaign;
    let isGM = false;
    if (campaignId) {
      const campaign = await Campaigns.findOne({ id: campaignId });
      const gmId = campaign ? (Array.isArray(campaign.gm) ? campaign.gm[0] : campaign.gm) : undefined;
      isGM = gmId === context.user.id;
    }

    if (!isPlayer && !isGM) {
      throw new ZiteError({ code: 'FORBIDDEN', message: 'Only the GM or the player can edit this character.' });
    }

    await CampaignCharacters.update({
      id: input.campaignCharacterId,
      record: { characterName: input.name, characterData: input.data },
    });

    return { success: true };
  },
});
