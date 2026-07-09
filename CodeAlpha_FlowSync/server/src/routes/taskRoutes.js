const express = require('express');
const {
  createTask,
  getTask,
  updateTask,
  moveTask,
  deleteTask,
  assignUser,
  unassignUser,
  addComment,
  addDependency,
} = require('../controllers/taskController');
const { protect } = require('../middleware/auth');

// Mounted at /api/lists/:listId/tasks
const nestedRouter = express.Router({ mergeParams: true });
nestedRouter.use(protect);
nestedRouter.post('/', createTask);

// Mounted at /api/tasks
const directRouter = express.Router();
directRouter.use(protect);
directRouter.get('/:taskId', getTask);
directRouter.patch('/:taskId', updateTask);
directRouter.patch('/:taskId/move', moveTask);
directRouter.delete('/:taskId', deleteTask);
directRouter.post('/:taskId/assignees', assignUser);
directRouter.delete('/:taskId/assignees/:userId', unassignUser);
directRouter.post('/:taskId/comments', addComment);
directRouter.post('/:taskId/dependencies', addDependency);

module.exports = { nestedRouter, directRouter };
