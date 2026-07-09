/**
 * ProjectBoardPage.jsx — Final integrated version.
 * Props are wired to match actual component signatures from both parallel sessions.
 */

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, LayoutGrid, GanttChartSquare,
  CalendarDays, BarChart3, Plus, Sparkles, Zap,
} from 'lucide-react';

import { projectApi, boardApi } from '../services/endpoints';
import { connectSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';

// Prompt A — board components
import KanbanBoard    from '../components/board/KanbanBoard';
import GanttView      from '../components/board/GanttView';
import CalendarView   from '../components/board/CalendarView';
import PresenceBar    from '../components/board/PresenceBar';
import LiveCursors    from '../components/board/LiveCursors';
import AIPriorityPanel from '../components/board/AIPriorityPanel';

// Prompt B — analytics + notifications
import AnalyticsDashboard from '../components/analytics/AnalyticsDashboard';
import NotificationBell   from '../components/notifications/NotificationBell';

const TABS = [
  { key: 'board',     label: 'Board',     icon: LayoutGrid },
  { key: 'gantt',     label: 'Gantt',     icon: GanttChartSquare },
  { key: 'calendar',  label: 'Calendar',  icon: CalendarDays },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
];

export default function ProjectBoardPage() {
  const { projectId } = useParams();
  const { user } = useAuth();

  const [project,    setProject]    = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [activeTab,  setActiveTab]  = useState('board');
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [addingList,  setAddingList]  = useState(false);
  const [newListName, setNewListName] = useState('');

  // boardRef passed to LiveCursors so it can track mouse relative to board container
  const boardRef = useRef(null);

  const loadProject = useCallback(async () => {
    try {
      const { data } = await projectApi.get(projectId);
      setProject(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load project');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { loadProject(); }, [loadProject]);

  // Join socket room once project is loaded
  useEffect(() => {
    const boardId = project?.boards?.[0]?.id;
    if (!boardId) return;
    const socket = connectSocket();
    if (socket) socket.emit('board:join', boardId);
  }, [project]);

  const handleAddList = async (e) => {
    e.preventDefault();
    if (!newListName.trim() || !project?.boards?.[0]) return;
    try {
      await boardApi.createList(project.boards[0].id, {
        name: newListName, color: '#6366f1',
      });
      // Refetch project so KanbanBoard gets updated projectData
      await loadProject();
      setNewListName('');
      setAddingList(false);
    } catch (err) {
      console.error('Failed to create list:', err);
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-bg">
        <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-bg text-white gap-4">
        <p className="text-red-400">{error}</p>
        <Link to="/dashboard" className="text-accent-glow hover:underline text-sm">← Back to dashboard</Link>
      </div>
    );
  }

  const boardId = project?.boards?.[0]?.id;
  const lists   = project?.boards?.[0]?.lists || [];

  return (
    <div className="h-screen flex flex-col bg-bg text-white overflow-hidden">

      {/* ── Header ── */}
      <header className="flex-shrink-0 border-b border-bg-border bg-bg-surface/80 backdrop-blur-sm">
        <div className="px-4 py-3 flex items-center gap-3">
          <Link to="/dashboard" className="text-slate-400 hover:text-white transition p-1">
            <ArrowLeft size={18} />
          </Link>
          <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
            <Zap size={14} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display font-semibold text-base leading-none truncate">{project?.name}</h1>
            {project?.description && (
              <p className="text-xs text-slate-400 truncate mt-0.5">{project.description}</p>
            )}
          </div>

          {/* Live presence avatars */}
          <PresenceBar />

          {/* AI Prioritize — board tab only */}
          {boardId && activeTab === 'board' && (
            <button
              onClick={() => setAiPanelOpen(v => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                aiPanelOpen ? 'bg-accent text-white' : 'bg-accent/15 text-accent-glow hover:bg-accent/25'
              }`}
            >
              <Sparkles size={13} /> AI Prioritize
            </button>
          )}

          {/* Add List — board tab only */}
          {activeTab === 'board' && (
            <button
              onClick={() => setAddingList(v => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bg-elevated hover:bg-white/5 text-xs font-medium border border-bg-border transition"
            >
              <Plus size={13} /> Add List
            </button>
          )}

          <NotificationBell />
        </div>

        {/* Tab bar */}
        <div className="px-4 flex items-center gap-1">
          {TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition ${
                activeTab === tab.key
                  ? 'border-accent text-accent-glow'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <tab.icon size={13} /> {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Add List form */}
      <AnimatePresence>
        {addingList && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleAddList}
            className="flex-shrink-0 border-b border-bg-border bg-bg-surface px-4 py-2 flex items-center gap-2"
          >
            <input
              autoFocus
              value={newListName}
              onChange={e => setNewListName(e.target.value)}
              placeholder="List name (e.g. Backlog, In Progress...)"
              className="flex-1 px-3 py-1.5 rounded-lg bg-bg-elevated border border-bg-border text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 transition"
            />
            <button type="submit" className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-dim text-xs font-medium transition">Add</button>
            <button type="button" onClick={() => setAddingList(false)} className="px-3 py-1.5 text-xs text-slate-400 hover:text-white transition">Cancel</button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* ── Main content ── */}
      <div className="flex flex-1 overflow-hidden relative">

        {/* Board area */}
        <div className="flex-1 overflow-hidden relative" ref={boardRef}>
          <AnimatePresence mode="wait">

            {activeTab === 'board' && (
              <motion.div key="board" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="h-full">
                {/* KanbanBoard manages its own list state internally from projectData */}
                <KanbanBoard
                  projectData={project}
                  onTaskUpdate={loadProject}
                  workspaceMembers={[]}
                />
                {/* Live cursors overlay — needs ref to board container */}
                <LiveCursors boardRef={boardRef} />
              </motion.div>
            )}

            {activeTab === 'gantt' && (
              <motion.div key="gantt" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="h-full overflow-auto">
                <GanttView projectData={project} onTaskClick={() => {}} />
              </motion.div>
            )}

            {activeTab === 'calendar' && (
              <motion.div key="calendar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="h-full overflow-auto">
                <CalendarView projectData={project} workspaceMembers={[]} />
              </motion.div>
            )}

            {activeTab === 'analytics' && (
              <motion.div key="analytics" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="h-full overflow-auto">
                <AnalyticsDashboard projectId={projectId} />
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        {/* AI Priority Panel */}
        <AnimatePresence>
          {aiPanelOpen && activeTab === 'board' && boardId && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 360, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="flex-shrink-0 border-l border-bg-border overflow-hidden"
            >
              <AIPriorityPanel boardId={boardId} onClose={() => setAiPanelOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
