const asyncHandler = require('express-async-handler');
const prisma = require('../utils/prisma');

/**
 * @route   POST /api/lists/:listId/tasks
 * @desc    Create a new task in a list (appended to end of list)
 */
const createTask = asyncHandler(async (req, res) => {
  const { title, description, priority, dueDate, startDate, estimatedHours, assigneeIds = [] } = req.body;
  const { listId } = req.params;

  if (!title) {
    res.status(400);
    throw new Error('Task title is required');
  }

  const lastTask = await prisma.task.findFirst({
    where: { listId },
    orderBy: { position: 'desc' },
  });
  const position = lastTask ? lastTask.position + 1 : 0;

  const task = await prisma.task.create({
    data: {
      title,
      description,
      priority: priority || 'MEDIUM',
      dueDate: dueDate ? new Date(dueDate) : null,
      startDate: startDate ? new Date(startDate) : null,
      estimatedHours: estimatedHours ?? null,
      position,
      listId,
      creatorId: req.user.id,
      assignees: {
        create: assigneeIds.map((userId) => ({ userId })),
      },
    },
    include: {
      assignees: { include: { user: { select: { id: true, name: true, avatarUrl: true } } } },
      labels: { include: { label: true } },
    },
  });

  await prisma.activityLog.create({
    data: { taskId: task.id, userId: req.user.id, action: 'CREATED', details: `Created task "${title}"` },
  });

  res.status(201).json(task);
});

/**
 * @route   GET /api/tasks/:taskId
 * @desc    Get full task details including comments + activity log
 */
const getTask = asyncHandler(async (req, res) => {
  const task = await prisma.task.findUnique({
    where: { id: req.params.taskId },
    include: {
      assignees: { include: { user: { select: { id: true, name: true, avatarUrl: true } } } },
      labels: { include: { label: true } },
      comments: {
        orderBy: { createdAt: 'asc' },
        include: { author: { select: { id: true, name: true, avatarUrl: true } } },
      },
      activities: {
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, name: true, avatarUrl: true } } },
        take: 20,
      },
      dependsOn: { include: { dependsOnTask: { select: { id: true, title: true, status: true, dueDate: true } } } },
      blocks: { include: { task: { select: { id: true, title: true, status: true } } } },
    },
  });

  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }

  res.json(task);
});

/**
 * @route   PATCH /api/tasks/:taskId
 * @desc    Update task fields (title, description, priority, dates, estimate)
 */
const updateTask = asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const { title, description, priority, status, dueDate, startDate, estimatedHours } = req.body;

  const existing = await prisma.task.findUnique({ where: { id: taskId } });
  if (!existing) {
    res.status(404);
    throw new Error('Task not found');
  }

  const data = {};
  if (title !== undefined) data.title = title;
  if (description !== undefined) data.description = description;
  if (priority !== undefined) data.priority = priority;
  if (dueDate !== undefined) data.dueDate = dueDate ? new Date(dueDate) : null;
  if (startDate !== undefined) data.startDate = startDate ? new Date(startDate) : null;
  if (estimatedHours !== undefined) data.estimatedHours = estimatedHours;

  if (status !== undefined && status !== existing.status) {
    data.status = status;
    if (status === 'DONE') {
      data.completedAt = new Date();
    } else {
      data.completedAt = null;
    }
  }

  const task = await prisma.task.update({
    where: { id: taskId },
    data,
    include: {
      assignees: { include: { user: { select: { id: true, name: true, avatarUrl: true } } } },
      labels: { include: { label: true } },
    },
  });

  await prisma.activityLog.create({
    data: { taskId, userId: req.user.id, action: 'UPDATED', details: 'Task details updated' },
  });

  res.json(task);
});

/**
 * @route   PATCH /api/tasks/:taskId/move
 * @desc    Move a task to a new list/position (drag-and-drop reordering).
 *          Reindexes positions in both source and destination lists.
 */
