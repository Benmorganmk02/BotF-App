import { createEndpoint, Characters } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

const typeMap: Record<string, string> = { normal: 'Normal', starwars: 'Star Wars', gm: 'GM/NPC' };

export default createEndpoint({
  authenticated: true,
  description: 'Create or update a character in the cloud',
  inputSchema: z.object({
    cloudId: z.string().optional(),
    name: z.string(),
    characterType: z.string(),
    level: z.number(),
    data: z.string(),
  }),
  outputSchema: z.object({ cloudId: z.string() }),
  execute: async ({ input, context }) => {
    const fields = {
      characterName: input.name,
      characterType: (typeMap[input.characterType] ?? 'Normal') as 'Normal' | 'Star Wars' | 'GM/NPC',
      level: input.level,
      characterData: input.data,
    };
    if (input.cloudId) {
      await Characters.update({ id: input.cloudId, record: fields });
      return { cloudId: input.cloudId };
    } else {
      const record = await Characters.create({ record: { ...fields, owner: context.user.id } });
      return { cloudId: record.id };
    }
  },
});
