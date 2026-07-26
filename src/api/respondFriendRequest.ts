import { createEndpoint, FriendRequests, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'Accept or decline a friend request',
  inputSchema: z.object({ requestId: z.string(), accept: z.boolean() }),
  outputSchema: z.object({ success: z.boolean() }),
  execute: async ({ input, context }) => {
    const request = await FriendRequests.findOne({ id: input.requestId });
    if (!request) throw new ZiteError({ code: 'NOT_FOUND', message: 'Friend request not found.' });

    const receiver = Array.isArray(request.receiver) ? request.receiver[0] : request.receiver;
    if (receiver !== context.user.id) {
      throw new ZiteError({ code: 'FORBIDDEN', message: 'You cannot respond to this request.' });
    }

    await FriendRequests.update({
      id: input.requestId,
      record: { status: input.accept ? 'Accepted' : 'Declined' },
    });

    return { success: true };
  },
});
