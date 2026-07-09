import { useEffect, useRef, useState } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { motion } from 'framer-motion';

export default function StatCard({
  icon: Icon,
  label,
  value,
  suffix = '',
  trend,
  trendLabel,
  accentColor,
  className = '',
}) {
  const [displayValue, setDisplayValue] = useState(0);
  const animationRef = useRef(null);
  const startTimeRef = useRef(null);
  const duration = 1200;

  useEffect(() => {
    const target = typeof value === 'number' ? value : parseFloat(value) || 0;
    if (animationRef.current) cancelAnimationFrame(animationRef.current);

    const animate = (timestamp) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const elapsed = timestamp - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * target * 10) / 10);
      if (progress < 1) animationRef.current = requestAnimationFrame(animate);
    };

    startTimeRef.current = null;
    animationRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationRef.current);
  }, [value]);

  const isNegativeTrend = trend < 0;
  const TrendIcon = isNegativeTrend ? TrendingDown : TrendingUp;
  const trendColor = accentColor
    ? accentColor
    : isNegativeTrend
    ? '#ef4444'
    : '#22c55e';

  const glowStyle = accentColor
    ? { boxShadow: `0 0 0 1px ${accentColor}33, 0 4px 24px ${accentColor}18` }
    : {};

  return (
    <motion.div
      className={`glass rounded-2xl p-6 flex flex-col gap-4 ${className}`}
      style={glowStyle}
      whileHover={{ y: -2, transition: { duration: 0.2 } }}
    >
      <div className="flex items-start justify-between">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{
            background: accentColor
              ? `${accentColor}22`
              : 'rgba(99,102,241,0.15)',
          }}
        >
          <Icon
            size={20}
            style={{ color: accentColor || '#6366f1' }}
          />
        </div>
        {trend !== undefined && (
          <div
            className="flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full"
            style={{
              color: trendColor,
              background: `${trendColor}18`,
            }}
          >
            <TrendIcon size={12} />
            <span>{Math.abs(trend)}%</span>
          </div>
        )}
      </div>

      <div>
        <div className="flex items-end gap-1">
          <span
            className="text-3xl font-display font-bold text-white tabular-nums"
            style={{ color: accentColor || undefined }}
          >
            {suffix === '%'
              ? displayValue.toFixed(1)
              : Math.round(displayValue).toLocaleString()}
          </span>
          {suffix && (
            <span className="text-lg font-display font-semibold text-slate-400 mb-0.5">
              {suffix}
            </span>
          )}
        </div>
        <p className="text-sm text-slate-400 font-body mt-1">{label}</p>
        {trendLabel && (
          <p className="text-xs text-slate-500 font-body mt-0.5">{trendLabel}</p>
        )}
      </div>
    </motion.div>
  );
}
