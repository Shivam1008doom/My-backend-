import { Check, Copy, Globe, Lock, ShieldCheck, Wifi, Zap } from 'lucide-react';
import { useState } from 'react';
import type { CardTheme, MarketplaceCard, UnlockedCardDetails } from '../types';

interface VirtualCardVisualProps {
  card: MarketplaceCard;
  unlockedDetails?: UnlockedCardDetails | null;
  compact?: boolean;
}

const THEME_STYLES: Record<CardTheme, string> = {
  obsidian:
    'bg-[radial-gradient(circle_at_18%_15%,rgba(168,85,247,0.36),transparent_52%),linear-gradient(135deg,#120d1d_0%,#08060e_52%,#1b102d_100%)]',
  amethyst:
    'bg-[radial-gradient(circle_at_85%_18%,rgba(192,132,252,0.40),transparent_50%),linear-gradient(135deg,#1a0d2e_0%,#0c0716_58%,#2b1246_100%)]',
  midnight:
    'bg-[radial-gradient(circle_at_25%_85%,rgba(124,58,237,0.36),transparent_55%),linear-gradient(135deg,#0c0a18_0%,#050409_55%,#181030_100%)]',
  onyx:
    'bg-[radial-gradient(circle_at_80%_80%,rgba(147,51,234,0.34),transparent_50%),linear-gradient(135deg,#14111c_0%,#07060b_55%,#1d132b_100%)]',
};

export function VirtualCardVisual({ card, unlockedDetails, compact = false }: VirtualCardVisualProps) {
  const [copiedField, setCopiedField] = useState<'number' | 'cvv' | null>(null);
  const isUnlocked = Boolean(unlockedDetails);

  const handleCopy = async (text: string, field: 'number' | 'cvv') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // Clipboard API fallback not needed in HTTPS iframe
    }
  };

  return (
    <div className="space-y-2.5">
      <div
        className={`relative w-full aspect-[1.586/1] rounded-2xl overflow-hidden border border-purple-400/25 p-5 sm:p-6 flex flex-col justify-between select-none shadow-[0_14px_34px_rgba(0,0,0,0.65)] ${
          THEME_STYLES[card.theme] ?? THEME_STYLES.obsidian
        } ${card.soldOut ? 'opacity-75 grayscale-[35%]' : 'card-neon-hover'}`}
      >
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_28%,rgba(255,255,255,0.06)_48%,transparent_66%)]"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-purple-200/70 truncate">
              {card.tier}
            </p>
            <p className="text-xs font-medium text-white/90 mt-0.5 truncate">{card.title}</p>
          </div>

          <div className="shrink-0 flex items-center">
            {card.network === 'VISA' ? (
              <span className="font-display italic font-bold text-xl sm:text-2xl tracking-tight text-white drop-shadow-[0_1px_6px_rgba(168,85,247,0.45)]">
                VISA
              </span>
            ) : (
              <div className="flex items-center" aria-label="Mastercard">
                <span className="w-6 h-6 rounded-full bg-[#EB001B]/90 inline-block" />
                <span className="w-6 h-6 rounded-full bg-[#F79E1B]/90 -ml-2.5 inline-block mix-blend-screen" />
              </div>
            )}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between my-1">
          <div className="flex items-center gap-2.5">
            <svg width="36" height="26" viewBox="0 0 36 26" className="shrink-0" aria-hidden="true">
              <defs>
                <linearGradient id={`chip-${card.id}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#E9D5FF" />
                  <stop offset="50%" stopColor="#C4B5FD" />
                  <stop offset="100%" stopColor="#7E22CE" />
                </linearGradient>
              </defs>
              <rect x="0.5" y="0.5" width="35" height="25" rx="4.5" fill={`url(#chip-${card.id})`} stroke="rgba(255,255,255,0.35)" />
              <path d="M12 1V25M24 1V25M1 9H12M24 9H35M1 17H12M24 17H35" stroke="rgba(12,7,22,0.45)" strokeWidth="1.2" />
            </svg>
            <Wifi className="w-4 h-4 text-purple-200/60 rotate-90" aria-hidden="true" />
          </div>

          {isUnlocked ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              Unlocked
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-purple-200/75">
              <Lock className="w-3.5 h-3.5" />
              Protected
            </span>
          )}
        </div>

        <div className="relative z-10">
          {isUnlocked && unlockedDetails ? (
            <div className="flex items-center justify-between gap-2">
              <p className={`font-mono ${compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'} tracking-[0.14em] text-white font-medium tabular-nums select-text`}>
                {unlockedDetails.cardNumber}
              </p>
              <button
                type="button"
                onClick={() => handleCopy(unlockedDetails.cardNumber.replace(/\s+/g, ''), 'number')}
                className="p-1.5 rounded-md bg-white/10 hover:bg-purple-500/30 text-purple-100 transition-colors shrink-0"
                title="Copy card number"
                aria-label="Copy card number"
              >
                {copiedField === 'number' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          ) : (
            <div className="relative">
              <p
                className={`font-mono ${compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'} tracking-[0.14em] text-purple-100/90 font-medium tabular-nums blur-[5px]`}
                aria-label="Card number hidden until purchased"
              >
                4829 6104 3920 {card.last4}
              </p>
              <div className="absolute inset-0 flex items-center">
                <span className="font-mono text-xs sm:text-sm tracking-[0.14em] text-purple-100/85 bg-[#090611]/55 px-2 py-0.5 rounded border border-purple-400/20">
                  {card.maskedNumber}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="relative z-10 flex items-end justify-between gap-4 pt-1">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.14em] text-purple-200/55">Cardholder</p>
            <p className="text-xs font-medium text-white/90 tracking-wide truncate mt-0.5">
              {unlockedDetails?.holderName || card.holderName}
            </p>
          </div>

          <div className="flex items-end gap-4 shrink-0">
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-purple-200/55">Valid Thru</p>
              <p
                className={`font-mono text-xs font-medium tabular-nums mt-0.5 ${
                  isUnlocked ? 'text-white select-text' : 'text-purple-200/75 blur-[4px]'
                }`}
              >
                {unlockedDetails ? unlockedDetails.expiry : '12/29'}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-purple-200/55">CVV</p>
              <div className="flex items-center gap-1 mt-0.5">
                <p
                  className={`font-mono text-xs font-medium tabular-nums ${
                    isUnlocked ? 'text-white select-text' : 'text-purple-200/75 blur-[4px]'
                  }`}
                >
                  {unlockedDetails ? unlockedDetails.cvv : '842'}
                </p>
                {isUnlocked && unlockedDetails && (
                  <button
                    type="button"
                    onClick={() => handleCopy(unlockedDetails.cvv, 'cvv')}
                    className="p-0.5 rounded hover:bg-purple-500/30 text-purple-200 transition-colors"
                    title="Copy CVV"
                    aria-label="Copy CVV"
                  >
                    {copiedField === 'cvv' ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {card.soldOut && (
          <div className="absolute inset-0 z-20 bg-[#050308]/70 backdrop-blur-[2px] flex items-center justify-center">
            <div className="px-5 py-2 rounded-lg border border-rose-400/50 bg-rose-950/80 shadow-[0_0_24px_rgba(244,63,94,0.28)]">
              <span className="font-display text-sm font-semibold tracking-[0.16em] uppercase text-rose-200">
                Sold Out
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-purple-200/75 px-1">
        <span className="inline-flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-purple-400" />
          Zero Forex Markup
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-purple-400" />
          Instant Card Issuance
        </span>
      </div>
    </div>
  );
}
