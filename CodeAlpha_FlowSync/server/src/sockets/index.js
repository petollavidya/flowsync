const { verifyToken } = require('../utils/jwt');
const prisma = require('../utils/prisma');

/**
 * In-memory presence tracker: boardId -> Map<socketId, { userId, name, avatarUrl, cursor }>
 * NOTE: For multi-instance deployments, replace with Redis adapter + shared store.
 */
const boardPresence = new Map();

function getPresenceList(boardId) {
  const map = boardPresence.get(boardId);
  if (!map) return [];
  return Array.from(map.values());
}

function initSocket(io) {
  // Authenticate socket connections via JWT (sent in handshake auth)
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));
      const decoded = verifyToken(token);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', async (socket) => {
    let currentBoardId = null;

    // Fetch user profile once for presence broadcasts
    const user = await prisma.user.findUnique({
      where: { id: socket.userId },
      select: { id: true, name: true, avatarUrl: true },
    });

    /**
     * Client joins a board's real-time room.
     */
    socket.on('board:join', (boardId) => {
      if (currentBoardId) {
        socket.leave(`board:${currentBoardId}`);
        const prevMap = boardPresence.get(currentBoardId);
        if (prevMap) {
          prevMap.delete(socket.id);
          io.to(`board:${currentBoardId}`).emit('presence:update', getPresenceList(currentBoardId));
        }
      }

      currentBoardId = boardId;
      socket.join(`board:${boardId}`);

      if (!boardPresence.has(boardId)) boardPresence.set(boardId, new Map());
      boardPresence.get(boardId).set(socket.id, {
        socketId: socket.id,
        userId: user.id,
        name: user.name,
        avatarUrl: user.avatarUrl,
        cursor: null,
      });

      io.to(`board:${boardId}`).emit('presence:update', getPresenceList(boardId));
    });

    /**
     * Broadcast live cursor position to others on the same board.
     * payload: { x, y } (relative coordinates, e.g. percentage of board width/height)
     */
    socket.on('cursor:move', (payload) => {
      if (!currentBoardId) return;
      const map = boardPresence.get(currentBoardId);
      if (map && map.has(socket.id)) {
        map.get(socket.id).cursor = payload;
      }
      socket.to(`board:${currentBoardId}`).emit('cursor:update', {
        socketId: socket.id,
        userId: user.id,
        name: user.name,
        cursor: payload,
      });
    });

    /**
     * Notify others that a task card was moved (drag-and-drop).
     * The actual DB update happens via REST (PATCH /api/tasks/:id/move);
     * this event is purely for instant UI sync across clients.
     */
    socket.on('task:moved', (payload) => {
      if (!currentBoardId) return;
      socket.to(`board:${currentBoardId}`).emit('task:moved', payload);
    });

    /**
     * Notify others that a task was created/updated/deleted, so they can refetch or patch state.
     */
    socket.on('task:changed', (payload) => {
      if (!currentBoardId) return;
      socket.to(`board:${currentBoardId}`).emit('task:changed', payload);
    });

    /**
     * Notify others a new comment was added to a task (for live comment threads).
     */
    socket.on('comment:added', (payload) => {
      if (!currentBoardId) return;
      socket.to(`board:${currentBoardId}`).emit('comment:added', payload);
    });

    socket.on('disconnect', () => {
      if (currentBoardId) {
        const map = boardPresence.get(currentBoardId);
        if (map) {
          map.delete(socket.id);
          io.to(`board:${currentBoardId}`).emit('presence:update', getPresenceList(currentBoardId));
        }
      }
    });
  });
}

/**
 * Emit a notification event directly to a specific user's personal room.
 * Call this from controllers after creating a Notification record:
 *   const io = req.app.get('io');
 *   emitNotification(io, userId, notification);
 */
function emitNotification(io, userId, notification) {
  io.to(`user:${userId}`).emit('notification:new', notification);
}

module.exports = { initSocket, emitNotification };
