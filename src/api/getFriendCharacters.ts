import { createEndpoint, Characters, FriendRequests, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: "Get a friend's characters (read-only list)",
  inputSchema: z.object({ friendId: z.string() }),
  outputSchema: z.object({
    characters: z.array(z.object({
      cloudId: z.string(),
      name: z.string(),
      characterType: z.string(),
      level: z.number(),
      data: z.string(),
    })),
  }),
  execute: async ({ input, context }) => {
    // Verify friendship
    const { records: sent } = await FriendRequests.findAll({
      filters: { sender: context.user.id, receiver: input.friendId, status: 'Accepted' },
    });
    const { records: recv } = await FriendRequests.findAll({
      filters: { sender: input.friendId, receiver: context.user.id, status: 'Accepted' },
    });
    if (sent.length === 0 && recv.length === 0) {
      throw new ZiteError({ code: 'FORBIDDEN', message: 'You are not friends with this user.' });
    }

    const { records } = await Characters.findAll({ filters: { owner: input.friendId } });
    const typeMap: Record<string, string> = { 'normal': 'normal', 'star wars': 'starwars', 'gm/npc': 'gm' };

    return {
      characters: records.map(r => ({
        cloudId: r.id,
        name: r.characterName ?? 'Unnamed',
        characterType: typeMap[(r.characterType ?? 'normal').toLowerCase()] ?? 'normal',
        level: r.level ?? 0,
        data: r.characterData ?? '{}',
      })),
    };
  },
});
