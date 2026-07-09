const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/authRoutes');
const workspaceRoutes = require('./routes/workspaceRoutes');
const { nestedRouter: nestedProjectRoutes, directRouter: directProjectRoutes } = require('./routes/projectRoutes');
const { boardRouter, listCreateRouter, listRouter } = require('./routes/boardRoutes');
const { nestedRouter: nestedTaskRoutes, directRouter: directTaskRoutes } = require('./routes/taskRoutes');
const { boardAiRouter, taskAiRouter, analyticsRouter } = require('./routes/aiAnalyticsRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }));
app.use(express.json());
app.use(cookieParser());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'FlowSync API' }));

// Auth
app.use('/api/auth', authRoutes);

// Workspaces (also nests project creation/listing)
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/workspaces/:workspaceId/projects', nestedProjectRoutes);

// Projects (direct access) + nested boards + analytics
app.use('/api/projects', directProjectRoutes);
app.use('/api/projects/:projectId/boards', boardRouter);
app.use('/api/projects/:projectId/analytics', analyticsRouter);

// Boards -> Lists, Boards -> AI
app.use('/api/boards/:boardId/lists', listCreateRouter);
app.use('/api/boards/:boardId/ai', boardAiRouter);

// Lists (direct) + nested task creation
app.use('/api/lists', listRouter);
app.use('/api/lists/:listId/tasks', nestedTaskRoutes);

// Tasks (direct) + nested AI
app.use('/api/tasks', directTaskRoutes);
app.use('/api/tasks/:taskId/ai', taskAiRouter);

// Notifications
app.use('/api/notifications', notificationRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
