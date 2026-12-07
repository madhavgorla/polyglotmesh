import React from 'react';
import { X } from 'lucide-react';
import { BadgeDefinition } from '../../utils/badges';
import { BadgeEmblem } from './BadgeEmblem';

interface BadgeToastProps {
  badge: BadgeDefinition | null;
  onDismiss: () => void;
  onOpenProfile?: () => void;
}

export const BadgeToast: React.FC<BadgeToastProps> = ({
  badge,
  onDismiss,
  onOpenProfile,
}) => {
  if (!badge) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 flex items-center gap-3 rounded-lg border border-neutral-700 bg-[#121216] px-4 py-3 shadow-2xl max-w-xs"
    >
      <BadgeEmblem
        category={badge.category}
        tier={badge.tier}
        unlocked
        size={36}
      />

      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-medium text-emerald-400">
          Badge unlocked · {badge.categoryLabel}
        </div>
        <div className="text-xs font-semibold text-white truncate">
          {badge.title}
        </div>
        {onOpenProfile && (
          <button
            type="button"
            onClick={() => {
              onDismiss();
              onOpenProfile();
            }}
            className="mt-1 text-[11px] text-neutral-300 hover:text-white underline underline-offset-2 transition-colors"
          >
            View in Profile
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss badge notification"
        className="p-1 rounded text-neutral-500 hover:text-white hover:bg-neutral-800 transition-colors shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
