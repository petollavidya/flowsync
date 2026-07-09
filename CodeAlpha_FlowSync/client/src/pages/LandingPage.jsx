import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Zap, BarChart2, Users, ArrowRight, CheckCircle,
  Layers, Bell, GitBranch,
} from 'lucide-react';
import Hero3D from '../components/landing/Hero3D';

const features = [
  {
    icon: Layers,
    title: 'Visual Task Boards',
    description:
      'Drag-and-drop Kanban boards with real-time collaboration. Keep every stakeholder aligned.',
  },
  {
    icon: BarChart2,
    title: 'Analytics & Insights',
    description:
      'Burndown charts, velocity tracking, and cycle-time metrics help you ship faster with confidence.',
  },
  {
    icon: Users,
    title: 'Team Workload',
    description:
      "See who's overloaded and who has capacity at a glance — balance work, reduce burnout.",
  },
  {
    icon: Bell,
    title: 'Smart Notifications',
    description:
      'Stay informed with AI-powered nudges, mentions, and due-date reminders — without the noise.',
  },
  {
    icon: GitBranch,
    title: 'Workflow Automation',
    description:
      'Automate repetitive handoffs between statuses, assignees, and teams with no-code rules.',
  },
  {
    icon: Zap,
    title: 'AI Suggestions',
    description:
      'Intelligent task breakdowns, priority recommendations, and risk alerts powered by Claude.',
  },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
};

export default function LandingPage() {
  return (
    <div
      className="min-h-screen font-body"
      style={{ background: '#0a0a0f', color: '#e2e8f0' }}
    >
      {/* ── Nav ─────────────────────────────────────────────────────────────── */}
      <nav
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-10 h-16"
        style={{
          background: 'rgba(10,10,15,0.8)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          backdropFilter: 'blur(16px)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg,#6366f1,#818cf8)' }}
          >
            <Zap size={15} className="text-white" />
          </div>
          <span className="font-display font-bold text-lg text-white tracking-tight">
            FlowSync
          </span>
        </div>

        <div className="hidden md:flex items-center gap-8 text-sm text-slate-400">
          {['Features', 'Pricing', 'Docs', 'Blog'].map((item) => (
            <a
              key={item}
              href="#"
              className="hover:text-white transition-colors"
            >
              {item}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="text-sm text-slate-300 hover:text-white transition-colors hidden sm:block"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 active:scale-95"
            style={{ background: 'linear-gradient(135deg,#6366f1,#4338ca)' }}
          >
            Get started
          </Link>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section
        className="relative min-h-screen flex items-center justify-center px-6 overflow-hidden"
        style={{ paddingTop: 80 }}
      >
        {/* Three.js background — z-index 0, pointer-events none */}
        <Hero3D />

        {/* Ambient blur blobs — z-index 1 */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] pointer-events-none"
        >
          <div
            className="absolute rounded-full blur-3xl"
            style={{
              width: 600,
              height: 600,
              top: '10%',
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'radial-gradient(circle, rgba(99,102,241,0.14) 0%, transparent 70%)',
            }}
          />
          <div
            className="absolute rounded-full blur-3xl"
            style={{
              width: 400,
              height: 400,
              bottom: '15%',
              right: '10%',
              background: 'radial-gradient(circle, rgba(129,140,248,0.1) 0%, transparent 70%)',
            }}
          />
        </div>

        {/* Hero text — z-index 10, above everything */}
        <motion.div
          className="relative z-10 text-center max-w-4xl"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div variants={itemVariants}>
            <span
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-8"
              style={{
                background: 'rgba(99,102,241,0.15)',
                border: '1px solid rgba(99,102,241,0.3)',
                color: '#818cf8',
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full animate-pulse"
                style={{ background: '#818cf8' }}
              />
              Now in public beta
            </span>
          </motion.div>

          <motion.h1
            variants={itemVariants}
            className="font-display font-bold leading-[1.08] tracking-tight mb-6"
            style={{ fontSize: 'clamp(2.6rem, 6vw, 5rem)', color: '#ffffff' }}
          >
            Project management
            <br />
            <span
              style={{
                background: 'linear-gradient(135deg,#818cf8,#6366f1,#4338ca)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              that moves fast.
            </span>
          </motion.h1>

          <motion.p
            variants={itemVariants}
            className="text-lg text-slate-400 max-w-xl mx-auto mb-10 leading-relaxed"
          >
            FlowSync brings your team's work into focus — boards, analytics, and
            AI-powered insights in one fluid workspace.
          </motion.p>

          <motion.div
            variants={itemVariants}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link
              to="/register"
              className="flex items-center gap-2 px-7 py-3.5 rounded-2xl font-semibold text-white text-sm transition-all duration-200 hover:opacity-90 hover:scale-[1.02] active:scale-95"
              style={{
                background: 'linear-gradient(135deg,#6366f1,#4338ca)',
                boxShadow: '0 0 24px rgba(99,102,241,0.4)',
              }}
            >
              Start for free
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/demo"
              className="flex items-center gap-2 px-7 py-3.5 rounded-2xl font-semibold text-slate-300 text-sm transition-all duration-200 hover:text-white"
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              View demo
            </Link>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="flex items-center justify-center gap-6 mt-10"
          >
            {['No credit card', 'Free forever plan', 'Cancel anytime'].map((t) => (
              <div key={t} className="flex items-center gap-1.5 text-xs text-slate-500">
                <CheckCircle size={12} className="text-indigo-400" />
                {t}
              </div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* ── Features grid ────────────────────────────────────────────────────── */}
      <section className="py-28 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <p
              className="text-xs font-semibold uppercase tracking-widest mb-4"
              style={{ color: '#6366f1' }}
            >
              Everything you need
            </p>
            <h2
              className="font-display font-bold text-3xl md:text-4xl text-white"
            >
              Built for teams that ship
            </h2>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  variants={itemVariants}
                  className="glass rounded-2xl p-6 flex flex-col gap-4 group transition-all duration-300"
                  whileHover={{
                    y: -3,
                    boxShadow: '0 0 0 1px rgba(99,102,241,0.25), 0 12px 32px rgba(99,102,241,0.1)',
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: 'rgba(99,102,241,0.15)' }}
                  >
                    <Icon size={18} style={{ color: '#818cf8' }} />
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-white text-base mb-1.5">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* ── CTA banner ───────────────────────────────────────────────────────── */}
      <section className="py-20 px-6">
        <motion.div
          className="max-w-3xl mx-auto text-center glass rounded-3xl p-12"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          style={{
            border: '1px solid rgba(99,102,241,0.2)',
            boxShadow: '0 0 80px rgba(99,102,241,0.08)',
          }}
        >
          <h2 className="font-display font-bold text-3xl text-white mb-4">
            Ready to ship faster?
          </h2>
          <p className="text-slate-400 mb-8">
            Join thousands of teams already using FlowSync to stay in sync and
            deliver great work.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl font-semibold text-white text-sm transition-all duration-200 hover:opacity-90 hover:scale-[1.02]"
            style={{
              background: 'linear-gradient(135deg,#6366f1,#4338ca)',
              boxShadow: '0 0 24px rgba(99,102,241,0.35)',
            }}
          >
            Get started free
            <ArrowRight size={16} />
          </Link>
        </motion.div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      <footer
        className="py-8 px-6 text-center text-xs text-slate-600"
        style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}
      >
        © {new Date().getFullYear()} FlowSync · Built with React, Vite &amp; ❤️
      </footer>
    </div>
  );
}
