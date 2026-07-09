import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Sparkles, ChevronDown, ChevronUp, Loader2, Zap } from 'lucide-react';
import { aiApi } from '../../services/endpoints';

export default function AIPriorityPanel({ boardId, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expanded, setExpanded] = useState({});

  async function handlePrioritize() {
    setLoading(true);
    setError(null);
    try {
      const result = await aiApi.prioritizeBoard(boardId);
      setItems(result);
    } catch (e) {
      setError('Failed to prioritize. Try again.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  function toggleExpand(id) {
    setExpanded(p => ({ ...p, [id]: !p[id] }));
  }

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 30, stiffness: 280 }}
      className="fixed right-0 top-0 h-full w-80 bg-bg-surface border-l border-bg-border z-40 flex flex-col shadow-2xl shadow-black/50"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-bg-border flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-accent-DEFAULT/20 border border-accent-DEFAULT/30 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-accent-glow" />
          </div>
          <div>
            <p className="font-display font-semibold text-white text-sm">AI Prioritizer</p>
            <p className="text-[10px] text-white/30">Smart task ranking</p>
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-bg-elevated text-white/30 hover:text-white transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Action */}
      <div className="px-5 py-4 border-b border-bg-border flex-shrink-0">
        <button
          onClick={handlePrioritize}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-accent-DEFAULT hover:bg-accent-glow disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-colors"
        >
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing board…</>
          ) : (
            <><Zap className="w-4 h-4" /> Prioritize board</>
          )}
        </button>
        {error && <p className="text-xs text-[#ef4444] mt-2 text-center">{error}</p>}
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {!items.length && !loading && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-full text-center px-6"
            >
              <div className="w-16 h-16 rounded-2xl bg-bg-elevated border border-bg-border flex items-center justify-center mb-4">
                <Sparkles className="w-7 h-7 text-white/20" />
              </div>
              <p className="text-sm text-white/30 font-display">Ready to analyze</p>
              <p className="text-xs text-white/20 mt-1">Click "Prioritize board" to rank tasks by impact and urgency.</p>
            </motion.div>
          )}

          {items.length > 0 && (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-4 space-y-2"
            >
              <p className="text-xs text-white/30 mb-3 font-display">{items.length} tasks ranked</p>
              {items.map((item, i) => {
                const isTop3 = i < 3;
                const isOpen = expanded[item.id];
                const scoreColor = item.aiScore >= 80 ? '#ef4444' : item.aiScore >= 60 ? '#f59e0b' : '#6366f1';
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className={`rounded-xl border p-3 transition-all ${
                      isTop3
                        ? 'border-accent-DEFAULT/40 bg-accent-DEFAULT/5 shadow-[0_0_12px_rgba(99,102,241,0.15)]'
                        : 'border-bg-border bg-bg-elevated'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                        isTop3 ? 'bg-accent-DEFAULT text-white' : 'bg-bg-border text-white/40'
                      }`}>
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white/85 font-medium truncate">{item.title}</p>
                        <p className="text-[10px] text-white/30 mt-0.5">{item.listName}</p>
                        {/* Score bar */}
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-bg-border rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${item.aiScore}%` }}
                              transition={{ delay: i * 0.04 + 0.2, duration: 0.5, ease: 'easeOut' }}
                              className="h-full rounded-full"
                              style={{ backgroundColor: scoreColor }}
                            />
                          </div>
                          <span className="text-[10px] font-mono font-bold" style={{ color: scoreColor }}>
                            {item.aiScore}
                          </span>
                        </div>
                      </div>
                    </div>

                    {item.aiReasoning && (
                      <div className="mt-2">
                        <button
                          onClick={() => toggleExpand(item.id)}
                          className="flex items-center gap-1 text-[10px] text-white/30 hover:text-white/60 transition-colors"
                        >
                          {isOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          Why?
                        </button>
                        <AnimatePresence>
                          {isOpen && (
                            <motion.p
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="text-[10px] text-white/40 leading-relaxed mt-1.5"
                            >
                              {item.aiReasoning}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
