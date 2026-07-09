const asyncHandler = require('express-async-handler');
const prisma = require('../utils/prisma');

/**
 * @route   POST /api/workspaces/:workspaceId/projects
 * @desc    Create a project within a workspace. Auto-creates a default
 *          board with the standard To Do / In Progress / In Review / Done lists.
 */
const createProject = asyncHandler(async (req, res) => {
  const { name, description, color } = req.body;
  const { workspaceId } = req.params;

  if (!name) {
    res.status(400);
    throw new Error('Project name is required');
  }

  const project = await prisma.project.create({
    data: {
      name,
      description,
      color: color || '#6366f1',
      workspaceId,
      creatorId: req.user.id,
      boards: {
        create: {
          name: 'Main Board',
          lists: {
            create: [
              { name: 'To Do', position: 0, color: '#94a3b8' },
              { name: 'In Progress', position: 1, color: '#3b82f6' },
              { name: 'In Review', position: 2, color: '#f59e0b' },
              { name: 'Done', position: 3, color: '#22c55e' },
            ],
          },
        },
      },
    },
    include: { boards: { include: { lists: true } } },
  });

  res.status(201).json(project);
});

/**
 * @route   GET /api/workspaces/:workspaceId/projects
 * @desc    List projects in a workspace
 */
const getProjects = asyncHandler(async (req, res) => {
  const projects = await prisma.project.findMany({
    where: { workspaceId: req.params.workspaceId },
    include: {
      _count: { select: { boards: true } },
      creator: { select: { id: true, name: true, avatarUrl: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json(projects);
});

/**
 * @route   GET /api/projects/:projectId
 * @desc    Get a single project with its boards/lists/tasks (full board data)
 */
const getProject = asyncHandler(async (req, res) => {
  const project = await prisma.project.findUnique({
    where: { id: req.params.projectId },
    include: {
      boards: {
        include: {
          lists: {
            orderBy: { position: 'asc' },
            include: {
              tasks: {
                orderBy: { position: 'asc' },
                include: {
                  assignees: { include: { user: { select: { id: true, name: true, avatarUrl: true } } } },
                  labels: { include: { label: true } },
                  _count: { select: { comments: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  res.json(project);
});

/**
 * @route   PATCH /api/projects/:projectId
 * @desc    Update project details
 */
const updateProject = asyncHandler(async (req, res) => {
  const { name, description, color } = req.body;

  const project = await prisma.project.update({
    where: { id: req.params.projectId },
    data: { name, description, color },
  });

  res.json(project);
});

/**
 * @route   DELETE /api/projects/:projectId
 * @desc    Delete a project and all related boards/tasks (cascade)
 */
const deleteProject = asyncHandler(async (req, res) => {
  await prisma.project.delete({ where: { id: req.params.projectId } });
  res.json({ message: 'Project deleted' });
});

module.exports = { createProject, getProjects, getProject, updateProject, deleteProject };
