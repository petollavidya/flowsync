import { useState, useRef } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, X, GripVertical } from 'lucide-react';
import { taskApi } from '../../services/endpoints';
import TaskCard from './TaskCard';

export default function KanbanColumn({ list, onAddTask, onTaskUpdate, onTaskDelete, workspaceMembers, isDragging }) {
  const [addingTask, setAddingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const inputRef = useRef(null);

  const {
    attributes, listeners, setNodeRef: setSortableRef,
    transform, transition, isDragging: isColDragging,
  } = useSortable({ id: list.id, data: { type: 'column', list } });

  const { setNodeRef: setDropRef } = useDroppable({ id: list.id, data: { list } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isColDragging ? 0.4 : 1,
  };

  async function handleAddTask() {
    if (!newTaskTitle.trim() || saving) return;
    setSaving(true);
    try {
      const task = await taskApi.create(list.id, { title: newTaskTitle.trim(), status: 'TODO', priority: 'MEDIUM' });
      onAddTask(list.id, task);
      setNewTaskTitle('');
      setAddingTask(false);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleAddTask();
    if (e.key === 'Escape') { setAddingTask(false); setNewTaskTitle(''); }
  }

  const accentColor = list.color ?? '#6366f1';

  return (
    <div ref={setSortableRef} style={style} className="w-72 flex-shrink-0">
      <div className="rounded-2xl bg-bg-surface border border-bg-border overflow-hidden flex flex-col max-h-[calc(100vh-12rem)]">
        {/* Color accent bar */}
        <div className="h-1 w-full" style={{ backgroundColor: accentColor }} />

        {/* Header */}
        <div className="px-4 pt-3 pb-2 flex items-center gap-2 group">
          <button
            {...attributes}
            {...listeners}
            className="opacity-0 group-hover:opacity-40 hover:!opacity-80 transition-opacity cursor-grab active:cursor-grabbing p-0.5 rounded"
          >
            <GripVertical className="w-3.5 h-3.5 text-white" />
          </button>
          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: accentColor }} />
          <h3 className="font-display font-semibold text-sm text-white/90 flex-1 truncate">{list.name}</h3>
          <span className="text-xs text-white/30 font-mono bg-bg-elevated px-2 py-0.5 rounded-full">
            {list.tasks.length}
          </span>
        </div>

        {/* Tasks */}
        <div
          ref={setDropRef}
          className="flex-1 overflow-y-auto px-3 pb-2 space-y-2 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-bg-border"
        >
          <SortableContext items={list.tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
            <AnimatePresence initial={false}>
              {list.tasks.map(task => (
                <motion.div
                  key={task.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
                  transition={{ duration: 0.2 }}
                >
                  <TaskCard
                    task={task}
                    listId={list.id}
                    onUpdate={onTaskUpdate}
                    onDelete={onTaskDelete}
                    workspaceMembers={workspaceMembers}
                  />
                </motion.div>
              ))}
            </AnimatePresence>

            {list.tasks.length === 0 && !isDragging && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-6 text-center"
              >
                <p className="text-xs text-white/20">No tasks yet</p>
              </motion.div>
            )}
          </SortableContext>
        </div>

        {/* Add task */}
        <div className="px-3 pb-3">
          <AnimatePresence>
            {addingTask ? (
              <motion.div
                key="input"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div className="glass rounded-xl p-3 border border-accent-DEFAULT/30">
                  <textarea
                    ref={inputRef}
                    autoFocus
                    value={newTaskTitle}
                    onChange={e => setNewTaskTitle(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Task title…"
                    rows={2}
                    className="w-full bg-transparent text-sm text-white placeholder-white/30 resize-none outline-none font-body"
                  />
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={handleAddTask}
                      disabled={!newTaskTitle.trim() || saving}
                      className="flex-1 py-1.5 text-xs font-semibold rounded-lg bg-accent-DEFAULT hover:bg-accent-glow disabled:opacity-40 transition-colors text-white"
                    >
                      {saving ? 'Adding…' : 'Add task'}
                    </button>
                    <button
                      onClick={() => { setAddingTask(false); setNewTaskTitle(''); }}
                      className="p-1.5 rounded-lg hover:bg-bg-elevated transition-colors text-white/40 hover:text-white/80"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.button
                key="btn"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={() => setAddingTask(true)}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-white/30 hover:text-white/70 hover:bg-bg-elevated rounded-xl transition-all group"
              >
                <Plus className="w-3.5 h-3.5 group-hover:text-accent-glow transition-colors" />
                Add task
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
