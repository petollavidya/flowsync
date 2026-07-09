# FlowSync — Parallel Task Handoff Prompts

Project: CodeAlpha_FlowSync (Task 3 — Project Management Tool)
Stack: React + Vite + Tailwind + Framer Motion (client) | Node/Express + Prisma + PostgreSQL + Socket.io (server)

The backend (auth, workspaces, projects, boards/lists, tasks with drag-drop reorder,
comments, dependencies, AI heuristics service, analytics, Socket.io) is COMPLETE.
The frontend scaffold (routing, auth pages, dashboard, API service layer, socket
client, Tailwind theme) is COMPLETE.

Below are TWO independent prompts. Paste EACH into a SEPARATE Claude session
(with file creation / computer use enabled). They do not depend on each other.
Output should be individual code files with exact paths as specified, which will
be merged back into client/src/.

---

## PROMPT A — Kanban Board + Gantt/Calendar View + Real-Time Collaboration

```
I'm building a React + Vite + Tailwind project management app called FlowSync
(a Trello/Asana-style tool). The backend REST API and Socket.io server already
exist and are complete. I need you to build the FRONTEND Kanban board experience.

TECH AVAILABLE: React 18, react-router-dom v6, @dnd-kit/core + @dnd-kit/sortable
+ @dnd-kit/utilities, framer-motion, lucide-react icons, date-fns, axios,
socket.io-client, zustand, Tailwind CSS.

TAILWIND THEME (already configured, use these tokens):
- Colors: bg.DEFAULT (#0a0a0f), bg.surface (#13131a), bg.elevated (#1c1c26),
  bg.border (#2a2a38), accent.DEFAULT (#6366f1), accent.glow (#818cf8),
  accent.dim (#4338ca), priority.low/medium/high/urgent (#64748b/#3b82f6/#f59e0b/#ef4444)
- Fonts: font-display (Space Grotesk), font-body (Inter)
- A `.glass` utility class exists for glassmorphic cards (backdrop-blur + subtle border)
- Custom animations available: animate-pulse-glow, animate-fade-in, animate-slide-up

EXISTING API SERVICE LAYER (import from '../services/endpoints'):
- taskApi.create(listId, data), .get(taskId), .update(taskId, data),
  .move(taskId, {destinationListId, destinationIndex, sourceListId}),
  .remove(taskId), .assign(taskId, userId), .unassign(taskId, userId),
  .addComment(taskId, content), .addDependency(taskId, dependsOnTaskId)
- boardApi.create(projectId, data), .createList(boardId, data),
  .updateList(listId, data), .reorderList(listId, destinationIndex), .deleteList(listId)
- projectApi.get(projectId) returns: { id, name, description, color, boards: [{
    id, name, lists: [{ id, name, color, position, tasks: [{
      id, title, description, status, priority, position, dueDate, startDate,
      estimatedHours, aiScore, aiReasoning, assignees: [{user:{id,name,avatarUrl}}],
      labels: [{label:{id,name,color}}], _count:{comments} }] }] }] }
- aiApi.prioritizeBoard(boardId) -> array of {id, title, listName, priority,
  dueDate, status, aiScore, aiReasoning} sorted by aiScore desc
- aiApi.suggestDueDate(taskId) -> {suggestedDate, reasoning}
- aiApi.getSummary(taskId) -> {summary, commentCount}

EXISTING SOCKET CLIENT (import { getSocket, connectSocket } from '../services/socket'):
Socket events available (already implemented server-side):
- emit 'board:join' (boardId) when entering a board
- emit/listen 'cursor:move' / 'cursor:update' -> {socketId, userId, name, cursor:{x,y}}
- listen 'presence:update' -> array of {socketId, userId, name, avatarUrl, cursor}
- emit/listen 'task:moved' -> arbitrary payload (for instant UI sync after drag)
- emit/listen 'task:changed' -> arbitrary payload
- emit/listen 'comment:added' -> arbitrary payload

ENUMS: TaskStatus = TODO | IN_PROGRESS | IN_REVIEW | DONE
       TaskPriority = LOW | MEDIUM | HIGH | URGENT

BUILD THE FOLLOWING FILES (exact paths under client/src/):

1. components/board/KanbanBoard.jsx
   - Main board component. Fetches project via projectApi.get(projectId) (projectId
     passed as prop). Renders horizontal scrollable columns (one per TaskList).
   - Uses @dnd-kit (DndContext, SortableContext) for drag-and-drop of cards within
     and across lists, AND for reordering columns themselves.
   - On drag end: optimistically updates local state, then calls taskApi.move()
     with {destinationListId, destinationIndex, sourceListId}. On column reorder,
     calls boardApi.reorderList().
   - Emits socket 'task:moved' after a successful move; listens for 'task:moved'
     from other clients and patches local state accordingly (don't refetch
     everything — merge the payload).
   - Each column header shows list name + task count + color accent bar (use
     list.color). Include "+ Add task" inline input at bottom of each column.
   - Smooth framer-motion transitions for card add/remove/move.

2. components/board/TaskCard.jsx
   - Compact card: title, priority badge (color from priority.* tokens), due date
     (use date-fns to format, show red text if overdue), assignee avatars (stacked
     circles, max 3 + "+N"), comment count icon+number, AI score badge if
     task.aiScore is set (small pill, e.g. "AI 87").
   - Clicking opens TaskDetailModal (pass taskId + onClose + onUpdate callback).
   - Subtle hover lift animation (framer-motion or Tailwind transform).

3. components/board/TaskDetailModal.jsx
   - Modal/drawer (glass style, slide-in from right or centered, framer-motion
     AnimatePresence) showing full task details via taskApi.get(taskId).
   - Editable fields: title, description (textarea), priority (select), status
     (select), dueDate, startDate, estimatedHours — PATCH via taskApi.update on
     blur/change.
   - Assignee management: list current assignees, add/remove (assume a simple
     prop `workspaceMembers` array of {id,name,avatarUrl} is passed in for
     selection — taskApi.assign/.unassign).
   - Comments section: list comments (author, content, relative time via
     date-fns formatDistanceToNow), add-comment input -> taskApi.addComment,
     emit 'comment:added' on success.
   - "AI Insights" section: button "Suggest due date" -> calls
     aiApi.suggestDueDate(taskId), shows suggestedDate + reasoning, button to
     apply the suggestion (PATCH dueDate). Button "Summarize discussion" ->
     calls aiApi.getSummary(taskId), displays summary text. Show task.aiScore
     and task.aiReasoning if present (small info card).
   - Dependency section: show task.dependsOn list (title, status) if present.

4. components/board/PresenceBar.jsx
   - Small horizontal bar showing connected users' avatars (from
     'presence:update' socket event) with online-dot indicator. Tooltip with name
     on hover.

5. components/board/LiveCursors.jsx
   - Renders other users' cursor positions as small colored pointer + name label,
     absolutely positioned within the board container based on 'cursor:update'
     events ({x,y} as percentages 0-100 of container width/height). Throttle
     local mousemove emits to ~20/sec via emit('cursor:move', {x,y}).

6. components/board/GanttView.jsx
   - Alternative view for the SAME task data (toggle button in parent). Renders
     a simple custom Gantt chart (no external Gantt library — build with
     div-based bars positioned via CSS using startDate/dueDate, one row per task,
     grouped by list/status). Include a horizontal date-scale header (use
     date-fns to generate day/week labels for a ~30 day window). Tasks without
     dates show in an "Unscheduled" section below the chart. Color bars by
     priority token.

7. components/board/CalendarView.jsx
   - Month-grid calendar (build from scratch with date-fns: startOfMonth,
     endOfMonth, eachDayOfInterval, getDay for grid alignment). Tasks render as
     small colored chips on their dueDate cell (color = priority). Click a chip
     opens TaskDetailModal. Month navigation (prev/next) controls.

8. components/board/AIPriorityPanel.jsx
   - Collapsible side panel/drawer. Button "Prioritize Board" calls
     aiApi.prioritizeBoard(boardId), displays ranked list (top to bottom) showing
     title, listName, aiScore (as a progress bar 0-100), and aiReasoning text
     (collapsible "why?" expand). Highlight top 3 with a subtle glow border.

9. Update client/src/pages/ProjectBoardPage.jsx (REPLACE the existing placeholder)
   - Fetch project via projectApi.get(projectId). Header with project name,
     view-switcher tabs (Board / Gantt / Calendar), PresenceBar, "AI Prioritize"
     button opening AIPriorityPanel, and "Add List" button (boardApi.createList).
   - On mount: connectSocket(), emit 'board:join' with project.boards[0].id.
   - Render KanbanBoard / GanttView / CalendarView based on active tab, all fed
     by the same fetched task data (lift state up to this page, pass down +
     setter callbacks so all views stay in sync).
   - Wrap board area with LiveCursors overlay.

DESIGN: Dark cinematic aesthetic — glass cards, subtle glows on accent elements,
smooth framer-motion transitions on every state change (card move, modal open,
view switch). This is a portfolio centerpiece, so prioritize visual polish:
consistent spacing, hover states, loading skeletons (not blank/spinner-only),
and empty states with icon + helper text.

Keep components modular and reasonably sized. Use functional components with
hooks only. Don't use localStorage/sessionStorage for board state (React state
only). Output each file individually with its exact path.
```

