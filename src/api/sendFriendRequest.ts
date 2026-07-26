import { createEndpoint, Users, FriendRequests, ZiteError } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

export default createEndpoint({
  authenticated: true,
  description: 'Send a friend request to a user by email',
  inputSchema: z.object({ email: z.string().email() }),
  outputSchema: z.object({ success: z.boolean(), message: z.string() }),
  execute: async ({ input, context }) => {
    const normalizedEmail = input.email.trim().toLowerCase();
    const myEmail = (context.user.email ?? '').toLowerCase();

    if (normalizedEmail === myEmail) {
      throw new ZiteError({ code: 'BAD_REQUEST', message: 'You cannot send a friend request to yourself.' });
    }

    // Find the target user — fetch all and compare lowercase to handle case differences
    const { records: allUsers } = await Users.findAll({ filters: {} });
    const target = allUsers.find(u => (u.email ?? '').toLowerCase() === normalizedEmail);

    // Check for existing requests (by user ID if target exists, or by receiverEmail if not)
    if (target) {
      const { records: existing } = await FriendRequests.findAll({
        filters: { sender: context.user.id, receiver: target.id },
      });
      const { records: reverse } = await FriendRequests.findAll({
        filters: { sender: target.id, receiver: context.user.id },
      });
      const all = [...existing, ...reverse];
      if (all.find(r => r.status === 'Accepted')) {
        return { success: false, message: 'You are already friends with this user.' };
      }
      if (all.find(r => r.status === 'Pending')) {
        return { success: false, message: 'A friend request already exists with this user.' };
      }

      await FriendRequests.create({
        record: { sender: context.user.id, receiver: target.id, status: 'Pending' },
      });
      return { success: true, message: `Friend request sent to ${input.email}!` };
    }

    // Target user hasn't signed up yet — check for an existing email-only invite
    const { records: existingInvites } = await FriendRequests.findAll({
      filters: { sender: context.user.id, receiverEmail: normalizedEmail, status: 'Pending' },
    });
    if (existingInvites.length > 0) {
      return { success: false, message: 'You have already invited this email address.' };
    }

    // Save the invite by email — will be linked when they sign up
    await FriendRequests.create({
      record: { sender: context.user.id, receiverEmail: normalizedEmail, status: 'Pending' },
    });
    return {
      success: true,
      message: `Invite sent to ${input.email}. They'll see your request when they sign up!`,
    };
  },
});
