import { createEndpoint, Campaigns, Characters, CampaignCharacters, FriendRequests, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

const typeMap: Record<string, string> = { normal: 'Normal', starwars: 'Star Wars', gm: 'GM/NPC' };

export default createEndpoint({
  authenticated: true,
  description: 'GM creates a new character, optionally assigning it to a friend or themselves, and adds it to the campaign',
  inputSchema: z.object({
    campaignId: z.string(),
    assigneeId: z.string().optional(), // if omitted, character is unassigned
    name: z.string().min(1),
    playerName: z.string().optional(),
    characterType: z.enum(['normal', 'starwars', 'gm']),
    data: z.string(),
  }),
  outputSchema: z.object({ campaignCharacterId: z.string() }),
  execute: async ({ input, context }) => {
    // Verify the caller is the GM
    const campaign = await Campaigns.findOne({ id: input.campaignId });
    if (!campaign) throw new ZiteError({ code: 'NOT_FOUND', message: 'Campaign not found.' });

    const gmId = Array.isArray(campaign.gm) ? campaign.gm[0] : campaign.gm;
    if (gmId !== context.user.id) {
      throw new ZiteError({ code: 'FORBIDDEN', message: 'Only the GM can create and assign characters.' });
    }

    const assigneeId = input.assigneeId;

    // If assigning to someone else, verify friendship
    if (assigneeId && assigneeId !== context.user.id) {
      const { records: sent } = await FriendRequests.findAll({
        filters: { sender: context.user.id, receiver: assigneeId, status: 'Accepted' },
      });
      const { records: recv } = await FriendRequests.findAll({
        filters: { sender: assigneeId, receiver: context.user.id, status: 'Accepted' },
      });
      if (sent.length === 0 && recv.length === 0) {
        throw new ZiteError({ code: 'FORBIDDEN', message: 'You can only assign characters to friends.' });
      }
    }

    let originalCharacterId: string | undefined;

    if (assigneeId) {
      // Create the character owned by the assignee
      const character = await Characters.create({
        record: {
          characterName: input.name,
          characterType: (typeMap[input.characterType] ?? 'Normal') as 'Normal' | 'Star Wars' | 'GM/NPC',
          level: 0,
          characterData: input.data,
          owner: assigneeId,
        },
      });
      originalCharacterId = character.id;
    }

    // Create the campaign copy (player/originalCharacter may be empty if unassigned)
    const cc = await CampaignCharacters.create({
      record: {
        characterName: input.name,
        campaign: input.campaignId,
        ...(originalCharacterId ? { originalCharacter: originalCharacterId } : {}),
        ...(assigneeId ? { player: assigneeId } : {}),
        characterData: input.data,
      },
    });

    return { campaignCharacterId: cc.id };
  },
});
