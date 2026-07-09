import { useState, useEffect } from 'react';
import { getSocket } from '../../services/socket';

export default function PresenceBar() {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    socket.on('presence:update', setUsers);
    return () => socket.off('presence:update', setUsers);
  }, []);

  if (!users.length) return null;

  return (
    <div className="flex items-center gap-1.5" title="Online now">
      {users.slice(0, 8).map(u => (
        <div key={u.socketId} className="relative group">
          <div className="w-7 h-7 rounded-full overflow-hidden border-2 border-bg-surface ring-1 ring-emerald-500/60 transition-transform group-hover:scale-110">
            {u.avatarUrl
              ? <img src={u.avatarUrl} alt={u.name} className="w-full h-full object-cover" />
              : (
                <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white bg-accent-dim">
                  {u.name?.charAt(0)}
                </div>
              )
            }
          </div>
          <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 bg-emerald-400 rounded-full border border-bg-surface" />
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-bg-elevated border border-bg-border rounded-lg text-xs text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
            {u.name}
          </div>
        </div>
      ))}
      {users.length > 8 && (
        <div className="w-7 h-7 rounded-full bg-bg-elevated border border-bg-border flex items-center justify-center text-[10px] text-white/50 font-semibold">
          +{users.length - 8}
        </div>
      )}
    </div>
  );
}
