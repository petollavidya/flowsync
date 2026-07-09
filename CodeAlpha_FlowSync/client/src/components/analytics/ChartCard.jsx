import { motion } from 'framer-motion';

export default function ChartCard({ title, description, children, className = '', minHeight = 280 }) {
  return (
    <motion.div
      className={`glass rounded-2xl p-6 flex flex-col gap-4 transition-all duration-300 group ${className}`}
      style={{ minHeight }}
      whileHover={{
        boxShadow: '0 0 0 1px rgba(99,102,241,0.3), 0 8px 32px rgba(99,102,241,0.12)',
        y: -2,
        transition: { duration: 0.2 },
      }}
    >
      <div className="flex-shrink-0">
        <h3 className="text-base font-display font-semibold text-white">{title}</h3>
        {description && (
          <p className="text-xs text-slate-500 font-body mt-0.5">{description}</p>
        )}
      </div>
      <div className="flex-1 min-h-0">{children}</div>
    </motion.div>
  );
}
