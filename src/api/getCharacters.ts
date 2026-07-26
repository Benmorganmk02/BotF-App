import { createEndpoint, Characters } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'Get all characters for the current user',
  inputSchema: z.object({}),
  outputSchema: z.object({
    characters: z.array(z.object({
      cloudId: z.string(),
      name: z.string(),
      characterType: z.string(),
      level: z.number(),
      data: z.string(),
    })),
  }),
  execute: async ({ context }) => {
    const { records } = await Characters.findAll({ filters: { owner: context.user.id } });
    return {
      characters: records.map(r => ({
        cloudId: r.id,
        name: r.characterName ?? 'Unnamed',
        characterType: ({ 'normal': 'normal', 'star wars': 'starwars', 'gm/npc': 'gm' } as Record<string, string>)[(r.characterType ?? 'normal').toLowerCase()] ?? 'normal',
        level: r.level ?? 0,
        data: r.characterData ?? '{}',
      })),
    };
  },
});
