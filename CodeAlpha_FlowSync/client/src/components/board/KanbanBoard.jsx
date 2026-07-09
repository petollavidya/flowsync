import { useState, useEffect, useCallback, useRef } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  MeasuringStrategy,
} from '@dnd-kit/core';
import {
  SortableContext,
  horizontalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { taskApi, boardApi } from '../../services/endpoints';
import { getSocket } from '../../services/socket';
import TaskCard from './TaskCard';
import KanbanColumn from './KanbanColumn';

export default function KanbanBoard({ projectData, onTaskUpdate, workspaceMembers }) {
  const [lists, setLists] = useState([]);
  const [activeTask, setActiveTask] = useState(null);
  const [activeColumn, setActiveColumn] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const socketRef = useRef(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  useEffect(() => {
    if (projectData?.boards?.[0]?.lists) {
      setLists(
        projectData.boards[0].lists
          .map(l => ({
            ...l,
            tasks: [...l.tasks].sort((a, b) => a.position - b.position),
          }))
          .sort((a, b) => a.position - b.position)
      );
    }
  }, [projectData]);

  useEffect(() => {
    socketRef.current = getSocket();
    const socket = socketRef.current;
    if (!socket) return;
    socket.on('task:moved', (payload) => {
      setLists(prev => applyTaskMove(prev, payload));
    });
    return () => { socket.off('task:moved'); };
  }, []);

  function applyTaskMove(currentLists, { taskId, sourceListId, destinationListId, destinationIndex }) {
    const next = currentLists.map(l => ({ ...l, tasks: [...l.tasks] }));
    const srcList = next.find(l => l.id === sourceListId);
    const dstList = next.find(l => l.id === destinationListId);
    if (!srcList || !dstList) return currentLists;
    const taskIdx = srcList.tasks.findIndex(t => t.id === taskId);
    if (taskIdx === -1) return currentLists;
    const [task] = srcList.tasks.splice(taskIdx, 1);
    dstList.tasks.splice(destinationIndex, 0, task);
    return next;
  }

  function findListByTaskId(taskId) {
    return lists.find(l => l.tasks.some(t => t.id === taskId));
  }

  function handleDragStart(event) {
    const { active } = event;
    setIsDragging(true);
    if (active.data.current?.type === 'task') setActiveTask(active.data.current.task);
    else if (active.data.current?.type === 'column') setActiveColumn(active.data.current.list);
  }

  function handleDragOver(event) {
    const { active, over } = event;
    if (!over || active.data.current?.type !== 'task') return;
    const activeListId = active.data.current?.listId;
    const overListId = over.data.current?.listId ?? over.data.current?.list?.id;
    if (!overListId || activeListId === overListId) return;
    setLists(prev => {
      const next = prev.map(l => ({ ...l, tasks: [...l.tasks] }));
      const srcList = next.find(l => l.id === activeListId);
      const dstList = next.find(l => l.id === overListId);
      if (!srcList || !dstList) return prev;
      const taskIdx = srcList.tasks.findIndex(t => t.id === active.id);
      if (taskIdx === -1) return prev;
      const [task] = srcList.tasks.splice(taskIdx, 1);
      const overTaskIdx = dstList.tasks.findIndex(t => t.id === over.id);
      if (overTaskIdx >= 0) dstList.tasks.splice(overTaskIdx, 0, task);
      else dstList.tasks.push(task);
      return next;
    });
  }

  async function handleDragEnd(event) {
    const { active, over } = event;
    setIsDragging(false);
    setActiveTask(null);
    setActiveColumn(null);
    if (!over) return;
    const activeType = active.data.current?.type;

    if (activeType === 'column') {
      const oldIdx = lists.findIndex(l => l.id === active.id);
      const newIdx = lists.findIndex(l => l.id === over.id);
      if (oldIdx !== newIdx) {
        setLists(prev => arrayMove(prev, oldIdx, newIdx));
        try { await boardApi.reorderList(active.id, newIdx); }
        catch { setLists(prev => arrayMove(prev, newIdx, oldIdx)); }
      }
      return;
    }

    if (activeType === 'task') {
      const srcList = findListByTaskId(active.id) ?? lists.find(l => l.id === active.data.current?.listId);
      if (!srcList) return;
      const dstListId = over.data.current?.listId ?? over.data.current?.list?.id ?? srcList.id;
      const dstList = lists.find(l => l.id === dstListId);
      if (!dstList) return;
      const destIndex = dstList.tasks.findIndex(t => t.id === active.id);
      const finalIndex = destIndex >= 0 ? destIndex : dstList.tasks.length - 1;
      socketRef.current?.emit('task:moved', {
        taskId: active.id, sourceListId: srcList.id,
        destinationListId: dstListId, destinationIndex: finalIndex,
      });
      try {
        await taskApi.move(active.id, {
          destinationListId: dstListId, destinationIndex: finalIndex, sourceListId: srcList.id,
        });
      } catch (e) { console.error('Task move failed', e); }
    }
  }

  function handleAddTask(listId, task) {
    setLists(prev => prev.map(l => l.id === listId ? { ...l, tasks: [...l.tasks, task] } : l));
    onTaskUpdate?.();
  }

  function handleTaskUpdate(taskId, updates) {
    setLists(prev => prev.map(l => ({
      ...l, tasks: l.tasks.map(t => t.id === taskId ? { ...t, ...updates } : t),
    })));
    onTaskUpdate?.();
  }

  function handleTaskDelete(taskId) {
    setLists(prev => prev.map(l => ({ ...l, tasks: l.tasks.filter(t => t.id !== taskId) })));
  }

  if (!lists.length) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-bg-elevated border border-bg-border flex items-center justify-center mx-auto mb-4">
            <Plus className="w-8 h-8 text-white/20" />
          </div>
          <p className="font-display text-lg text-white/30">No lists yet</p>
          <p className="text-sm text-white/20 mt-1">Add a list to start organizing tasks</p>
        </div>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 p-6 overflow-x-auto min-h-full pb-8 items-start">
        <SortableContext items={lists.map(l => l.id)} strategy={horizontalListSortingStrategy}>
          <AnimatePresence>
            {lists.map((list, i) => (
              <motion.div
                key={list.id}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.25, delay: i * 0.04 }}
              >
                <KanbanColumn
                  list={list}
                  onAddTask={handleAddTask}
                  onTaskUpdate={handleTaskUpdate}
                  onTaskDelete={handleTaskDelete}
                  workspaceMembers={workspaceMembers}
                  isDragging={isDragging}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </SortableContext>
      </div>

      <DragOverlay dropAnimation={{ duration: 200, easing: 'cubic-bezier(0.18,0.67,0.6,1.22)' }}>
        {activeTask && (
          <div className="rotate-2 opacity-90 scale-105 pointer-events-none">
            <TaskCard task={activeTask} listId="" overlay />
          </div>
        )}
        {activeColumn && (
          <div className="opacity-70 scale-105 w-72 h-20 rounded-2xl bg-bg-elevated border border-accent-DEFAULT/40 glass" />
        )}
      </DragOverlay>
    </DndContext>
  );
}
