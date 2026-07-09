import { useState, useMemo } from 'react';
import {
  startOfMonth, endOfMonth, eachDayOfInterval, getDay,
  addMonths, subMonths, format, parseISO, isSameDay, isToday,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import TaskDetailModal from './TaskDetailModal';

const PRIORITY_CHIP = {
  LOW: 'bg-[#64748b]/80',
  MEDIUM: 'bg-[#3b82f6]/80',
  HIGH: 'bg-[#f59e0b]/80',
  URGENT: 'bg-[#ef4444]/80',
};

export default function CalendarView({ projectData, workspaceMembers }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedTask, setSelectedTask] = useState(null);

  const lists = projectData?.boards?.[0]?.lists ?? [];
  const allTasks = lists.flatMap(l => l.tasks);

  const days = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  // Pad beginning with empty cells for day-of-week alignment (Sunday = 0)
  const startPadding = getDay(days[0]);

  function getTasksForDay(day) {
    return allTasks.filter(t => {
      if (!t.dueDate) return false;
      try { return isSameDay(parseISO(t.dueDate), day); }
      catch { return false; }
    });
  }

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="flex flex-col h-full p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentMonth(m => subMonths(m, 1))}
            className="p-2 rounded-xl hover:bg-bg-elevated text-white/50 hover:text-white transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display text-xl font-semibold text-white">
            {format(currentMonth, 'MMMM yyyy')}
          </h2>
          <button
            onClick={() => setCurrentMonth(m => addMonths(m, 1))}
            className="p-2 rounded-xl hover:bg-bg-elevated text-white/50 hover:text-white transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
        <button
          onClick={() => setCurrentMonth(new Date())}
          className="text-xs text-accent-glow border border-accent-DEFAULT/30 bg-accent-DEFAULT/10 hover:bg-accent-DEFAULT/20 px-3 py-1.5 rounded-lg transition-colors"
        >
          Today
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 mb-2">
        {weekDays.map(d => (
          <div key={d} className="text-center text-xs font-display font-semibold text-white/30 uppercase tracking-wider py-2">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="flex-1 grid grid-cols-7 gap-px bg-bg-border rounded-2xl overflow-hidden border border-bg-border">
        {/* Start padding */}
        {Array.from({ length: startPadding }).map((_, i) => (
          <div key={`pad-${i}`} className="bg-bg-DEFAULT min-h-[100px]" />
        ))}

        {/* Day cells */}
        {days.map(day => {
          const dayTasks = getTasksForDay(day);
          const today = isToday(day);
          return (
            <div
              key={day.toISOString()}
              className="bg-bg-DEFAULT hover:bg-bg-surface/50 transition-colors p-2 min-h-[100px] flex flex-col"
            >
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-display font-semibold mb-1 ${
                today ? 'bg-accent-DEFAULT text-white' : 'text-white/40'
              }`}>
                {format(day, 'd')}
              </div>
              <div className="space-y-0.5 flex-1 overflow-hidden">
                {dayTasks.slice(0, 3).map(task => (
                  <button
                    key={task.id}
                    onClick={() => setSelectedTask(task)}
                    className={`w-full text-left text-[10px] text-white font-medium px-1.5 py-0.5 rounded-md truncate transition-opacity hover:opacity-90 ${PRIORITY_CHIP[task.priority] ?? 'bg-accent-DEFAULT/80'}`}
                  >
                    {task.title}
                  </button>
                ))}
                {dayTasks.length > 3 && (
                  <p className="text-[10px] text-white/30 px-1">+{dayTasks.length - 3} more</p>
                )}
              </div>
            </div>
          );
        })}

        {/* End padding to complete last row */}
        {(() => {
          const totalCells = startPadding + days.length;
          const remainder = totalCells % 7;
          if (!remainder) return null;
          return Array.from({ length: 7 - remainder }).map((_, i) => (
            <div key={`end-${i}`} className="bg-bg-DEFAULT min-h-[100px]" />
          ));
        })()}
      </div>

      {selectedTask && (
        <TaskDetailModal
          taskId={selectedTask.id}
          onClose={() => setSelectedTask(null)}
          onUpdate={() => {}}
          workspaceMembers={workspaceMembers}
        />
      )}
    </div>
  );
}