---

## PROMPT B — Analytics Dashboard + Cinematic Landing Page (3D) + Notifications

```
I'm building a React + Vite + Tailwind project management app called FlowSync
(a Trello/Asana-style tool, CodeAlpha internship Task 3). The backend REST API
is complete. I need you to build the FRONTEND analytics dashboard, a cinematic
3D-enhanced landing page, and a notifications dropdown.

TECH AVAILABLE: React 18, react-router-dom v6, recharts, framer-motion,
lucide-react icons, three.js (r128 — note: THREE.OrbitControls is unavailable in
this version, and avoid THREE.CapsuleGeometry; use CylinderGeometry/SphereGeometry/
custom geometry instead), date-fns, axios, zustand, Tailwind CSS.

TAILWIND THEME (already configured, use these tokens):
- Colors: bg.DEFAULT (#0a0a0f), bg.surface (#13131a), bg.elevated (#1c1c26),
  bg.border (#2a2a38), accent.DEFAULT (#6366f1), accent.glow (#818cf8),
  accent.dim (#4338ca), priority.low/medium/high/urgent (#64748b/#3b82f6/#f59e0b/#ef4444)
- Fonts: font-display (Space Grotesk), font-body (Inter)
- `.glass` utility class for glassmorphic cards
- Custom animations: animate-pulse-glow, animate-fade-in, animate-slide-up

EXISTING API SERVICE LAYER (import from '../services/endpoints'):
- analyticsApi.overview(projectId) -> {
    total, completed, overdue, completionRate,
    statusDistribution: [{status, count}],       // status: TODO|IN_PROGRESS|IN_REVIEW|DONE
    priorityDistribution: [{priority, count}],    // priority: LOW|MEDIUM|HIGH|URGENT
    assigneeBreakdown: [{userId, name, total, completed}]
  }
- analyticsApi.burndown(projectId, days=14) -> array of {date, remaining, total}
  (date = "YYYY-MM-DD", ordered oldest to newest)
- analyticsApi.velocity(projectId, weeks=6) -> array of
  {weekStart, weekEnd, tasksCompleted, hoursCompleted}
- analyticsApi.cycleTime(projectId) -> array of {priority, avgDays, count}
  for priority in LOW/MEDIUM/HIGH/URGENT
- notificationApi.list() -> array of {id, type, message, read, createdAt}
  (type: TASK_ASSIGNED | COMMENT_ADDED | MENTION | DUE_DATE_REMINDER |
   STATUS_CHANGE | AI_SUGGESTION)
- notificationApi.markRead(id), notificationApi.markAllRead()

PRIORITY COLOR MAP (use consistently across charts):
  LOW: '#64748b', MEDIUM: '#3b82f6', HIGH: '#f59e0b', URGENT: '#ef4444'
STATUS COLOR MAP:
  TODO: '#94a3b8', IN_PROGRESS: '#3b82f6', IN_REVIEW: '#f59e0b', DONE: '#22c55e'

BUILD THE FOLLOWING FILES (exact paths under client/src/):

1. components/analytics/AnalyticsDashboard.jsx
   - Main dashboard component (receives projectId as prop). Fetches all four
     analytics endpoints in parallel (Promise.all) on mount, shows skeleton
     loaders while loading.
   - Top row: 4 stat cards (glass, animated count-up numbers via framer-motion)
     — Total Tasks, Completed, Overdue (red accent if >0), Completion Rate (%).
   - Grid layout (responsive: 1 col mobile, 2 col tablet, 3 col desktop) of
     chart cards, each with a title and short description:
     a) Burndown Chart — recharts AreaChart or LineChart, x=date, y=remaining
        (and optionally total as a second faint line), accent-colored gradient
        fill, custom dark tooltip.
     b) Status Distribution — recharts PieChart/Donut using STATUS COLOR MAP,
        with legend and percentage labels.
     c) Priority Distribution — recharts BarChart using PRIORITY COLOR MAP.
     d) Velocity Chart — recharts BarChart, x=weekStart (format with date-fns
        as "MMM d"), y=tasksCompleted, with hoursCompleted shown in tooltip.
     e) Cycle Time — recharts BarChart, x=priority, y=avgDays, colored by
        PRIORITY COLOR MAP, show count in tooltip.
     f) Team Workload — custom component (no recharts needed) listing each
        assignee from assigneeBreakdown with a horizontal progress bar
        (completed/total ratio) and "X/Y tasks" label.
   - All charts: dark theme — transparent backgrounds, axis text in slate-400,
     grid lines in bg-border color, custom Tooltip components matching .glass
     style (don't use recharts default white tooltips).
   - Entrance animations: stagger-fade-in each card on mount (framer-motion
     variants with staggerChildren).

2. components/analytics/StatCard.jsx
   - Reusable stat card: icon (lucide-react), label, value (animated count-up
     from 0 to target using framer-motion or a simple useEffect+interval),
     optional trend indicator (small colored arrow + %), optional accent color
     override (for "Overdue" use red).

3. components/analytics/ChartCard.jsx
   - Reusable wrapper: glass card with title, optional subtitle/description,
     children (the chart), consistent padding/min-height (~280px), subtle
     border glow on hover.

4. components/notifications/NotificationBell.jsx
   - Bell icon button (lucide-react Bell) with unread-count badge (red dot or
     number) from notificationApi.list(). Click toggles a dropdown panel
     (framer-motion AnimatePresence, glass style, positioned absolute,
     right-aligned).
   - Dropdown: scrollable list of notifications (icon per type — map each
     NotificationType to a lucide icon, e.g. TASK_ASSIGNED->UserPlus,
     COMMENT_ADDED->MessageSquare, MENTION->AtSign, DUE_DATE_REMINDER->Clock,
     STATUS_CHANGE->RefreshCw, AI_SUGGESTION->Sparkles), message text, relative
     time (date-fns formatDistanceToNow), unread items highlighted with subtle
     accent-tinted background + left border.
   - "Mark all as read" button at top of dropdown -> notificationApi.markAllRead().
     Clicking an individual notification -> notificationApi.markRead(id) and
     update local state (remove highlight).
   - Poll notificationApi.list() every 30 seconds (setInterval, cleanup on unmount)
     to simulate real-time updates without needing a socket subscription for this
     component.
   - Empty state: bell-slash icon + "You're all caught up" message.

5. components/landing/Hero3D.jsx
   - Three.js (r128 import style: `import * as THREE from 'three'`) scene
     rendered into a full-width/height container behind the landing page hero
     text (absolute positioned, pointer-events: none, z-index below text).
   - Concept: a slowly rotating cluster of glowing translucent geometric shapes
     (icosahedrons, spheres, torus — representing "tasks"/"nodes") connected by
     thin animated lines (representing "workflow connections"), floating in dark
     space with subtle bloom/glow via emissive materials + a soft ambient +
     point light setup. Camera has very slow auto-rotation (manual rotation via
     requestAnimationFrame incrementing scene rotation — do NOT use OrbitControls,
     it's unavailable in r128).
   - Use useRef + useEffect for the Three.js lifecycle (init renderer/scene/
     camera/objects on mount, animation loop via requestAnimationFrame, proper
     cleanup/dispose on unmount, handle window resize).
   - Renderer: WebGLRenderer with alpha:true (transparent background), antialias
     true, setPixelRatio capped at 2 for performance.
   - Performance: keep geometry count modest (~8-15 floating shapes), use
     BufferGeometry for connecting lines.
   - Colors should align with the accent palette (#6366f1, #818cf8 indigo/purple
     tones) — use these as emissive/material colors.

6. Update client/src/pages/LandingPage.jsx
   - Integrate Hero3D as a background layer behind the existing hero section
     (the current file has nav + hero text + feature cards — keep that
     structure, just add the Hero3D component absolutely positioned behind the
     hero text with the existing ambient blur divs still present for layering).
   - Ensure text remains fully readable (Hero3D is behind, pointer-events-none,
     and hero text/buttons have higher z-index).

DESIGN: This is a portfolio centerpiece for a Full Stack Developer resume —
prioritize visual polish, smooth animations, and a "premium SaaS dashboard" feel
(think Linear/Vercel analytics pages). Dark theme throughout, consistent spacing,
loading skeletons (animated pulse divs, not bare spinners) for all async content,
and graceful empty states.

Keep components modular. Functional components + hooks only. No localStorage/
sessionStorage. Output each file individually with its exact path.
```

---

## After receiving outputs

Upload the resulting files/zip back into this conversation. I'll:
1. Place each file at its specified path under `client/src/`.
2. Wire `ProjectBoardPage.jsx` to use `AnalyticsDashboard` as a third tab and
   `NotificationBell` in the dashboard/board headers.
3. Resolve any import/integration conflicts between the two outputs.
4. Add the README, `.gitignore`, deployment notes, and a final pass for the
   GitHub repo (`CodeAlpha_FlowSync`) + LinkedIn submission checklist.
