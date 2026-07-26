import { createEndpoint, Users, FriendRequests } from 'zite-integrations-backend-sdk';
import { z } from 'zod';

const userShape = z.object({
  id: z.string(),
  email: z.string(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
});

export default createEndpoint({
  authenticated: true,
  description: 'Get pending incoming friend requests, sent invites, and current friend list',
  inputSchema: z.object({}),
  outputSchema: z.object({
    incoming: z.array(z.object({ requestId: z.string(), sender: userShape })),
    friends: z.array(z.object({ requestId: z.string(), friend: userShape })),
    sentInvites: z.array(z.object({ requestId: z.string(), email: z.string() })),
  }),
  execute: async ({ context }) => {
    const myEmail = (context.user.email ?? '').toLowerCase();

    // Auto-resolve: link any email-only invites that match my email (sent before I signed up)
    const { records: pendingForMe } = await FriendRequests.findAll({
      filters: { receiverEmail: myEmail, status: 'Pending' },
    });
    await Promise.all(
      pendingForMe
        .filter(r => !r.receiver) // only if not already linked
        .map(r => FriendRequests.update({ id: r.id, record: { receiver: context.user.id, receiverEmail: '' } }))
    );

    // Pending requests where I am the receiver (linked)
    const { records: pendingIn } = await FriendRequests.findAll({
      filters: { receiver: context.user.id, status: 'Pending' },
    });

    // Accepted requests sent by me
    const { records: acceptedSent } = await FriendRequests.findAll({
      filters: { sender: context.user.id, status: 'Accepted' },
    });

    // Accepted requests received by me
    const { records: acceptedRecv } = await FriendRequests.findAll({
      filters: { receiver: context.user.id, status: 'Accepted' },
    });

    // Pending email-only invites I sent (no receiver yet)
    const { records: myInvites } = await FriendRequests.findAll({
      filters: { sender: context.user.id, status: 'Pending' },
    });
    const sentInvites = myInvites
      .filter(r => !r.receiver && r.receiverEmail)
      .map(r => ({ requestId: r.id, email: r.receiverEmail! }));

    // Gather user IDs to look up
    const userIds = new Set<string>();
    pendingIn.forEach(r => { if (r.sender) userIds.add(Array.isArray(r.sender) ? r.sender[0] : r.sender); });
    acceptedSent.forEach(r => { if (r.receiver) userIds.add(Array.isArray(r.receiver) ? r.receiver[0] : r.receiver); });
    acceptedRecv.forEach(r => { if (r.sender) userIds.add(Array.isArray(r.sender) ? r.sender[0] : r.sender); });

    const userMap = new Map<string, { id: string; email: string; firstName?: string; lastName?: string }>();
    await Promise.all([...userIds].map(async (uid) => {
      const u = await Users.findOne({ id: uid });
      if (u) userMap.set(uid, { id: u.id, email: u.email ?? '', firstName: u.firstName, lastName: u.lastName });
    }));

    const getUser = (id: string | string[] | undefined) => {
      const uid = Array.isArray(id) ? id[0] : id;
      return uid ? userMap.get(uid) : undefined;
    };

    const incoming = pendingIn.map(r => {
      const sender = getUser(r.sender);
      if (!sender) return null;
      return { requestId: r.id, sender };
    }).filter(Boolean) as { requestId: string; sender: { id: string; email: string; firstName?: string; lastName?: string } }[];

    const friends = [
      ...acceptedSent.map(r => {
        const friend = getUser(r.receiver);
        if (!friend) return null;
        return { requestId: r.id, friend };
      }),
      ...acceptedRecv.map(r => {
        const friend = getUser(r.sender);
        if (!friend) return null;
        return { requestId: r.id, friend };
      }),
    ].filter(Boolean) as { requestId: string; friend: { id: string; email: string; firstName?: string; lastName?: string } }[];

    return { incoming, friends, sentInvites };
  },
});
