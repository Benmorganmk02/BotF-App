import { createEndpoint, FriendRequests, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'Remove a friend (delete the accepted friend request)',
  inputSchema: z.object({ requestId: z.string() }),
  outputSchema: z.object({ success: z.boolean() }),
  execute: async ({ input, context }) => {
    const request = await FriendRequests.findOne({ id: input.requestId });
    if (!request) throw new ZiteError({ code: 'NOT_FOUND', message: 'Friend record not found.' });

    const sender = Array.isArray(request.sender) ? request.sender[0] : request.sender;
    const receiver = Array.isArray(request.receiver) ? request.receiver[0] : request.receiver;
    if (sender !== context.user.id && receiver !== context.user.id) {
      throw new ZiteError({ code: 'FORBIDDEN', message: 'You cannot remove this friend.' });
    }

    await FriendRequests.delete({ id: input.requestId });
    return { success: true };
  },
});
