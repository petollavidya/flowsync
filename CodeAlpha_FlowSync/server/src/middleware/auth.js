const { verifyToken } = require('../utils/jwt');
const prisma = require('../utils/prisma');

/**
 * Protect routes - requires a valid JWT in the Authorization header.
 * Attaches `req.user` (id, name, email) on success.
 */
async function protect(req, res, next) {
  try {
    let token;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token provided' });
    }

    const decoded = verifyToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, email: true, avatarUrl: true },
    });

    if (!user) {
      return res.status(401).json({ message: 'User no longer exists' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized, token invalid or expired' });
  }
}

/**
 * Restrict access based on workspace role.
 * Must be used AFTER a middleware that resolves req.workspaceMember
 * (e.g. loadWorkspaceMember).
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.workspaceMember || !allowedRoles.includes(req.workspaceMember.role)) {
      return res.status(403).json({ message: 'Insufficient permissions for this action' });
    }
    next();
  };
}

/**
 * Loads the WorkspaceMember record for req.user within the workspace
 * identified by req.params.workspaceId (or req.body.workspaceId).
 * Attaches it to req.workspaceMember. Returns 403 if not a member.
 */
async function loadWorkspaceMember(req, res, next) {
  try {
    const workspaceId = req.params.workspaceId || req.body.workspaceId;

    if (!workspaceId) {
      return res.status(400).json({ message: 'workspaceId is required' });
    }

    const member = await prisma.workspaceMember.findUnique({
      where: {
        userId_workspaceId: {
          userId: req.user.id,
          workspaceId,
        },
      },
    });

    if (!member) {
      return res.status(403).json({ message: 'You are not a member of this workspace' });
    }

    req.workspaceMember = member;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { protect, requireRole, loadWorkspaceMember };
