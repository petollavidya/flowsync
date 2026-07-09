import api from './api';

/**
 * Helper: some components (KanbanBoard, AuthContext, Dashboard) expect the full
 * axios response { data, status, ... } so they can do res.data themselves.
 * Other components (AnalyticsDashboard, AIPriorityPanel, NotificationBell)
 * use the result directly without .data.
 *
 * Strategy: auth + project + workspace + board + task APIs return the full
 * axios response (backward compatible). AI + analytics + notification APIs
 * return unwrapped .data directly since the parallel-built components expect that.
 */

const unwrap = (promise) => promise.then(res => res.data);

// ===================== AUTH =====================
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

// ===================== WORKSPACES =====================
export const workspaceApi = {
  list: () => api.get('/workspaces'),
  create: (data) => api.post('/workspaces', data),
  get: (workspaceId) => api.get(`/workspaces/${workspaceId}`),
  addMember: (workspaceId, data) => api.post(`/workspaces/${workspaceId}/members`, data),
  removeMember: (workspaceId, memberId) => api.delete(`/workspaces/${workspaceId}/members/${memberId}`),
};

// ===================== PROJECTS =====================
export const projectApi = {
  list: (workspaceId) => api.get(`/workspaces/${workspaceId}/projects`),
  create: (workspaceId, data) => api.post(`/workspaces/${workspaceId}/projects`, data),
  get: (projectId) => api.get(`/projects/${projectId}`),
  update: (projectId, data) => api.patch(`/projects/${projectId}`, data),
  remove: (projectId) => api.delete(`/projects/${projectId}`),
};

// ===================== BOARDS / LISTS =====================
export const boardApi = {
  create: (projectId, data) => api.post(`/projects/${projectId}/boards`, data),
  createList: (boardId, data) => api.post(`/boards/${boardId}/lists`, data),
  updateList: (listId, data) => api.patch(`/lists/${listId}`, data),
  reorderList: (listId, destinationIndex) => api.patch(`/lists/${listId}/reorder`, { destinationIndex }),
  deleteList: (listId) => api.delete(`/lists/${listId}`),
};

// ===================== TASKS =====================
export const taskApi = {
  create: (listId, data) => api.post(`/lists/${listId}/tasks`, data),
  get: (taskId) => api.get(`/tasks/${taskId}`),
  update: (taskId, data) => api.patch(`/tasks/${taskId}`, data),
  move: (taskId, data) => api.patch(`/tasks/${taskId}/move`, data),
  remove: (taskId) => api.delete(`/tasks/${taskId}`),
  assign: (taskId, userId) => api.post(`/tasks/${taskId}/assignees`, { userId }),
  unassign: (taskId, userId) => api.delete(`/tasks/${taskId}/assignees/${userId}`),
  addComment: (taskId, content) => api.post(`/tasks/${taskId}/comments`, { content }),
  addDependency: (taskId, dependsOnTaskId) => api.post(`/tasks/${taskId}/dependencies`, { dependsOnTaskId }),
};

// ===================== AI — returns unwrapped data directly =====================
export const aiApi = {
  prioritizeBoard: (boardId) => unwrap(api.get(`/boards/${boardId}/ai/prioritize`)),
  suggestDueDate: (taskId) => unwrap(api.get(`/tasks/${taskId}/ai/due-date-suggestion`)),
  getSummary: (taskId) => unwrap(api.get(`/tasks/${taskId}/ai/summary`)),
};

// ===================== ANALYTICS — returns unwrapped data directly =====================
export const analyticsApi = {
  overview: (projectId) => unwrap(api.get(`/projects/${projectId}/analytics/overview`)),
  burndown: (projectId, days = 14) => unwrap(api.get(`/projects/${projectId}/analytics/burndown?days=${days}`)),
  velocity: (projectId, weeks = 6) => unwrap(api.get(`/projects/${projectId}/analytics/velocity?weeks=${weeks}`)),
  cycleTime: (projectId) => unwrap(api.get(`/projects/${projectId}/analytics/cycle-time`)),
};

// ===================== NOTIFICATIONS — returns unwrapped data directly =====================
export const notificationApi = {
  list: () => unwrap(api.get('/notifications')),
  markRead: (id) => unwrap(api.patch(`/notifications/${id}/read`)),
  markAllRead: () => unwrap(api.patch('/notifications/read-all')),
};
