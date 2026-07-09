const asyncHandler = require('express-async-handler');
const prisma = require('../utils/prisma');

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * @route   GET /api/projects/:projectId/analytics/overview
 * @desc    Returns summary stats: total/completed/overdue tasks, status distribution,
 *          priority distribution, and per-assignee task counts.
 */
const getOverview = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  const tasks = await prisma.task.findMany({
    where: { list: { board: { projectId } } },
    include: { assignees: { include: { user: { select: { id: true, name: true } } } } },
  });

  const now = new Date();
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'DONE').length;
  const overdue = tasks.filter((t) => t.dueDate && t.dueDate < now && t.status !== 'DONE').length;

  const statusDistribution = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'].map((status) => ({
    status,
    count: tasks.filter((t) => t.status === status).length,
  }));

  const priorityDistribution = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((priority) => ({
    priority,
    count: tasks.filter((t) => t.priority === priority).length,
  }));

  const assigneeMap = {};
  tasks.forEach((t) => {
    t.assignees.forEach((a) => {
      const key = a.user.id;
      if (!assigneeMap[key]) {
        assigneeMap[key] = { userId: key, name: a.user.name, total: 0, completed: 0 };
      }
      assigneeMap[key].total += 1;
      if (t.status === 'DONE') assigneeMap[key].completed += 1;
    });
  });

  res.json({
    total,
    completed,
    overdue,
    completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    statusDistribution,
    priorityDistribution,
    assigneeBreakdown: Object.values(assigneeMap),
  });
});

/**
 * @route   GET /api/projects/:projectId/analytics/burndown
 * @desc    Returns a burndown series: remaining (non-DONE) task count per day
 *          over the last N days (default 14), based on creation/completion dates.
 */
const getBurndown = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const days = parseInt(req.query.days, 10) || 14;

  const tasks = await prisma.task.findMany({
    where: { list: { board: { projectId } } },
    select: { createdAt: true, completedAt: true, status: true },
  });

  const today = new Date();
  today.setHours(23, 59, 59, 999);

  const series = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = new Date(today);
    day.setDate(day.getDate() - i);

    const createdByThen = tasks.filter((t) => t.createdAt <= day).length;
    const completedByThen = tasks.filter((t) => t.completedAt && t.completedAt <= day).length;
    const remaining = createdByThen - completedByThen;

    series.push({
      date: day.toISOString().split('T')[0],
      remaining: Math.max(0, remaining),
      total: createdByThen,
    });
  }

  res.json(series);
});

/**
 * @route   GET /api/projects/:projectId/analytics/velocity
 * @desc    Returns weekly velocity: number of tasks completed per week
 *          over the last N weeks (default 6).
 */
const getVelocity = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const weeks = parseInt(req.query.weeks, 10) || 6;

  const tasks = await prisma.task.findMany({
    where: {
      list: { board: { projectId } },
      status: 'DONE',
      completedAt: { not: null },
    },
    select: { completedAt: true, estimatedHours: true },
  });

  const now = new Date();
  const series = [];

  for (let i = weeks - 1; i >= 0; i -= 1) {
    const weekEnd = new Date(now);
    weekEnd.setDate(weekEnd.getDate() - i * 7);
    const weekStart = new Date(weekEnd);
    weekStart.setDate(weekStart.getDate() - 7);

    const tasksInWeek = tasks.filter((t) => t.completedAt >= weekStart && t.completedAt < weekEnd);
    const tasksCompleted = tasksInWeek.length;
    const hoursCompleted = tasksInWeek.reduce((sum, t) => sum + (t.estimatedHours || 0), 0);

    series.push({
      weekStart: weekStart.toISOString().split('T')[0],
      weekEnd: weekEnd.toISOString().split('T')[0],
      tasksCompleted,
      hoursCompleted: Math.round(hoursCompleted * 10) / 10,
    });
  }

  res.json(series);
});

/**
 * @route   GET /api/projects/:projectId/analytics/cycle-time
 * @desc    Average time (in days) tasks spend from creation to completion,
 *          grouped by priority.
 */
const getCycleTime = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  const tasks = await prisma.task.findMany({
    where: {
      list: { board: { projectId } },
      status: 'DONE',
      completedAt: { not: null },
    },
    select: { createdAt: true, completedAt: true, priority: true },
  });

  const byPriority = { LOW: [], MEDIUM: [], HIGH: [], URGENT: [] };
  tasks.forEach((t) => {
    const days = (t.completedAt.getTime() - t.createdAt.getTime()) / MS_PER_DAY;
    byPriority[t.priority]?.push(days);
  });

  const result = Object.entries(byPriority).map(([priority, values]) => ({
    priority,
    avgDays: values.length > 0 ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : 0,
    count: values.length,
  }));

  res.json(result);
});

module.exports = { getOverview, getBurndown, getVelocity, getCycleTime };
