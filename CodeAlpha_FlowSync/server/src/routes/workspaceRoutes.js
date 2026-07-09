const express = require('express');
const {
  createWorkspace,
  getMyWorkspaces,
  getWorkspace,
  addMember,
  removeMember,
} = require('../controllers/workspaceController');
const { protect, loadWorkspaceMember, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.post('/', createWorkspace);
router.get('/', getMyWorkspaces);

router.get('/:workspaceId', loadWorkspaceMember, getWorkspace);
router.post('/:workspaceId/members', loadWorkspaceMember, requireRole('OWNER', 'ADMIN'), addMember);
router.delete('/:workspaceId/members/:memberId', loadWorkspaceMember, requireRole('OWNER', 'ADMIN'), removeMember);

module.exports = router;
