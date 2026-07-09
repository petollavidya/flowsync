import { useState, useMemo } from 'react';
import {
  startOfDay, addDays, differenceInDays, parseISO, format,
  eachDayOfInterval, startOfWeek, isSameDay, isToday
} from 'date-fns';

const PRIORITY_BAR = {
  LOW: 'bg-[#64748b]',
  MEDIUM: 'bg-[#3b82f6]',
  HIGH: 'bg-[#f59e0b]',
  URGENT: 'bg-[#ef4444]',
};

const DAY_WIDTH = 32; // px per day
const WINDOW_DAYS = 30;

export default function GanttView({ projectData, onTaskClick }) {
  const [windowStart, setWindowStart] = useState(() => startOfDay(new Date()));

  const lists = projectData?.boards?.[0]?.lists ?? [];
  const allTasks = lists.flatMap(l => l.tasks.map(t => ({ ...t, listName: l.name })));

  const days = useMemo(() =>
    eachDayOfInterval({ start: windowStart, end: addDays(windowStart, WINDOW_DAYS - 1) }),
    [windowStart]
  );

  const weeks = useMemo(() => {
    const result = [];
    let i = 0;
    while (i < days.length) {
      const weekStart = days[i];
      const daysInWeek = Math.min(7, days.length - i);
      result.push({ weekStart, daysCount: daysInWeek });
      i += daysInWeek;
    }
    return result;
  }, [days]);

  const scheduledTasks = allTasks.filter(t => t.startDate || t.dueDate);
  const unscheduled = allTasks.filter(t => !t.startDate && !t.dueDate);

  function getBarStyle(task) {
    const start = task.startDate ? parseISO(task.startDate) : (task.dueDate ? parseISO(task.dueDate) : null);
    const end = task.dueDate ? parseISO(task.dueDate) : start;
    if (!start || !end) return null;

    const startOffset = differenceInDays(start, windowStart);
    const duration = Math.max(1, differenceInDays(end, start) + 1);

    const left = startOffset * DAY_WIDTH;
    const width = duration * DAY_WIDTH;

    if (left + width < 0 || left > WINDOW_DAYS * DAY_WIDTH) return null;

    return {
      left: Math.max(0, left),
      width: Math.max(DAY_WIDTH, left < 0 ? width + left : width),
    };
  }

  const todayOffset = differenceInDays(startOfDay(new Date()), windowStart);

  return (
    <div className="flex flex-col h-full bg-bg-DEFAULT overflow-hidden">
      {/* Controls */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-bg-border flex-shrink-0">
        <button
          onClick={() => setWindowStart(d => addDays(d, -7))}
          className="px-3 py-1.5 text-xs text-white/60 hover:text-white bg-bg-elevated hover:bg-bg-border rounded-lg transition-colors"
        >
          ← 1 week
        </button>
        <span className="text-sm font-display text-white/50">
          {format(windowStart, 'MMM d')} – {format(addDays(windowStart, WINDOW_DAYS - 1), 'MMM d, yyyy')}
        </span>
        <button
          onClick={() => setWindowStart(d => addDays(d, 7))}
          className="px-3 py-1.5 text-xs text-white/60 hover:text-white bg-bg-elevated hover:bg-bg-border rounded-lg transition-colors"
        >
          1 week →
        </button>
        <button
          onClick={() => setWindowStart(startOfDay(new Date()))}
          className="ml-auto px-3 py-1.5 text-xs text-accent-glow hover:text-white bg-accent-DEFAULT/15 hover:bg-accent-DEFAULT/25 rounded-lg transition-colors"
        >
          Today
        </button>
      </div>

      <div className="flex-1 overflow-auto">
        <div className="flex">
          {/* Left: task names */}
          <div className="w-56 flex-shrink-0 border-r border-bg-border">
            {/* Week header spacer */}
            <div className="h-8 border-b border-bg-border" />
            {/* Day header spacer */}
            <div className="h-7 border-b border-bg-border" />

            {/* Group rows */}
            {lists.map(list => {
              const listTasks = scheduledTasks.filter(t => t.listName === list.name);
              if (!listTasks.length) return null;
              return (
                <div key={list.id}>
                  <div className="px-3 py-1.5 bg-bg-elevated border-b border-bg-border">
                    <span className="text-xs font-display font-semibold text-white/50 uppercase tracking-wider">{list.name}</span>
                  </div>
                  {listTasks.map(task => (
                    <div
                      key={task.id}
                      onClick={() => onTaskClick?.(task)}
                      className="h-9 px-3 flex items-center border-b border-bg-border/50 hover:bg-bg-elevated cursor-pointer group"
                    >
                      <span className="text-xs text-white/70 group-hover:text-white truncate transition-colors">{task.title}</span>
                    </div>
                  ))}
                </div>
              );
            })}

            {/* Unscheduled header */}
            {unscheduled.length > 0 && (
              <>
                <div className="px-3 py-1.5 bg-bg-elevated border-b border-bg-border mt-2">
                  <span className="text-xs font-display font-semibold text-white/30 uppercase tracking-wider">Unscheduled</span>
                </div>
                {unscheduled.map(task => (
                  <div
                    key={task.id}
                    onClick={() => onTaskClick?.(task)}
                    className="h-9 px-3 flex items-center border-b border-bg-border/50 hover:bg-bg-elevated cursor-pointer group"
                  >
                    <span className="text-xs text-white/40 group-hover:text-white/70 truncate transition-colors">{task.title}</span>
                  </div>
                ))}
              </>
            )}
          </div>

          {/* Right: timeline */}
          <div className="flex-1 overflow-x-auto" style={{ minWidth: 0 }}>
            <div style={{ width: WINDOW_DAYS * DAY_WIDTH, position: 'relative' }}>
              {/* Week header */}
              <div className="flex h-8 border-b border-bg-border sticky top-0 bg-bg-DEFAULT z-10">
                {weeks.map(({ weekStart, daysCount }, i) => (
                  <div
                    key={i}
                    className="border-r border-bg-border flex items-center px-2"
                    style={{ width: daysCount * DAY_WIDTH, flexShrink: 0 }}
                  >
                    <span className="text-[10px] text-white/40 font-display whitespace-nowrap">
                      {format(weekStart, 'MMM d')}
                    </span>
                  </div>
                ))}
              </div>

              {/* Day header */}
              <div className="flex h-7 border-b border-bg-border bg-bg-DEFAULT sticky top-8 z-10">
                {days.map((day, i) => (
                  <div
                    key={i}
                    className={`border-r border-bg-border/50 flex items-center justify-center flex-shrink-0 ${isToday(day) ? 'bg-accent-DEFAULT/20' : ''}`}
                    style={{ width: DAY_WIDTH }}
                  >
                    <span className={`text-[9px] font-mono ${isToday(day) ? 'text-accent-glow font-bold' : 'text-white/25'}`}>
                      {format(day, 'd')}
                    </span>
                  </div>
                ))}
              </div>

              {/* Today marker */}
              {todayOffset >= 0 && todayOffset < WINDOW_DAYS && (
                <div
                  className="absolute top-0 bottom-0 w-px bg-accent-DEFAULT/60 z-20 pointer-events-none"
                  style={{ left: todayOffset * DAY_WIDTH + DAY_WIDTH / 2 }}
                />
              )}

              {/* Task bars */}
              {lists.map(list => {
                const listTasks = scheduledTasks.filter(t => t.listName === list.name);
                if (!listTasks.length) return null;
                return (
                  <div key={list.id}>
                    {/* List header row */}
                    <div className="h-[2.125rem] border-b border-bg-border bg-bg-elevated/50" />
                    {listTasks.map(task => {
                      const bar = getBarStyle(task);
                      return (
                        <div
                          key={task.id}
                          className="h-9 border-b border-bg-border/50 relative flex items-center"
                          onClick={() => onTaskClick?.(task)}
                        >
                          {bar && (
                            <div
                              className={`absolute h-5 rounded-full opacity-80 hover:opacity-100 cursor-pointer transition-opacity ${PRIORITY_BAR[task.priority] ?? 'bg-accent-DEFAULT'}`}
                              style={{ left: bar.left, width: bar.width }}
                              title={task.title}
                            >
                              <span className="px-2 text-[10px] text-white font-semibold truncate block leading-5">
                                {task.title}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}

              {/* Unscheduled section - no bars, just empty rows */}
              {unscheduled.length > 0 && (
                <div>
                  <div className="h-[2.125rem] border-b border-bg-border bg-bg-elevated/30 mt-2" />
                  {unscheduled.map(task => (
                    <div key={task.id} className="h-9 border-b border-bg-border/50 flex items-center px-3">
                      <span className="text-[10px] text-white/20 italic">No dates set</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
