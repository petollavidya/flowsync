import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart, Area, LineChart, Line,
  BarChart, Bar,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts';
import { format, parseISO } from 'date-fns';
import {
  CheckCircle2, AlertCircle, ListTodo, TrendingUp, Users,
} from 'lucide-react';
import { analyticsApi } from '../../services/endpoints';
import StatCard from './StatCard';
import ChartCard from './ChartCard';

// ─── Color maps ───────────────────────────────────────────────────────────────
const PRIORITY_COLORS = {
  LOW: '#64748b',
  MEDIUM: '#3b82f6',
  HIGH: '#f59e0b',
  URGENT: '#ef4444',
};
const STATUS_COLORS = {
  TODO: '#94a3b8',
  IN_PROGRESS: '#3b82f6',
  IN_REVIEW: '#f59e0b',
  DONE: '#22c55e',
};

// ─── Custom dark tooltip ──────────────────────────────────────────────────────
const DarkTooltip = ({ active, payload, label, formatter }) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="glass rounded-xl px-4 py-3 shadow-xl"
      style={{ border: '1px solid rgba(99,102,241,0.25)', minWidth: 140 }}
    >
      <p className="text-xs text-slate-400 font-body mb-2">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 text-sm font-body">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ background: entry.color || entry.fill }}
          />
          <span className="text-slate-300">{entry.name}:</span>
          <span className="text-white font-semibold ml-auto pl-2">
            {formatter ? formatter(entry.value, entry.name, entry) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

// ─── Skeleton ─────────────────────────────────────────────────────────────────
const Skeleton = ({ className = '' }) => (
  <div className={`animate-pulse rounded-xl bg-white/5 ${className}`} />
);

const SkeletonCard = () => (
  <div className="glass rounded-2xl p-6 flex flex-col gap-4" style={{ minHeight: 280 }}>
    <Skeleton className="h-5 w-32" />
    <Skeleton className="h-3 w-48" />
    <Skeleton className="flex-1 rounded-xl" />
  </div>
);

// ─── Team Workload subcomponent ───────────────────────────────────────────────
const TeamWorkload = ({ data }) => (
  <div className="flex flex-col gap-3">
    {data.map((member) => {
      const pct = member.total > 0 ? (member.completed / member.total) * 100 : 0;
      return (
        <div key={member.userId} className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-display font-bold flex-shrink-0"
            style={{ background: 'rgba(99,102,241,0.2)', color: '#818cf8' }}
          >
            {member.name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-body text-slate-200 truncate">{member.name}</span>
              <span className="text-xs font-body text-slate-400 ml-2 flex-shrink-0">
                {member.completed}/{member.total}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, #6366f1, #818cf8)' }}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
              />
            </div>
          </div>
        </div>
      );
    })}
    {data.length === 0 && (
      <p className="text-sm text-slate-500 text-center py-8">No team data available</p>
    )}
  </div>
);

// ─── Container animation variants ─────────────────────────────────────────────
const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function AnalyticsDashboard({ projectId }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [overview, setOverview] = useState(null);
  const [burndown, setBurndown] = useState([]);
  const [velocity, setVelocity] = useState([]);
  const [cycleTime, setCycleTime] = useState([]);

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    setError(null);

    Promise.all([
      analyticsApi.overview(projectId),
      analyticsApi.burndown(projectId, 14),
      analyticsApi.velocity(projectId, 6),
      analyticsApi.cycleTime(projectId),
    ])
      .then(([ov, bd, vel, ct]) => {
        setOverview(ov);
        setBurndown(bd);
        setVelocity(vel);
        setCycleTime(ct);
      })
      .catch((err) => setError(err?.message || 'Failed to load analytics'))
      .finally(() => setLoading(false));
  }, [projectId]);

  // ── Axis / grid shared props ──
  const axisStyle = { fill: '#94a3b8', fontSize: 11, fontFamily: 'Inter' };
  const gridStyle = { stroke: '#2a2a38', strokeDasharray: '3 3' };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="glass rounded-2xl p-6 h-36 animate-pulse bg-white/5" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass rounded-2xl p-12 text-center">
        <AlertCircle size={40} className="text-red-400 mx-auto mb-4" />
        <p className="text-red-400 font-body">{error}</p>
      </div>
    );
  }

  const statusData = (overview?.statusDistribution || []).map((d) => ({
    ...d,
    color: STATUS_COLORS[d.status] || '#64748b',
  }));

  const priorityData = (overview?.priorityDistribution || []).map((d) => ({
    ...d,
    color: PRIORITY_COLORS[d.priority] || '#64748b',
  }));

  const velocityData = velocity.map((d) => ({
    ...d,
    weekLabel: d.weekStart ? format(parseISO(d.weekStart), 'MMM d') : '',
  }));

  const cycleData = cycleTime.map((d) => ({
    ...d,
    color: PRIORITY_COLORS[d.priority] || '#64748b',
  }));

  const burndownData = burndown.map((d) => ({
    ...d,
    dateLabel: d.date ? format(parseISO(d.date), 'MMM d') : '',
  }));

  return (
    <motion.div
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* ── Stat cards ── */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        variants={containerVariants}
      >
        {[
          {
            icon: ListTodo,
            label: 'Total Tasks',
            value: overview?.total || 0,
          },
          {
            icon: CheckCircle2,
            label: 'Completed',
            value: overview?.completed || 0,
            accentColor: '#22c55e',
          },
          {
            icon: AlertCircle,
            label: 'Overdue',
            value: overview?.overdue || 0,
            accentColor: overview?.overdue > 0 ? '#ef4444' : undefined,
          },
          {
            icon: TrendingUp,
            label: 'Completion Rate',
            value: overview?.completionRate || 0,
            suffix: '%',
            accentColor: '#6366f1',
          },
        ].map((card, i) => (
          <motion.div key={i} variants={itemVariants}>
            <StatCard {...card} />
          </motion.div>
        ))}
      </motion.div>

      {/* ── Chart grid ── */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
        variants={containerVariants}
      >
        {/* Burndown */}
        <motion.div variants={itemVariants} className="md:col-span-2 xl:col-span-2">
          <ChartCard
            title="Burndown Chart"
            description="Remaining tasks over the last 14 days"
            minHeight={300}
          >
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={burndownData} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
                <defs>
                  <linearGradient id="burnGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#334155" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#334155" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...gridStyle} />
                <XAxis dataKey="dateLabel" tick={axisStyle} axisLine={false} tickLine={false} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
                <Tooltip content={<DarkTooltip />} />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total"
                  stroke="#334155"
                  strokeWidth={1.5}
                  fill="url(#totalGrad)"
                  strokeDasharray="4 4"
                />
                <Area
                  type="monotone"
                  dataKey="remaining"
                  name="Remaining"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fill="url(#burnGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </motion.div>

        {/* Status Distribution */}
        <motion.div variants={itemVariants}>
          <ChartCard
            title="Status Distribution"
            description="Task breakdown by current status"
            minHeight={300}
          >
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="46%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {statusData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => (
                    <DarkTooltip
                      active={active}
                      payload={payload}
                      label={payload?.[0]?.name}
                    />
                  )}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(val) => (
                    <span className="text-xs text-slate-400 font-body">{val}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        </motion.div>

        {/* Priority Distribution */}
        <motion.div variants={itemVariants}>
          <ChartCard
            title="Priority Distribution"
            description="Tasks by priority level"
            minHeight={300}
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={priorityData} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
                <CartesianGrid {...gridStyle} vertical={false} />
                <XAxis dataKey="priority" tick={axisStyle} axisLine={false} tickLine={false} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
                <Tooltip content={<DarkTooltip label="Priority" />} />
                <Bar dataKey="count" name="Tasks" radius={[4, 4, 0, 0]} maxBarSize={48}>
                  {priorityData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </motion.div>

        {/* Velocity Chart */}
        <motion.div variants={itemVariants}>
          <ChartCard
            title="Velocity"
            description="Tasks completed per week"
            minHeight={300}
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={velocityData} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
                <defs>
                  <linearGradient id="velGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#4338ca" />
                  </linearGradient>
                </defs>
                <CartesianGrid {...gridStyle} vertical={false} />
                <XAxis dataKey="weekLabel" tick={axisStyle} axisLine={false} tickLine={false} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
                <Tooltip
                  content={<DarkTooltip formatter={(v, n) => (n === 'hoursCompleted' ? `${v}h` : v)} />}
                />
                <Bar
                  dataKey="tasksCompleted"
                  name="Tasks"
                  fill="url(#velGrad)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
                <Bar
                  dataKey="hoursCompleted"
                  name="Hours"
                  fill="rgba(99,102,241,0.25)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </motion.div>

        {/* Cycle Time */}
        <motion.div variants={itemVariants}>
          <ChartCard
            title="Cycle Time"
            description="Average days to complete tasks by priority"
            minHeight={300}
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={cycleData} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
                <CartesianGrid {...gridStyle} vertical={false} />
                <XAxis dataKey="priority" tick={axisStyle} axisLine={false} tickLine={false} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
                <Tooltip
                  content={
                    <DarkTooltip
                      formatter={(v, n, entry) =>
                        n === 'avgDays'
                          ? `${v.toFixed(1)}d (${entry.payload.count} tasks)`
                          : v
                      }
                    />
                  }
                />
                <Bar dataKey="avgDays" name="Avg Days" radius={[4, 4, 0, 0]} maxBarSize={48}>
                  {cycleData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </motion.div>

        {/* Team Workload */}
        <motion.div variants={itemVariants}>
          <ChartCard
            title="Team Workload"
            description="Task completion per assignee"
            minHeight={300}
          >
            <TeamWorkload data={overview?.assigneeBreakdown || []} />
          </ChartCard>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
