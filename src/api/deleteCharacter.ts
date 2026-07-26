import { createEndpoint, Characters } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'Delete a character from the cloud',
  inputSchema: z.object({ cloudId: z.string() }),
  outputSchema: z.object({ success: z.boolean() }),
  execute: async ({ input }) => {
    await Characters.delete({ id: input.cloudId });
    return { success: true };
  },
});
