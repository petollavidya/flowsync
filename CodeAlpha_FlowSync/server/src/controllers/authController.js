const asyncHandler = require('express-async-handler');
const bcrypt = require('bcryptjs');
const prisma = require('../utils/prisma');
const { generateToken } = require('../utils/jwt');

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user, create a personal workspace, return JWT
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error('Name, email and password are required');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409);
    throw new Error('A user with this email already exists');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      memberships: {
        create: {
          role: 'OWNER',
          workspace: {
            create: {
              name: `${name}'s Workspace`,
              description: 'Default personal workspace',
            },
          },
        },
      },
    },
    include: { memberships: { include: { workspace: true } } },
  });

  const token = generateToken({ id: user.id });

  res.status(201).json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
    },
    workspace: user.memberships[0].workspace,
  });
});

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and return JWT
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error('Email and password are required');
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  const token = generateToken({ id: user.id });

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
    },
  });
});

/**
 * @route   GET /api/auth/me
 * @desc    Get current authenticated user + their workspaces
 */
const getMe = asyncHandler(async (req, res) => {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: req.user.id },
    include: { workspace: true },
  });

  res.json({
    user: req.user,
    workspaces: memberships.map((m) => ({
      ...m.workspace,
      role: m.role,
    })),
  });
});

module.exports = { register, login, getMe };
