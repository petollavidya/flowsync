import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { motion } from 'framer-motion';
import { MessageSquare, AlertCircle, Zap } from 'lucide-react';
import { format, isPast, isToday, parseISO } from 'date-fns';
import TaskDetailModal from './TaskDetailModal';

const PRIORITY_STYLES = {
  LOW: { color: '#64748b', label: 'Low', bg: 'bg-[#64748b]/15 text-[#64748b]' },
  MEDIUM: { color: '#3b82f6', label: 'Med', bg: 'bg-[#3b82f6]/15 text-[#3b82f6]' },
  HIGH: { color: '#f59e0b', label: 'High', bg: 'bg-[#f59e0b]/15 text-[#f59e0b]' },
  URGENT: { color: '#ef4444', label: '!!!', bg: 'bg-[#ef4444]/15 text-[#ef4444]' },
};

const STATUS_DOTS = {
  TODO: 'bg-white/20',
  IN_PROGRESS: 'bg-[#3b82f6]',
  IN_REVIEW: 'bg-[#f59e0b]',
  DONE: 'bg-emerald-500',
};

export default function TaskCard({ task, listId, onUpdate, onDelete, workspaceMembers, overlay }) {
  const [modalOpen, setModalOpen] = useState(false);

  const {
    attributes, listeners, setNodeRef,
    transform, transition, isDragging,
  } = useSortable({
    id: task.id,
    data: { type: 'task', task, listId },
    disabled: !!overlay,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
  };

  const priority = PRIORITY_STYLES[task.priority] ?? PRIORITY_STYLES.MEDIUM;
  const assignees = task.assignees ?? [];
  const visibleAssignees = assignees.slice(0, 3);
  const extraAssignees = assignees.length - 3;
  const dueDate = task.dueDate ? parseISO(task.dueDate) : null;
  const overdue = dueDate && isPast(dueDate) && task.status !== 'DONE';
  const dueToday = dueDate && isToday(dueDate);

  function dueDateDisplay() {
    if (!dueDate) return null;
    return format(dueDate, 'MMM d');
  }

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        onClick={() => !overlay && setModalOpen(true)}
        className={`
          glass rounded-xl p-3 border cursor-pointer select-none
          transition-all duration-200 group
          ${isDragging
            ? 'opacity-30 border-accent-DEFAULT/50 shadow-lg shadow-accent-DEFAULT/20'
            : 'border-bg-border hover:border-accent-DEFAULT/30 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/30'
          }
          ${overlay ? 'shadow-2xl shadow-accent-DEFAULT/30 border-accent-DEFAULT/50' : ''}
        `}
      >
        {/* Labels */}
        {task.labels?.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {task.labels.slice(0, 3).map(({ label }) => (
              <span
                key={label.id}
                className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                style={{ backgroundColor: label.color + '30', color: label.color }}
              >
                {label.name}
              </span>
            ))}
          </div>
        )}

        {/* Title row */}
        <div className="flex items-start gap-2 mb-2">
          <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${STATUS_DOTS[task.status] ?? 'bg-white/20'}`} />
          <p className="text-sm text-white/85 font-body leading-snug flex-1 group-hover:text-white transition-colors">
            {task.title}
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-2 mt-2.5">
          {/* Priority badge */}
          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${priority.bg}`}>
            {priority.label}
          </span>

          {/* Due date */}
          {dueDate && (
            <span className={`text-[10px] font-mono ${overdue ? 'text-[#ef4444]' : dueToday ? 'text-[#f59e0b]' : 'text-white/35'}`}>
              {overdue && <AlertCircle className="w-2.5 h-2.5 inline mr-0.5 mb-0.5" />}
              {dueDateDisplay()}
            </span>
          )}

          <div className="flex-1" />

          {/* AI score */}
          {task.aiScore != null && (
            <div className="flex items-center gap-0.5 text-[10px] text-accent-glow/80 bg-accent-DEFAULT/10 px-1.5 py-0.5 rounded-md">
              <Zap className="w-2.5 h-2.5" />
              {task.aiScore}
            </div>
          )}

          {/* Comments */}
          {task._count?.comments > 0 && (
            <div className="flex items-center gap-1 text-[10px] text-white/30">
              <MessageSquare className="w-3 h-3" />
              {task._count.comments}
            </div>
          )}

          {/* Assignee avatars */}
          {visibleAssignees.length > 0 && (
            <div className="flex -space-x-1.5">
              {visibleAssignees.map(({ user }) => (
                <div
                  key={user.id}
                  title={user.name}
                  className="w-5 h-5 rounded-full border border-bg-surface bg-accent-dim overflow-hidden flex-shrink-0"
                >
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[8px] font-bold text-white">
                      {user.name?.charAt(0)}
                    </div>
                  )}
                </div>
              ))}
              {extraAssignees > 0 && (
                <div className="w-5 h-5 rounded-full border border-bg-surface bg-bg-elevated text-[8px] font-bold text-white/50 flex items-center justify-center">
                  +{extraAssignees}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <TaskDetailModal
          taskId={task.id}
          onClose={() => setModalOpen(false)}
          onUpdate={(updates) => onUpdate?.(task.id, updates)}
          workspaceMembers={workspaceMembers}
        />
      )}
    </>
  );
}
