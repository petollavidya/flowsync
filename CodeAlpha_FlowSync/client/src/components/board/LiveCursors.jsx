import { useState, useEffect, useRef, useCallback } from 'react';
import { getSocket } from '../../services/socket';

const CURSOR_COLORS = ['#6366f1','#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6'];

export default function LiveCursors({ boardRef }) {
  const [cursors, setCursors] = useState({});
  const lastEmitRef = useRef(0);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    socket.on('cursor:update', ({ socketId, userId, name, cursor }) => {
      if (socketId === socket.id) return;
      setCursors(prev => ({ ...prev, [socketId]: { userId, name, cursor, socketId } }));
    });

    socket.on('presence:update', (users) => {
      const activeIds = new Set(users.map(u => u.socketId));
      setCursors(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(id => { if (!activeIds.has(id)) delete next[id]; });
        return next;
      });
    });

    return () => {
      socket.off('cursor:update');
      socket.off('presence:update');
    };
  }, []);

  const handleMouseMove = useCallback((e) => {
    const now = Date.now();
    if (now - lastEmitRef.current < 50) return; // ~20/sec
    lastEmitRef.current = now;

    const container = boardRef?.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    getSocket()?.emit('cursor:move', { x, y });
  }, [boardRef]);

  useEffect(() => {
    const el = boardRef?.current;
    if (!el) return;
    el.addEventListener('mousemove', handleMouseMove);
    return () => el.removeEventListener('mousemove', handleMouseMove);
  }, [boardRef, handleMouseMove]);

  const cursorList = Object.values(cursors);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-40">
      {cursorList.map((c, i) => {
        const color = CURSOR_COLORS[i % CURSOR_COLORS.length];
        return (
          <div
            key={c.socketId}
            className="absolute transition-all duration-75"
            style={{ left: `${c.cursor?.x ?? 0}%`, top: `${c.cursor?.y ?? 0}%` }}
          >
            {/* Cursor SVG */}
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style={{ filter: `drop-shadow(0 0 4px ${color}80)` }}>
              <path d="M3 2L17 9L10 11L7 18L3 2Z" fill={color} stroke="white" strokeWidth="1" />
            </svg>
            {/* Name label */}
            <div
              className="absolute top-4 left-3 text-[10px] font-semibold px-1.5 py-0.5 rounded-md whitespace-nowrap"
              style={{ backgroundColor: color, color: '#fff' }}
            >
              {c.name}
            </div>
          </div>
        );
      })}
    </div>
  );
}
