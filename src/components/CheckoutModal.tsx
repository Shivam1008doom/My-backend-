import { CheckCircle2, Clock, ShieldCheck, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import type { MarketplaceCard, OrderRecord, QrSettings } from '../types';
import { QrCodePreview } from './QrCodePreview';

interface CheckoutModalProps {
  card: MarketplaceCard;
  qrSettings: QrSettings;
  userToken: string;
  onClose: () => void;
  onOrderCreated: (order: OrderRecord) => void;
  onViewOrders: () => void;
}

export function CheckoutModal({
  card,
  qrSettings,
  userToken,
  onClose,
  onOrderCreated,
  onViewOrders,
}: CheckoutModalProps) {
  const [utrNumber, setUtrNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<OrderRecord | null>(null);

  const cleanUtr = utrNumber.trim().toUpperCase();
  const currentStep = submittedOrder ? 3 : cleanUtr.length >= 8 ? 2 : 1;
  const progressPercent = submittedOrder ? 75 : cleanUtr.length >= 8 ? 50 : 25;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          cardId: card.id,
          utrNumber: cleanUtr,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not submit UTR verification.');
        setSubmitting(false);
        return;
      }

      setSubmittedOrder(data.order);
      onOrderCreated(data.order);
    } catch {
      setError('Network error while submitting UTR. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-lg glass-panel rounded-2xl p-6 sm:p-8 shadow-[0_32px_90px_rgba(0,0,0,0.85)] relative my-auto"
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-purple-500/15">
          <div>
            <p className="text-xs font-medium text-purple-300/80 tracking-wide">
              {card.network} · {card.tier}
            </p>
            <h2 id="checkout-modal-title" className="font-display text-xl font-semibold text-white mt-0.5">
              {card.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-purple-200/70 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close checkout modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-sm mb-4">
            <span className="text-purple-200/70">Payable Amount</span>
            <span className="font-display text-xl font-semibold text-white tabular-nums">
              ₹{card.priceInr.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="space-y-2">
            <div className="h-2 w-full rounded-full bg-black/60 border border-purple-500/20 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-600 via-fuchsia-500 to-purple-400 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="grid grid-cols-4 gap-1 text-[11px] text-center">
              <span className={currentStep >= 1 ? 'text-purple-200 font-medium' : 'text-purple-300/40'}>
                1. Scan QR
              </span>
              <span className={currentStep >= 2 ? 'text-purple-200 font-medium' : 'text-purple-300/40'}>
                2. Enter UTR
              </span>
              <span className={currentStep >= 3 ? 'text-amber-300 font-medium' : 'text-purple-300/40'}>
                3. Pending
              </span>
              <span className="text-purple-300/40">4. Unlocked</span>
            </div>
          </div>
        </div>

        {!submittedOrder ? (
          <div className="mt-6 space-y-6">
            <div className="rounded-xl bg-black/45 border border-purple-500/20 p-5 flex flex-col items-center">
              <QrCodePreview qrCodeDataUrl={qrSettings.qrCodeDataUrl} qrLabel={qrSettings.qrLabel} size={184} />
              <p className="text-xs text-purple-200/65 text-center mt-3 max-w-xs leading-relaxed">
                Scan with any UPI app to pay ₹{card.priceInr.toLocaleString('en-IN')}, then enter your 12-digit UTR number below.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/35 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="utr-input" className="block text-xs font-medium text-purple-200/85 mb-1.5">
                  UTR (Unique Transaction Reference)
                </label>
                <input
                  id="utr-input"
                  type="text"
                  required
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  placeholder="e.g. 418920384712"
                  className="w-full rounded-xl bg-black/60 border border-purple-500/30 px-4 py-3 font-mono text-sm tracking-wider text-white placeholder:text-purple-300/35 focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-500/40 uppercase tabular-nums"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || cleanUtr.length < 8}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-medium text-sm py-3 px-6 transition-all shadow-[0_0_24px_rgba(147,51,234,0.38)] whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{submitting ? 'Submitting UTR...' : 'Submit UTR for Verification'}</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="mt-6 rounded-xl bg-black/50 border border-purple-500/25 p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="font-display text-lg font-semibold text-white">UTR Submitted Successfully</h3>
              <p className="text-sm text-purple-200/75 mt-1">
                Your payment reference is queued for admin approval. Full card details will unlock automatically once verified.
              </p>
            </div>

            <div className="rounded-lg bg-black/50 border border-white/10 p-4 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-purple-200/60">UTR Reference</span>
                <span className="font-mono font-medium text-white tabular-nums">{submittedOrder.utrNumber}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-purple-200/60">Amount</span>
                <span className="font-mono font-medium text-white tabular-nums">
                  ₹{submittedOrder.amountInr.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-purple-200/60">Order Status</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-amber-300">
                  <Clock className="w-3.5 h-3.5" />
                  Pending Verification
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={onViewOrders}
                className="flex-1 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium text-sm py-2.5 px-4 transition-colors whitespace-nowrap"
              >
                Track in My Orders
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl bg-white/10 hover:bg-white/15 text-purple-100 font-medium text-sm py-2.5 px-4 transition-colors whitespace-nowrap"
              >
                Back to Marketplace
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
