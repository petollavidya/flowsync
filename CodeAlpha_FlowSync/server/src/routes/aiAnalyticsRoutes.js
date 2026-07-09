const express = require('express');
const { prioritizeBoard, suggestTaskDueDate, getTaskSummary } = require('../controllers/aiController');
const { getOverview, getBurndown, getVelocity, getCycleTime } = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

// Mounted at /api/boards/:boardId/ai
const boardAiRouter = express.Router({ mergeParams: true });
boardAiRouter.use(protect);
boardAiRouter.get('/prioritize', prioritizeBoard);

// Mounted at /api/tasks/:taskId/ai
const taskAiRouter = express.Router({ mergeParams: true });
taskAiRouter.use(protect);
taskAiRouter.get('/due-date-suggestion', suggestTaskDueDate);
taskAiRouter.get('/summary', getTaskSummary);

// Mounted at /api/projects/:projectId/analytics
const analyticsRouter = express.Router({ mergeParams: true });
analyticsRouter.use(protect);
analyticsRouter.get('/overview', getOverview);
analyticsRouter.get('/burndown', getBurndown);
analyticsRouter.get('/velocity', getVelocity);
analyticsRouter.get('/cycle-time', getCycleTime);

module.exports = { boardAiRouter, taskAiRouter, analyticsRouter };
