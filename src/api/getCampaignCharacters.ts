import { createEndpoint, Campaigns, CampaignCharacters, Users, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'Get all characters in a campaign with their data',
  inputSchema: z.object({ campaignId: z.string() }),
  outputSchema: z.object({
    campaign: z.object({
      id: z.string(),
      name: z.string(),
      isGM: z.boolean(),
      isInvitedMember: z.boolean(),
      invitedMembers: z.array(z.object({ id: z.string(), email: z.string() })),
    }),
    characters: z.array(z.object({
      id: z.string(),
      name: z.string(),
      characterType: z.string(),
      level: z.number(),
      data: z.string(),
      playerId: z.string(),
      playerEmail: z.string(),
      canEdit: z.boolean(),
      isUnassigned: z.boolean(),
    })),
  }),
  execute: async ({ input, context }) => {
    const campaign = await Campaigns.findOne({ id: input.campaignId });
    if (!campaign) throw new ZiteError({ code: 'NOT_FOUND', message: 'Campaign not found.' });

    const gmId = Array.isArray(campaign.gm) ? campaign.gm[0] : campaign.gm;
    const isGM = gmId === context.user.id;

    const members = Array.isArray(campaign.members)
      ? campaign.members
      : campaign.members ? [campaign.members] : [];
    const isMember = members.includes(context.user.id);

    const { records: allCc } = await CampaignCharacters.findAll({ filters: { campaign: input.campaignId } });

    // Allow access if GM, invited member, or has a character in the campaign
    if (!isGM && !isMember) {
      const hasChar = allCc.some(cc => {
        const pid = Array.isArray(cc.player) ? cc.player[0] : cc.player;
        return pid === context.user.id;
      });
      if (!hasChar) throw new ZiteError({ code: 'FORBIDDEN', message: 'You are not part of this campaign.' });
    }

    // Look up player emails
    const playerIds = [...new Set(allCc.map(cc => {
      const p = cc.player;
      return (Array.isArray(p) ? p[0] : p) ?? '';
    }).filter(Boolean))];

    const playerMap = new Map<string, string>();
    await Promise.all(playerIds.map(async id => {
      const u = await Users.findOne({ id });
      if (u) playerMap.set(id, u.email ?? id);
    }));

    // Look up invited member emails (for GM view)
    let invitedMembers: { id: string; email: string }[] = [];
    if (isGM && members.length > 0) {
      const memberUsers = await Promise.all(members.map((id: string) => Users.findOne({ id })));
      invitedMembers = memberUsers
        .filter((u): u is NonNullable<typeof u> => Boolean(u))
        .map(u => ({ id: u.id, email: u.email ?? u.id }));
    }

    const typeMap: Record<string, string> = { 'normal': 'normal', 'star wars': 'starwars', 'gm/npc': 'gm' };

    const characters = allCc.map(cc => {
      const playerId = (Array.isArray(cc.player) ? cc.player[0] : cc.player) ?? '';
      const isUnassigned = !playerId;
      const isPlayer = playerId === context.user.id;
      const canEdit = isGM || isPlayer;

      let level = 0;
      let characterType = 'normal';
      try {
        const parsed = JSON.parse(cc.characterData ?? '{}');
        level = parsed.level ?? 0;
        characterType = typeMap[String(parsed.characterType ?? '').toLowerCase()] ?? parsed.characterType ?? 'normal';
      } catch { /* ignore */ }

      return {
        id: cc.id,
        name: cc.characterName ?? 'Unnamed',
        characterType,
        level,
        data: cc.characterData ?? '{}',
        playerId,
        playerEmail: isUnassigned ? '' : (playerMap.get(playerId) ?? playerId),
        canEdit,
        isUnassigned,
      };
    });

    return {
      campaign: { id: campaign.id, name: campaign.campaignName ?? 'Unnamed', isGM, isInvitedMember: isMember, invitedMembers },
      characters,
    };
  },
});
