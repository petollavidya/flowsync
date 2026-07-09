const asyncHandler = require('express-async-handler');
const prisma = require('../utils/prisma');
const { rankBoardTasks, suggestDueDate, summarizeComments } = require('../services/aiService');

/**
 * @route   GET /api/boards/:boardId/ai/prioritize
 * @desc    Returns all tasks on the board ranked by AI priority score,
 *          with reasoning. Also persists aiScore/aiReasoning on each task.
 */
const prioritizeBoard = asyncHandler(async (req, res) => {
  const { boardId } = req.params;

  const lists = await prisma.taskList.findMany({
    where: { boardId },
    include: {
      tasks: {
        where: { status: { not: 'DONE' } },
        include: {
          dependsOn: { include: { dependsOnTask: { select: { status: true } } } },
        },
      },
    },
  });

  const tasks = lists.flatMap((list) =>
    list.tasks.map((task) => ({
      ...task,
      listName: list.name,
      openBlockingCount: task.dependsOn.filter((d) => d.dependsOnTask.status !== 'DONE').length,
    }))
  );

  const ranked = rankBoardTasks(tasks);

  // Persist scores for display elsewhere on the board
  await Promise.all(
    ranked.map((t) =>
      prisma.task.update({
        where: { id: t.id },
        data: { aiScore: t.aiScore, aiReasoning: t.aiReasoning },
      })
    )
  );

  res.json(
    ranked.map((t) => ({
      id: t.id,
      title: t.title,
      listName: t.listName,
      priority: t.priority,
      dueDate: t.dueDate,
      status: t.status,
      aiScore: t.aiScore,
      aiReasoning: t.aiReasoning,
    }))
  );
});

/**
 * @route   GET /api/tasks/:taskId/ai/due-date-suggestion
 * @desc    Suggests a due date for a task based on effort, dependencies, and team workload
 */
const suggestTaskDueDate = asyncHandler(async (req, res) => {
  const { taskId } = req.params;

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      dependsOn: { include: { dependsOnTask: { select: { dueDate: true, status: true } } } },
      list: { select: { boardId: true } },
    },
  });

  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }

  const dependencyDueDates = task.dependsOn
    .filter((d) => d.dependsOnTask.status !== 'DONE' && d.dependsOnTask.dueDate)
    .map((d) => d.dependsOnTask.dueDate);

  // Build team workload map: count of tasks due per day across the board
  const boardTasks = await prisma.task.findMany({
    where: {
      list: { boardId: task.list.boardId },
      dueDate: { not: null },
      status: { not: 'DONE' },
    },
    select: { dueDate: true },
  });

  const teamLoadByDate = {};
  boardTasks.forEach((t) => {
    const iso = t.dueDate.toISOString().split('T')[0];
    teamLoadByDate[iso] = (teamLoadByDate[iso] || 0) + 1;
  });

  const { suggestedDate, reasoning } = suggestDueDate(task, { dependencyDueDates, teamLoadByDate });

  res.json({ suggestedDate, reasoning });
});

/**
 * @route   GET /api/tasks/:taskId/ai/summary
 * @desc    Returns an extractive summary of the task's comment thread
 */
const getTaskSummary = asyncHandler(async (req, res) => {
  const { taskId } = req.params;

  const comments = await prisma.comment.findMany({
    where: { taskId },
    orderBy: { createdAt: 'asc' },
    include: { author: { select: { name: true } } },
  });

  const formatted = comments.map((c) => ({
    authorName: c.author.name,
    content: c.content,
    createdAt: c.createdAt,
  }));

  const { summary } = summarizeComments(formatted);

  res.json({ summary, commentCount: comments.length });
});

module.exports = { prioritizeBoard, suggestTaskDueDate, getTaskSummary };
