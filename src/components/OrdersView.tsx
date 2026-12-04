import { CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import type { MarketplaceCard, OrderRecord } from '../types';
import { VirtualCardVisual } from './VirtualCardVisual';

interface OrdersViewProps {
  orders: OrderRecord[];
  cards: MarketplaceCard[];
  refreshing: boolean;
  onRefresh: () => void;
  onBrowseCards: () => void;
}

export function OrdersView({
  orders,
  cards,
  refreshing,
  onRefresh,
  onBrowseCards,
}: OrdersViewProps) {
  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            My Orders & Unlocked Cards
          </h2>
          <p className="text-sm text-purple-200/70 mt-1">
            Track UTR payment verification status. Approved cards automatically unblur and reveal full credentials.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/30 bg-purple-950/40 hover:bg-purple-900/50 text-purple-100 text-xs font-medium py-2.5 px-4 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh Status'}</span>
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-4">
          <p className="font-display text-lg font-medium text-white">No card orders yet</p>
          <p className="text-sm text-purple-200/65 max-w-md mx-auto">
            Select any Visa or Mastercard virtual prepaid card from the marketplace and submit your UTR payment reference to unlock it here.
          </p>
          <button
            type="button"
            onClick={onBrowseCards}
            className="inline-flex items-center justify-center rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium py-2.5 px-5 transition-colors whitespace-nowrap"
          >
            Browse Card Marketplace
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {orders.map((order) => {
            const matchedCard = cards.find((c) => c.id === order.cardId) ?? {
              id: order.cardId,
              title: order.cardTitle,
              network: order.cardNetwork,
              tier: 'Virtual Prepaid',
              priceInr: order.amountInr,
              balanceText: `₹${order.amountInr.toLocaleString('en-IN')} Balance`,
              description: '',
              maskedNumber: '4000 •••• •••• ••••',
              last4: '••••',
              holderName: order.userFullName.toUpperCase(),
              theme: 'obsidian' as const,
              soldOut: false,
              createdAt: order.createdAt,
            };

            return (
              <div key={order.id} className="glass-panel rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
                <div className="flex items-start justify-between gap-4 border-b border-purple-500/15 pb-4">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold text-white truncate">
                      {order.cardTitle}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-purple-200/65 mt-1">
                      <span className="font-mono tabular-nums">UTR: {order.utrNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        ₹{order.amountInr.toLocaleString('en-IN')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(order.createdAt).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {order.status === 'approved' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" />
                        Approved
                      </span>
                    )}
                    {order.status === 'pending' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                        <Clock className="w-4 h-4" />
                        Pending
                      </span>
                    )}
                    {order.status === 'rejected' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300">
                        <XCircle className="w-4 h-4" />
                        Rejected
                      </span>
                    )}
                  </div>
                </div>

                <VirtualCardVisual
                  card={matchedCard}
                  unlockedDetails={order.status === 'approved' ? order.cardDetails : null}
                  compact
                />

                {order.status === 'pending' && (
                  <p className="text-xs text-amber-200/80 leading-relaxed">
                    Awaiting admin verification for UTR <span className="font-mono">{order.utrNumber}</span>. Sensitive card digits remain blurred until approved.
                  </p>
                )}

                {order.status === 'rejected' && (
                  <p className="text-xs text-rose-200/80 leading-relaxed">
                    This UTR verification could not be confirmed. Please double-check your transaction reference or submit a new payment from the marketplace.
                  </p>
                )}

                {order.status === 'approved' && order.cardDetails && (
                  <p className="text-xs text-emerald-200/85 leading-relaxed">
                    Payment verified. Full card number, validity date, and CVV are now unlocked above—use the copy buttons for instant checkout.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
