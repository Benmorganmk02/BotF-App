import { createEndpoint, Campaigns, Characters, CampaignCharacters, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'Invited player adds one of their own characters to a campaign',
  inputSchema: z.object({ campaignId: z.string(), characterId: z.string() }),
  outputSchema: z.object({ campaignCharacterId: z.string() }),
  execute: async ({ input, context }) => {
    const campaign = await Campaigns.findOne({ id: input.campaignId });
    if (!campaign) throw new ZiteError({ code: 'NOT_FOUND', message: 'Campaign not found.' });

    const gmId = Array.isArray(campaign.gm) ? campaign.gm[0] : campaign.gm;
    const isGM = gmId === context.user.id;
    const members = Array.isArray(campaign.members)
      ? campaign.members
      : campaign.members ? [campaign.members] : [];
    const isMember = members.includes(context.user.id);

    if (!isGM && !isMember) {
      throw new ZiteError({ code: 'FORBIDDEN', message: 'You are not a member of this campaign.' });
    }

    // Verify character ownership
    const character = await Characters.findOne({ id: input.characterId });
    if (!character) throw new ZiteError({ code: 'NOT_FOUND', message: 'Character not found.' });

    const ownerId = Array.isArray(character.owner) ? character.owner[0] : character.owner;
    if (ownerId !== context.user.id) {
      throw new ZiteError({ code: 'FORBIDDEN', message: 'You can only add your own characters.' });
    }

    // Check not already in campaign
    const { records: existing } = await CampaignCharacters.findAll({
      filters: { campaign: input.campaignId, originalCharacter: input.characterId },
    });
    if (existing.length > 0) {
      throw new ZiteError({ code: 'CONFLICT', message: 'This character is already in the campaign.' });
    }

    const cc = await CampaignCharacters.create({
      record: {
        characterName: character.characterName,
        campaign: input.campaignId,
        originalCharacter: input.characterId,
        player: context.user.id,
        characterData: character.characterData ?? '{}',
      },
    });

    return { campaignCharacterId: cc.id };
  },
});