const moveTask = asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const { destinationListId, destinationIndex, sourceListId } = req.body;

  if (!destinationListId || destinationIndex === undefined) {
    res.status(400);
    throw new Error('destinationListId and destinationIndex are required');
  }

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }

  await prisma.$transaction(async (tx) => {
    // Remove from source list: shift positions of tasks after it down by 1
    const sourceList = sourceListId || task.listId;
    await tx.task.updateMany({
      where: { listId: sourceList, position: { gt: task.position } },
      data: { position: { decrement: 1 } },
    });

    // Make room in destination list: shift positions at/after destinationIndex up by 1
    await tx.task.updateMany({
      where: { listId: destinationListId, position: { gte: destinationIndex } },
      data: { position: { increment: 1 } },
    });

    // Determine new status based on destination list name (heuristic mapping)
    const destList = await tx.taskList.findUnique({ where: { id: destinationListId } });
    let newStatus = task.status;
    if (destList) {
      const nameLower = destList.name.toLowerCase();
      if (nameLower.includes('done')) newStatus = 'DONE';
      else if (nameLower.includes('review')) newStatus = 'IN_REVIEW';
      else if (nameLower.includes('progress')) newStatus = 'IN_PROGRESS';
      else if (nameLower.includes('to do') || nameLower.includes('todo') || nameLower.includes('backlog')) newStatus = 'TODO';
    }

    // Move the task itself
    await tx.task.update({
      where: { id: taskId },
      data: {
        listId: destinationListId,
        position: destinationIndex,
        status: newStatus,
        completedAt: newStatus === 'DONE' ? new Date() : (task.status === 'DONE' && newStatus !== 'DONE' ? null : task.completedAt),
      },
    });

    await tx.activityLog.create({
      data: {
        taskId,
        userId: req.user.id,
        action: 'MOVED',
        details: `Moved to "${destList ? destList.name : 'another list'}"`,
      },
    });
  });

  const updated = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      assignees: { include: { user: { select: { id: true, name: true, avatarUrl: true } } } },
      labels: { include: { label: true } },
    },
  });

  res.json(updated);
});

/**
 * @route   DELETE /api/tasks/:taskId
 */
const deleteTask = asyncHandler(async (req, res) => {
  const task = await prisma.task.findUnique({ where: { id: req.params.taskId } });
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }

  await prisma.$transaction(async (tx) => {
    await tx.task.updateMany({
      where: { listId: task.listId, position: { gt: task.position } },
      data: { position: { decrement: 1 } },
    });
    await tx.task.delete({ where: { id: task.id } });
  });

  res.json({ message: 'Task deleted' });
});

/**
 * @route   POST /api/tasks/:taskId/assignees
 * @desc    Assign a user to a task
 */
const assignUser = asyncHandler(async (req, res) => {
  const { userId } = req.body;
  const { taskId } = req.params;

  const assignment = await prisma.taskAssignee.create({
    data: { taskId, userId },
    include: { user: { select: { id: true, name: true, avatarUrl: true } } },
  });

  await prisma.activityLog.create({
    data: { taskId, userId: req.user.id, action: 'ASSIGNED', details: `Assigned ${assignment.user.name}` },
  });

  await prisma.notification.create({
    data: {
      userId,
      type: 'TASK_ASSIGNED',
      message: `You were assigned to a task`,
    },
  });

  res.status(201).json(assignment);
});

/**
 * @route   DELETE /api/tasks/:taskId/assignees/:userId
 */
const unassignUser = asyncHandler(async (req, res) => {
  const { taskId, userId } = req.params;
  await prisma.taskAssignee.delete({
    where: { taskId_userId: { taskId, userId } },
  });
  res.json({ message: 'User unassigned' });
});

/**
 * @route   POST /api/tasks/:taskId/comments
 */
const addComment = asyncHandler(async (req, res) => {
  const { content } = req.body;
  const { taskId } = req.params;

  if (!content || !content.trim()) {
    res.status(400);
    throw new Error('Comment content is required');
  }

  const comment = await prisma.comment.create({
    data: { content, taskId, authorId: req.user.id },
    include: { author: { select: { id: true, name: true, avatarUrl: true } } },
  });

  await prisma.activityLog.create({
    data: { taskId, userId: req.user.id, action: 'COMMENTED', details: 'Added a comment' },
  });

  // Simple @mention detection -> notification
  const mentionRegex = /@(\w+)/g;
  const mentions = [...content.matchAll(mentionRegex)].map((m) => m[1]);
  if (mentions.length > 0) {
    const mentionedUsers = await prisma.user.findMany({
      where: { name: { in: mentions, mode: 'insensitive' } },
      select: { id: true },
    });
    await Promise.all(
      mentionedUsers.map((u) =>
        prisma.notification.create({
          data: { userId: u.id, type: 'MENTION', message: `${req.user.name} mentioned you in a comment` },
        })
      )
    );
  }

  res.status(201).json(comment);
});

/**
 * @route   POST /api/tasks/:taskId/dependencies
 * @desc    Add a dependency: this task depends on (is blocked by) another task
 */
const addDependency = asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const { dependsOnTaskId } = req.body;

  if (taskId === dependsOnTaskId) {
    res.status(400);
    throw new Error('A task cannot depend on itself');
  }

  const dependency = await prisma.taskDependency.create({
    data: { taskId, dependsOnTaskId },
    include: { dependsOnTask: { select: { id: true, title: true, status: true, dueDate: true } } },
  });

  res.status(201).json(dependency);
});

module.exports = {
  createTask,
  getTask,
  updateTask,
  moveTask,
  deleteTask,
  assignUser,
  unassignUser,
  addComment,
  addDependency,
};
