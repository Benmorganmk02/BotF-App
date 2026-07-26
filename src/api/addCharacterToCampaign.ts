import { createEndpoint, Campaigns, Characters, CampaignCharacters, FriendRequests, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'GM adds a character to a campaign, creating a campaign copy',
  inputSchema: z.object({ campaignId: z.string(), characterId: z.string() }),
  outputSchema: z.object({ campaignCharacterId: z.string() }),
  execute: async ({ input, context }) => {
    // Verify the user is the GM
    const campaign = await Campaigns.findOne({ id: input.campaignId });
    if (!campaign) throw new ZiteError({ code: 'NOT_FOUND', message: 'Campaign not found.' });

    const gmId = Array.isArray(campaign.gm) ? campaign.gm[0] : campaign.gm;
    if (gmId !== context.user.id) {
      throw new ZiteError({ code: 'FORBIDDEN', message: 'Only the GM can add characters to this campaign.' });
    }

    // Get the original character
    const original = await Characters.findOne({ id: input.characterId });
    if (!original) throw new ZiteError({ code: 'NOT_FOUND', message: 'Character not found.' });

    const ownerId = Array.isArray(original.owner) ? original.owner[0] : original.owner;

    // Verify the character owner is a friend (unless they are adding their own)
    if (ownerId && ownerId !== context.user.id) {
      const { records: sent } = await FriendRequests.findAll({
        filters: { sender: context.user.id, receiver: ownerId, status: 'Accepted' },
      });
      const { records: recv } = await FriendRequests.findAll({
        filters: { sender: ownerId, receiver: context.user.id, status: 'Accepted' },
      });
      if (sent.length === 0 && recv.length === 0) {
        throw new ZiteError({ code: 'FORBIDDEN', message: 'You can only add characters from friends.' });
      }
    }

    // Check it's not already in the campaign
    const { records: existing } = await CampaignCharacters.findAll({
      filters: { campaign: input.campaignId, originalCharacter: input.characterId },
    });
    if (existing.length > 0) {
      throw new ZiteError({ code: 'CONFLICT', message: 'This character is already in the campaign.' });
    }

    // Create the campaign copy
    const cc = await CampaignCharacters.create({
      record: {
        characterName: original.characterName,
        campaign: input.campaignId,
        originalCharacter: input.characterId,
        player: ownerId,
        characterData: original.characterData ?? '{}',
      },
    });

    return { campaignCharacterId: cc.id };
  },
});
