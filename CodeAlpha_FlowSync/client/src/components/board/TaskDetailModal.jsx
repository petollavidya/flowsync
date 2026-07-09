import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, User, Plus, Trash2, Sparkles, Calendar, Clock, MessageSquare, Link2, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { format, parseISO, formatDistanceToNow } from 'date-fns';
import { taskApi, aiApi } from '../../services/endpoints';
import { getSocket } from '../../services/socket';

const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
const STATUS_OPTIONS = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];

const PRIORITY_COLORS = {
  LOW: 'text-[#64748b] border-[#64748b]/30 bg-[#64748b]/10',
  MEDIUM: 'text-[#3b82f6] border-[#3b82f6]/30 bg-[#3b82f6]/10',
  HIGH: 'text-[#f59e0b] border-[#f59e0b]/30 bg-[#f59e0b]/10',
  URGENT: 'text-[#ef4444] border-[#ef4444]/30 bg-[#ef4444]/10',
};

export default function TaskDetailModal({ taskId, onClose, onUpdate, workspaceMembers = [] }) {
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [aiLoading, setAiLoading] = useState({});
  const [aiData, setAiData] = useState({});
  const [showAiReasoning, setShowAiReasoning] = useState(false);
  const [showMemberPicker, setShowMemberPicker] = useState(false);
  const backdropRef = useRef(null);

  useEffect(() => {
    loadTask();
  }, [taskId]);

  useEffect(() => {
    function onKeyDown(e) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  async function loadTask() {
    setLoading(true);
    try {
      const data = await taskApi.get(taskId);
      setTask(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function patch(field, value) {
    setTask(prev => ({ ...prev, [field]: value }));
    try {
      const updated = await taskApi.update(taskId, { [field]: value });
      setTask(updated);
      onUpdate?.({ [field]: value });
    } catch (e) {
      console.error(e);
      loadTask();
    }
  }

  async function handleAssign(userId) {
    try {
      await taskApi.assign(taskId, userId);
      await loadTask();
    } catch (e) { console.error(e); }
    setShowMemberPicker(false);
  }

  async function handleUnassign(userId) {
    try {
      await taskApi.unassign(taskId, userId);
      await loadTask();
    } catch (e) { console.error(e); }
  }

  async function handleAddComment() {
    if (!newComment.trim() || postingComment) return;
    setPostingComment(true);
    try {
      await taskApi.addComment(taskId, newComment.trim());
      getSocket()?.emit('comment:added', { taskId });
      setNewComment('');
      await loadTask();
    } catch (e) { console.error(e); }
    finally { setPostingComment(false); }
  }

  async function handleSuggestDueDate() {
    setAiLoading(p => ({ ...p, dueDate: true }));
    try {
      const result = await aiApi.suggestDueDate(taskId);
      setAiData(p => ({ ...p, dueDate: result }));
    } catch (e) { console.error(e); }
    finally { setAiLoading(p => ({ ...p, dueDate: false })); }
  }

  async function handleSummarize() {
    setAiLoading(p => ({ ...p, summary: true }));
    try {
      const result = await aiApi.getSummary(taskId);
      setAiData(p => ({ ...p, summary: result }));
    } catch (e) { console.error(e); }
    finally { setAiLoading(p => ({ ...p, summary: false })); }
  }

  const assignedIds = new Set((task?.assignees ?? []).map(a => a.user.id));
  const availableMembers = workspaceMembers.filter(m => !assignedIds.has(m.id));

  return (
    <AnimatePresence>
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-end"
        ref={backdropRef}
        onClick={(e) => { if (e.target === backdropRef.current) onClose(); }}
      >
        <motion.div
          key="panel"
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          className="w-full max-w-xl h-full bg-bg-surface border-l border-bg-border flex flex-col overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-bg-border flex-shrink-0">
            <div className="flex items-center gap-2">
              {task && (
                <span className={`text-xs font-semibold px-2 py-1 rounded-lg border ${PRIORITY_COLORS[task.priority] ?? PRIORITY_COLORS.MEDIUM}`}>
                  {task.priority}
                </span>
              )}
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-bg-elevated text-white/40 hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-3">
                <Loader2 className="w-8 h-8 text-accent-DEFAULT animate-spin mx-auto" />
                <p className="text-sm text-white/30">Loading task…</p>
              </div>
            </div>
          ) : !task ? (
            <div className="flex-1 flex items-center justify-center text-white/30 text-sm">Task not found</div>
          ) : (
            <div className="flex-1 overflow-y-auto">
              <div className="px-6 py-5 space-y-6">

                {/* Title */}
                <div>
                  <input
                    className="w-full bg-transparent font-display text-xl font-semibold text-white outline-none border-b border-transparent hover:border-bg-border focus:border-accent-DEFAULT transition-colors py-1"
                    value={task.title}
                    onChange={e => setTask(p => ({ ...p, title: e.target.value }))}
                    onBlur={e => patch('title', e.target.value)}
                  />
                </div>

                {/* Status + Priority */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] text-white/30 uppercase tracking-wider mb-1.5 block font-display">Status</label>
                    <select
                      value={task.status}
                      onChange={e => patch('status', e.target.value)}
                      className="w-full bg-bg-elevated border border-bg-border rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-accent-DEFAULT transition-colors cursor-pointer"
                    >
                      {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-white/30 uppercase tracking-wider mb-1.5 block font-display">Priority</label>
                    <select
                      value={task.priority}
                      onChange={e => patch('priority', e.target.value)}
                      className="w-full bg-bg-elevated border border-bg-border rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-accent-DEFAULT transition-colors cursor-pointer"
                    >
                      {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>

                {/* Dates + Hours */}
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { field: 'startDate', label: 'Start date', type: 'date' },
                    { field: 'dueDate', label: 'Due date', type: 'date' },
                    { field: 'estimatedHours', label: 'Est. hours', type: 'number' },
                  ].map(({ field, label, type }) => (
                    <div key={field}>
                      <label className="text-[10px] text-white/30 uppercase tracking-wider mb-1.5 block font-display">{label}</label>
                      <input
                        type={type}
                        value={type === 'date' && task[field] ? task[field].slice(0, 10) : (task[field] ?? '')}
                        onChange={e => setTask(p => ({ ...p, [field]: e.target.value }))}
                        onBlur={e => patch(field, e.target.value || null)}
                        className="w-full bg-bg-elevated border border-bg-border rounded-xl px-2.5 py-2 text-sm text-white outline-none focus:border-accent-DEFAULT transition-colors"
                      />
                    </div>
                  ))}
                </div>

                {/* Description */}
                <div>
                  <label className="text-[10px] text-white/30 uppercase tracking-wider mb-1.5 block font-display">Description</label>
                  <textarea
                    value={task.description ?? ''}
                    onChange={e => setTask(p => ({ ...p, description: e.target.value }))}
                    onBlur={e => patch('description', e.target.value)}
                    placeholder="Add a description…"
                    rows={4}
                    className="w-full bg-bg-elevated border border-bg-border rounded-xl px-3 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-accent-DEFAULT transition-colors resize-none"
                  />
                </div>

                {/* Assignees */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[10px] text-white/30 uppercase tracking-wider font-display">Assignees</label>
                    <button
                      onClick={() => setShowMemberPicker(p => !p)}
                      className="text-xs text-accent-glow hover:text-accent-DEFAULT flex items-center gap-1 transition-colors"
                    >
                      <Plus className="w-3 h-3" /> Assign
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {task.assignees?.map(({ user }) => (
                      <div key={user.id} className="flex items-center gap-2 group">
                        <div className="w-7 h-7 rounded-full bg-accent-dim overflow-hidden flex-shrink-0">
                          {user.avatarUrl
                            ? <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                            : <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white">{user.name?.charAt(0)}</div>
                          }
                        </div>
                        <span className="text-sm text-white/70 flex-1">{user.name}</span>
                        <button
                          onClick={() => handleUnassign(user.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded text-white/30 hover:text-[#ef4444] transition-all"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    {!task.assignees?.length && <p className="text-sm text-white/25">No assignees</p>}
                  </div>

                  <AnimatePresence>
                    {showMemberPicker && availableMembers.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="mt-2 glass rounded-xl border border-bg-border overflow-hidden"
                      >
                        {availableMembers.map(m => (
                          <button
                            key={m.id}
                            onClick={() => handleAssign(m.id)}
                            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-bg-elevated transition-colors text-left"
                          >
                            <div className="w-6 h-6 rounded-full bg-accent-dim overflow-hidden flex-shrink-0">
                              {m.avatarUrl
                                ? <img src={m.avatarUrl} alt={m.name} className="w-full h-full object-cover" />
                                : <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-white">{m.name?.charAt(0)}</div>
                              }
                            </div>
                            <span className="text-sm text-white/70">{m.name}</span>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* AI Insights */}
                <div className="glass rounded-xl border border-accent-DEFAULT/20 p-4 space-y-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Sparkles className="w-4 h-4 text-accent-glow" />
                    <span className="text-sm font-display font-semibold text-white/80">AI Insights</span>
                    {task.aiScore != null && (
                      <span className="ml-auto text-xs bg-accent-DEFAULT/20 text-accent-glow px-2 py-0.5 rounded-full font-mono">
                        Score: {task.aiScore}
                      </span>
                    )}
                  </div>

                  {task.aiReasoning && (
                    <div>
                      <button
                        onClick={() => setShowAiReasoning(p => !p)}
                        className="text-xs text-white/40 hover:text-white/70 flex items-center gap-1 transition-colors"
                      >
                        AI reasoning {showAiReasoning ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>
                      <AnimatePresence>
                        {showAiReasoning && (
                          <motion.p
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="text-xs text-white/50 mt-1.5 leading-relaxed"
                          >
                            {task.aiReasoning}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={handleSuggestDueDate}
                      disabled={aiLoading.dueDate}
                      className="flex items-center gap-1.5 text-xs bg-accent-DEFAULT/15 hover:bg-accent-DEFAULT/25 text-accent-glow border border-accent-DEFAULT/20 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                    >
                      {aiLoading.dueDate ? <Loader2 className="w-3 h-3 animate-spin" /> : <Calendar className="w-3 h-3" />}
                      Suggest due date
                    </button>
                    <button
                      onClick={handleSummarize}
                      disabled={aiLoading.summary}
                      className="flex items-center gap-1.5 text-xs bg-accent-DEFAULT/15 hover:bg-accent-DEFAULT/25 text-accent-glow border border-accent-DEFAULT/20 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                    >
                      {aiLoading.summary ? <Loader2 className="w-3 h-3 animate-spin" /> : <MessageSquare className="w-3 h-3" />}
                      Summarize discussion
                    </button>
                  </div>

                  <AnimatePresence>
                    {aiData.dueDate && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-bg-elevated rounded-lg p-3 space-y-2"
                      >
                        <p className="text-xs text-white/50">
                          Suggested: <span className="text-accent-glow font-semibold">
                            {format(parseISO(aiData.dueDate.suggestedDate), 'MMM d, yyyy')}
                          </span>
                        </p>
                        <p className="text-xs text-white/40 leading-relaxed">{aiData.dueDate.reasoning}</p>
                        <button
                          onClick={() => { patch('dueDate', aiData.dueDate.suggestedDate); setAiData(p => ({ ...p, dueDate: null })); }}
                          className="text-xs text-accent-glow hover:underline transition-colors"
                        >
                          Apply suggestion →
                        </button>
                      </motion.div>
                    )}
                    {aiData.summary && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-bg-elevated rounded-lg p-3"
                      >
                        <p className="text-xs text-white/50 leading-relaxed">{aiData.summary.summary}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Dependencies */}
                {task.dependsOn?.length > 0 && (
                  <div>
                    <label className="text-[10px] text-white/30 uppercase tracking-wider mb-2 block font-display">Dependencies</label>
                    <div className="space-y-1.5">
                      {task.dependsOn.map(dep => (
                        <div key={dep.id} className="flex items-center gap-2 py-1.5 px-3 rounded-lg bg-bg-elevated border border-bg-border">
                          <Link2 className="w-3.5 h-3.5 text-white/30" />
                          <span className="text-sm text-white/60 flex-1 truncate">{dep.title}</span>
                          <span className="text-[10px] text-white/30">{dep.status?.replace('_', ' ')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Comments */}
                <div>
                  <label className="text-[10px] text-white/30 uppercase tracking-wider mb-3 block font-display">
                    Comments {task.comments?.length > 0 && `(${task.comments.length})`}
                  </label>
                  <div className="space-y-3 mb-4">
                    {task.comments?.map(c => (
                      <div key={c.id} className="flex gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-accent-dim flex-shrink-0 overflow-hidden">
                          {c.author?.avatarUrl
                            ? <img src={c.author.avatarUrl} alt={c.author.name} className="w-full h-full object-cover" />
                            : <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-white">{c.author?.name?.charAt(0)}</div>
                          }
                        </div>
                        <div className="flex-1">
                          <div className="flex items-baseline gap-2 mb-0.5">
                            <span className="text-xs font-semibold text-white/70">{c.author?.name}</span>
                            <span className="text-[10px] text-white/25">
                              {formatDistanceToNow(parseISO(c.createdAt), { addSuffix: true })}
                            </span>
                          </div>
                          <p className="text-sm text-white/55 leading-relaxed">{c.content}</p>
                        </div>
                      </div>
                    ))}
                    {!task.comments?.length && (
                      <p className="text-sm text-white/25">No comments yet — start the conversation.</p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <input
                      value={newComment}
                      onChange={e => setNewComment(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAddComment(); } }}
                      placeholder="Add a comment…"
                      className="flex-1 bg-bg-elevated border border-bg-border rounded-xl px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus:border-accent-DEFAULT transition-colors"
                    />
                    <button
                      onClick={handleAddComment}
                      disabled={!newComment.trim() || postingComment}
                      className="px-4 py-2 bg-accent-DEFAULT hover:bg-accent-glow disabled:opacity-40 text-white text-sm rounded-xl transition-colors font-semibold"
                    >
                      {postingComment ? '…' : 'Post'}
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
