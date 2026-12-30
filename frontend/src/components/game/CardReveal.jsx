import { motion } from 'framer-motion';
import { getRoleIcon, getRoleMeta } from '../../utils/roleHelpers';
import { CheckCircle2 } from 'lucide-react';

export default function CardReveal({ role }) {
  const meta = getRoleMeta(role);
  if (!meta) return null;
  const Icon = getRoleIcon(role);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, rotateY: 90 }}
      animate={{ opacity: 1, scale: 1, rotateY: 0 }}
      transition={{ duration: 0.55, type: 'spring', bounce: 0.35 }}
      className={`rounded-2xl bg-gradient-to-br border-2 p-6 text-center max-w-sm mx-auto ${meta.cardBg} ${meta.cardBorder} ${meta.glow}`}
    >
      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 mb-3">
        <CheckCircle2 className="w-4 h-4" />
        Your Secret Role
      </div>
      <div
        style={{ color: meta.color }}
        className="w-20 h-20 rounded-2xl bg-black/35 border border-white/15 flex items-center justify-center mx-auto mb-4"
      >
        <Icon className="w-10 h-10" />
      </div>
      <h3
        style={{ color: meta.color }}
        className="font-display text-3xl font-extrabold tracking-wide"
      >
        {meta.label}
      </h3>
      <p className="text-sm text-text/80 mt-1">{meta.subtitle}</p>
      <p className="text-xs text-muted mt-3">{meta.description}</p>
      <div className="mt-4 pt-3 border-t border-white/[0.08] font-mono text-xs text-gold">
        Base Value: {meta.points} points
      </div>
    </motion.div>
  );
}
