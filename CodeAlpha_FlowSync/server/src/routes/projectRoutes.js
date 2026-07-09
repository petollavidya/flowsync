const express = require('express');
const {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { protect, loadWorkspaceMember } = require('../middleware/auth');

// Router mounted at /api/workspaces/:workspaceId/projects for nested routes
const nestedRouter = express.Router({ mergeParams: true });
nestedRouter.use(protect);
nestedRouter.post('/', loadWorkspaceMember, createProject);
nestedRouter.get('/', loadWorkspaceMember, getProjects);

// Router mounted at /api/projects for direct project access
const directRouter = express.Router();
directRouter.use(protect);
directRouter.get('/:projectId', getProject);
directRouter.patch('/:projectId', updateProject);
directRouter.delete('/:projectId', deleteProject);

module.exports = { nestedRouter, directRouter };
