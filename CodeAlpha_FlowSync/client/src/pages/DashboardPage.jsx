import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, Plus, LogOut, Folder, ChevronDown, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { projectApi } from '../services/endpoints';

export default function DashboardPage() {
  const { user, workspaces, logout, refresh } = useAuth();
  const navigate = useNavigate();

  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (workspaces.length > 0 && !activeWorkspace) {
      setActiveWorkspace(workspaces[0]);
    }
  }, [workspaces, activeWorkspace]);

  const loadProjects = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    try {
      const { data } = await projectApi.list(activeWorkspace.id);
      setProjects(data);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim() || !activeWorkspace) return;
    setCreating(true);
    try {
      const { data } = await projectApi.create(activeWorkspace.id, {
        name: newProjectName,
        description: newProjectDesc,
      });
      setProjects((prev) => [data, ...prev]);
      setNewProjectName('');
      setNewProjectDesc('');
      setShowNewProject(false);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-white">
      {/* Top bar */}
      <header className="border-b border-bg-border">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center">
              <Zap size={18} />
            </div>
            <span className="text-lg font-display font-semibold">FlowSync</span>
          </div>

          <div className="flex items-center gap-4">
            {workspaces.length > 0 && (
              <div className="relative">
                <select
                  value={activeWorkspace?.id || ''}
                  onChange={(e) => setActiveWorkspace(workspaces.find((w) => w.id === e.target.value))}
                  className="appearance-none bg-bg-elevated border border-bg-border rounded-lg px-4 py-2 pr-9 text-sm text-white focus:outline-none focus:ring-2 focus:ring-accent/50"
                >
                  {workspaces.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            )}

            <div className="flex items-center gap-2 text-sm text-slate-300">
              <div className="w-8 h-8 rounded-full bg-accent/30 flex items-center justify-center text-xs font-medium">
                {user?.name?.charAt(0)}
              </div>
              <span className="hidden sm:inline">{user?.name}</span>
            </div>

            <button
              onClick={logout}
              className="p-2 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition"
              title="Log out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-display font-semibold">Projects</h1>
            <p className="text-slate-400 text-sm mt-1">
              {activeWorkspace ? activeWorkspace.name : 'Loading workspace...'}
            </p>
          </div>
          <button
            onClick={() => setShowNewProject((v) => !v)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-dim text-sm font-medium transition"
          >
            <Plus size={16} /> New Project
          </button>
        </div>

        {showNewProject && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            onSubmit={handleCreateProject}
            className="glass rounded-xl p-5 mb-6 space-y-3"
          >
            <input
              autoFocus
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Project name"
              className="w-full px-4 py-2.5 rounded-lg bg-bg-elevated border border-bg-border text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 transition"
            />
            <textarea
              value={newProjectDesc}
              onChange={(e) => setNewProjectDesc(e.target.value)}
              placeholder="Description (optional)"
              rows={2}
              className="w-full px-4 py-2.5 rounded-lg bg-bg-elevated border border-bg-border text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/50 transition resize-none"
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowNewProject(false)}
                className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-dim text-sm font-medium transition flex items-center gap-2 disabled:opacity-60"
              >
                {creating && <Loader2 size={14} className="animate-spin" />}
                Create
              </button>
            </div>
          </motion.form>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={28} className="animate-spin text-accent" />
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <Folder size={40} className="mx-auto mb-3 opacity-40" />
            <p>No projects yet. Create your first one to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                onClick={() => navigate(`/projects/${p.id}`)}
                className="glass rounded-xl p-5 cursor-pointer hover:border-accent/40 border border-transparent transition group"
              >
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center mb-4"
                  style={{ backgroundColor: `${p.color}25` }}
                >
                  <Folder size={18} style={{ color: p.color }} />
                </div>
                <h3 className="font-display font-semibold mb-1 group-hover:text-accent-glow transition">
                  {p.name}
                </h3>
                {p.description && (
                  <p className="text-sm text-slate-400 line-clamp-2">{p.description}</p>
                )}
                {p.creator && (
                  <p className="text-xs text-slate-500 mt-3">Created by {p.creator.name}</p>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
