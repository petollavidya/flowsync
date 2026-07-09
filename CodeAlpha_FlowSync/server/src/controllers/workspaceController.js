const asyncHandler = require('express-async-handler');
const prisma = require('../utils/prisma');

/**
 * @route   POST /api/workspaces
 * @desc    Create a new workspace (creator becomes OWNER)
 */
const createWorkspace = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  if (!name) {
    res.status(400);
    throw new Error('Workspace name is required');
  }

  const workspace = await prisma.workspace.create({
    data: {
      name,
      description,
      members: {
        create: { userId: req.user.id, role: 'OWNER' },
      },
    },
  });

  res.status(201).json(workspace);
});

/**
 * @route   GET /api/workspaces
 * @desc    List workspaces the current user belongs to
 */
const getMyWorkspaces = asyncHandler(async (req, res) => {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: req.user.id },
    include: {
      workspace: {
        include: {
          _count: { select: { projects: true, members: true } },
        },
      },
    },
  });

  res.json(memberships.map((m) => ({ ...m.workspace, role: m.role })));
});

/**
 * @route   GET /api/workspaces/:workspaceId
 * @desc    Get workspace details including members
 */
const getWorkspace = asyncHandler(async (req, res) => {
  const workspace = await prisma.workspace.findUnique({
    where: { id: req.params.workspaceId },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
      },
      projects: true,
    },
  });

  if (!workspace) {
    res.status(404);
    throw new Error('Workspace not found');
  }

  res.json(workspace);
});

/**
 * @route   POST /api/workspaces/:workspaceId/members
 * @desc    Invite/add a member to the workspace by email (ADMIN/OWNER only)
 */
const addMember = asyncHandler(async (req, res) => {
  const { email, role = 'MEMBER' } = req.body;
  const { workspaceId } = req.params;

  const userToAdd = await prisma.user.findUnique({ where: { email } });
  if (!userToAdd) {
    res.status(404);
    throw new Error('No user found with that email');
  }

  const existingMembership = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId: userToAdd.id, workspaceId } },
  });
  if (existingMembership) {
    res.status(409);
    throw new Error('User is already a member of this workspace');
  }

  const member = await prisma.workspaceMember.create({
    data: { userId: userToAdd.id, workspaceId, role },
    include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
  });

  res.status(201).json(member);
});

/**
 * @route   DELETE /api/workspaces/:workspaceId/members/:memberId
 * @desc    Remove a member from a workspace (ADMIN/OWNER only)
 */
const removeMember = asyncHandler(async (req, res) => {
  const { memberId } = req.params;

  await prisma.workspaceMember.delete({ where: { id: memberId } });

  res.json({ message: 'Member removed' });
});

module.exports = {
  createWorkspace,
  getMyWorkspaces,
  getWorkspace,
  addMember,
  removeMember,
};
