const express = require('express');
const { createBoard, createList, updateList, reorderList, deleteList } = require('../controllers/boardController');
const { protect } = require('../middleware/auth');

// Mounted at /api/projects/:projectId/boards
const boardRouter = express.Router({ mergeParams: true });
boardRouter.use(protect);
boardRouter.post('/', createBoard);

// Mounted at /api/boards/:boardId/lists
const listCreateRouter = express.Router({ mergeParams: true });
listCreateRouter.use(protect);
listCreateRouter.post('/', createList);

// Mounted at /api/lists
const listRouter = express.Router();
listRouter.use(protect);
listRouter.patch('/:listId', updateList);
listRouter.patch('/:listId/reorder', reorderList);
listRouter.delete('/:listId', deleteList);

module.exports = { boardRouter, listCreateRouter, listRouter };
