import { createEndpoint, Campaigns, CampaignCharacters, Users } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'Get all campaigns the user is involved in (as GM, player, or invited member)',
  inputSchema: z.object({}),
  outputSchema: z.object({
    campaigns: z.array(z.object({
      id: z.string(),
      name: z.string(),
      isGM: z.boolean(),
      gmEmail: z.string().optional(),
      characterCount: z.number(),
    })),
  }),
  execute: async ({ context }) => {
    // Campaigns where user is GM
    const { records: gmCampaigns } = await Campaigns.findAll({ filters: { gm: context.user.id } });
    const gmCampaignIds = new Set(gmCampaigns.map(c => c.id));

    // Campaign characters where user is the player
    const { records: myChars } = await CampaignCharacters.findAll({ filters: { player: context.user.id } });
    const playerCampaignIds = [...new Set(myChars.map(cc => {
      const c = cc.campaign;
      return Array.isArray(c) ? c[0] : c;
    }).filter(Boolean) as string[])];

    // Campaigns where user is an invited member
    const { records: memberCampaigns } = await Campaigns.findAll({ filters: { members: context.user.id } });
    const memberCampaignIds = memberCampaigns.map(c => c.id);

    // Combine player and member campaign IDs, exclude GM campaigns
    const playerOrMemberIds = [...new Set([...playerCampaignIds, ...memberCampaignIds])].filter(id => !gmCampaignIds.has(id));

    const playerCampaignRecords = await Promise.all(
      playerOrMemberIds.map(id => Campaigns.findOne({ id }))
    );

    // Get character counts
    const allCampaignIds = [...gmCampaigns.map(c => c.id), ...playerOrMemberIds];
    const charCounts = new Map<string, number>();
    await Promise.all(allCampaignIds.map(async (campaignId) => {
      const { records } = await CampaignCharacters.findAll({ filters: { campaign: campaignId } });
      charCounts.set(campaignId, records.length);
    }));

    // Look up GM names for player/member campaigns
    const gmUserIds = new Set<string>();
    playerCampaignRecords.forEach(c => {
      if (c?.gm) { const id = Array.isArray(c.gm) ? c.gm[0] : c.gm; if (id) gmUserIds.add(id); }
    });
    const gmUsers = new Map<string, string>();
    await Promise.all([...gmUserIds].map(async id => {
      const u = await Users.findOne({ id });
      if (u) gmUsers.set(id, u.email ?? id);
    }));

    const gmResult = gmCampaigns.map(c => ({
      id: c.id, name: c.campaignName ?? 'Unnamed', isGM: true, characterCount: charCounts.get(c.id) ?? 0,
    }));

    const playerResult = playerCampaignRecords.filter(Boolean).map(c => {
      const gmId = c!.gm ? (Array.isArray(c!.gm) ? c!.gm[0] : c!.gm) : undefined;
      return {
        id: c!.id, name: c!.campaignName ?? 'Unnamed', isGM: false,
        gmEmail: gmId ? gmUsers.get(gmId) : undefined,
        characterCount: charCounts.get(c!.id) ?? 0,
      };
    });

    return { campaigns: [...gmResult, ...playerResult] };
  },
});
