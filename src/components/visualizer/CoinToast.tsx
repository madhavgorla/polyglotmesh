import React from 'react';
import { Coins, X } from 'lucide-react';
import { CoinTransaction } from '../../utils/coinRewards';

interface CoinToastProps {
  transaction: CoinTransaction | null;
  onDismiss: () => void;
}

export const CoinToast: React.FC<CoinToastProps> = ({ transaction, onDismiss }) => {
  if (!transaction) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-16 right-4 z-50 max-w-xs rounded-lg border border-amber-500/35 bg-[#121216]/95 backdrop-blur-md shadow-xl px-3.5 py-2.5 flex items-center gap-3 text-xs"
    >
      <Coins className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-amber-300 font-mono tabular-nums">
          {transaction.amount < 0 ? `${transaction.amount}` : `+${transaction.amount}`} coins
        </div>
        <div className="text-neutral-300 truncate">{transaction.label}</div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss coin notification"
        className="p-1 rounded text-neutral-500 hover:text-white hover:bg-neutral-800 transition-colors shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
