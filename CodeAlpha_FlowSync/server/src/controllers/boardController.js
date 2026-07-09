const asyncHandler = require('express-async-handler');
const prisma = require('../utils/prisma');

/**
 * @route   POST /api/projects/:projectId/boards
 */
const createBoard = asyncHandler(async (req, res) => {
  const { name } = req.body;
  const { projectId } = req.params;

  const lastBoard = await prisma.board.findFirst({ where: { projectId }, orderBy: { position: 'desc' } });
  const position = lastBoard ? lastBoard.position + 1 : 0;

  const board = await prisma.board.create({
    data: { name: name || 'New Board', projectId, position },
    include: { lists: true },
  });

  res.status(201).json(board);
});

/**
 * @route   POST /api/boards/:boardId/lists
 */
const createList = asyncHandler(async (req, res) => {
  const { name, color } = req.body;
  const { boardId } = req.params;

  if (!name) {
    res.status(400);
    throw new Error('List name is required');
  }

  const lastList = await prisma.taskList.findFirst({ where: { boardId }, orderBy: { position: 'desc' } });
  const position = lastList ? lastList.position + 1 : 0;

  const list = await prisma.taskList.create({
    data: { name, color: color || '#64748b', boardId, position },
  });

  res.status(201).json(list);
});

/**
 * @route   PATCH /api/lists/:listId
 */
const updateList = asyncHandler(async (req, res) => {
  const { name, color } = req.body;
  const list = await prisma.taskList.update({
    where: { id: req.params.listId },
    data: { name, color },
  });
  res.json(list);
});

/**
 * @route   PATCH /api/lists/:listId/reorder
 * @desc    Reorder lists within a board (drag-and-drop column reordering)
 */
const reorderList = asyncHandler(async (req, res) => {
  const { listId } = req.params;
  const { destinationIndex } = req.body;

  const list = await prisma.taskList.findUnique({ where: { id: listId } });
  if (!list) {
    res.status(404);
    throw new Error('List not found');
  }

  await prisma.$transaction(async (tx) => {
    if (destinationIndex > list.position) {
      await tx.taskList.updateMany({
        where: {
          boardId: list.boardId,
          position: { gt: list.position, lte: destinationIndex },
        },
        data: { position: { decrement: 1 } },
      });
    } else if (destinationIndex < list.position) {
      await tx.taskList.updateMany({
        where: {
          boardId: list.boardId,
          position: { gte: destinationIndex, lt: list.position },
        },
        data: { position: { increment: 1 } },
      });
    }

    await tx.taskList.update({ where: { id: listId }, data: { position: destinationIndex } });
  });

  res.json({ message: 'List reordered' });
});

/**
 * @route   DELETE /api/lists/:listId
 */
const deleteList = asyncHandler(async (req, res) => {
  await prisma.taskList.delete({ where: { id: req.params.listId } });
  res.json({ message: 'List deleted' });
});

module.exports = { createBoard, createList, updateList, reorderList, deleteList };
