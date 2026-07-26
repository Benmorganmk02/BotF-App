import { createEndpoint, Campaigns, Characters, CampaignCharacters, FriendRequests, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

const typeMap: Record<string, string> = { normal: 'Normal', starwars: 'Star Wars', gm: 'GM/NPC' };

export default createEndpoint({
  authenticated: true,
  description: 'GM assigns an unassigned campaign character to a player (friend or themselves)',
  inputSchema: z.object({
    campaignCharacterId: z.string(),
    assigneeId: z.string(),
  }),
  outputSchema: z.object({ success: z.boolean() }),
  execute: async ({ input, context }) => {
    // Load the campaign character
    const cc = await CampaignCharacters.findOne({ id: input.campaignCharacterId });
    if (!cc) throw new ZiteError({ code: 'NOT_FOUND', message: 'Campaign character not found.' });

    // Verify caller is the GM
    const campaignId = Array.isArray(cc.campaign) ? cc.campaign[0] : cc.campaign;
    if (!campaignId) throw new ZiteError({ code: 'BAD_REQUEST', message: 'No campaign linked.' });

    const campaign = await Campaigns.findOne({ id: campaignId });
    const gmId = campaign ? (Array.isArray(campaign.gm) ? campaign.gm[0] : campaign.gm) : undefined;
    if (gmId !== context.user.id) {
      throw new ZiteError({ code: 'FORBIDDEN', message: 'Only the GM can assign characters.' });
    }

    // Character must currently be unassigned
    const existingPlayer = Array.isArray(cc.player) ? cc.player[0] : cc.player;
    if (existingPlayer) {
      throw new ZiteError({ code: 'CONFLICT', message: 'This character is already assigned to a player.' });
    }

    // If assigning to someone else, verify friendship
    if (input.assigneeId !== context.user.id) {
      const { records: sent } = await FriendRequests.findAll({
        filters: { sender: context.user.id, receiver: input.assigneeId, status: 'Accepted' },
      });
      const { records: recv } = await FriendRequests.findAll({
        filters: { sender: input.assigneeId, receiver: context.user.id, status: 'Accepted' },
      });
      if (sent.length === 0 && recv.length === 0) {
        throw new ZiteError({ code: 'FORBIDDEN', message: 'You can only assign characters to friends.' });
      }
    }

    // Determine character type for the Characters record
    let charTypeKey = 'normal';
    try {
      const parsed = JSON.parse(cc.characterData ?? '{}');
      charTypeKey = parsed.characterType ?? 'normal';
    } catch { /* ignore */ }

    // Create an owned character record for the assignee
    const character = await Characters.create({
      record: {
        characterName: cc.characterName,
        characterType: (typeMap[charTypeKey] ?? 'Normal') as 'Normal' | 'Star Wars' | 'GM/NPC',
        level: 0,
        characterData: cc.characterData ?? '{}',
        owner: input.assigneeId,
      },
    });

    // Update the campaign character to link the player and original character
    await CampaignCharacters.update({
      id: input.campaignCharacterId,
      record: {
        player: input.assigneeId,
        originalCharacter: character.id,
      },
    });

    return { success: true };
  },
});
