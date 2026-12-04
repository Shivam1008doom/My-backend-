import { Clock, Lock, LogOut, ShieldCheck, UserPlus } from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { AdminPortal } from './components/AdminPortal';
import { AuthScreen } from './components/AuthScreen';
import { CheckoutModal } from './components/CheckoutModal';
import { EntranceFlash } from './components/EntranceFlash';
import { OrdersView } from './components/OrdersView';
import { VirtualCardVisual } from './components/VirtualCardVisual';
import type { MarketplaceCard, OrderRecord, QrSettings, UserProfile } from './types';

type AppView = 'home' | 'payments' | 'admin';

export default function App() {
  const [userToken, setUserToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);

  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<AppView>('home');
  const [flashKey, setFlashKey] = useState<string>('boot');

  const [cards, setCards] = useState<MarketplaceCard[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [qrSettings, setQrSettings] = useState<QrSettings>({
    qrCodeDataUrl: null,
    qrLabel: 'Vespera Vault Merchant UPI',
  });
  const [networkFilter, setNetworkFilter] = useState<'ALL' | 'VISA' | 'MASTERCARD'>('ALL');
  const [loadingStore, setLoadingStore] = useState(true);
  const [refreshingOrders, setRefreshingOrders] = useState(false);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('register');
  const [pendingBuyCard, setPendingBuyCard] = useState<MarketplaceCard | null>(null);
  const [checkoutCard, setCheckoutCard] = useState<MarketplaceCard | null>(null);

  const fetchMarketplace = useCallback(async () => {
    try {
      const [cardsRes, qrRes] = await Promise.all([
        fetch('/api/cards'),
        fetch('/api/settings/qr'),
      ]);
      if (cardsRes.ok) {
        const cData = await cardsRes.json();
        setCards(cData.cards || []);
      }
      if (qrRes.ok) {
        const qData = await qrRes.json();
        setQrSettings({
          qrCodeDataUrl: qData.qrCodeDataUrl ?? null,
          qrLabel: qData.qrLabel || 'Vespera Vault Merchant UPI',
        });
      }
    } finally {
      setLoadingStore(false);
    }
  }, []);

  const fetchMyOrders = useCallback(async (token: string) => {
    setRefreshingOrders(true);
    try {
      const res = await fetch('/api/orders/mine', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } finally {
      setRefreshingOrders(false);
    }
  }, []);

  useEffect(() => {
    fetchMarketplace();
  }, [fetchMarketplace]);

  useEffect(() => {
    if (userToken) {
      fetchMyOrders(userToken);
    } else {
      setOrders([]);
    }
  }, [userToken, fetchMyOrders]);

  useEffect(() => {
    if (!userToken) return;
    const hasPending = orders.some((o) => o.status === 'pending');
    if (!hasPending) return;
    const interval = window.setInterval(() => {
      fetchMyOrders(userToken);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [userToken, orders, fetchMyOrders]);

  const handleUserAuthenticated = (token: string, profile: UserProfile) => {
    setUserToken(token);
    setUser(profile);
    setShowAuthModal(false);
    if (pendingBuyCard) {
      setCheckoutCard(pendingBuyCard);
      setPendingBuyCard(null);
    } else {
      setFlashKey(`user-${profile.id}`);
    }
  };

  const handleUserLogout = () => {
    setUserToken(null);
    setUser(null);
    setCheckoutCard(null);
    setPendingBuyCard(null);
    setActiveView('home');
    setFlashKey(`logout-${Date.now()}`);
  };

  const handleBuyClick = (card: MarketplaceCard) => {
    if (!userToken) {
      setPendingBuyCard(card);
      setAuthModalMode('register');
      setShowAuthModal(true);
      return;
    }
    setCheckoutCard(card);
  };

  const handleAdminAuthenticated = (token: string, username: string) => {
    setAdminToken(token);
    setAdminUsername(username);
  };

  const handleAdminLogout = () => {
    setAdminToken(null);
    setAdminUsername(null);
    setActiveView('home');
  };

  const avatarLetter = user
    ? (user.fullName.trim().charAt(0) || user.username.charAt(0) || 'V').toUpperCase()
    : '';
  const filteredCards = cards.filter((c) => networkFilter === 'ALL' || c.network === networkFilter);
  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;

  return (
    <div className="min-h-screen bg-[#06050A] text-[#F5F3FF] flex flex-col relative overflow-x-hidden">
      <EntranceFlash triggerKey={flashKey} />

      <div
        className="pointer-events-none fixed -top-44 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full bg-purple-700/15 blur-[150px]"
        aria-hidden="true"
      />

      <header className="sticky top-0 z-30 border-b border-purple-500/20 bg-[#06050A]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveView('home')}
            className="font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 text-left"
          >
            Vespera Vault
          </button>

          <nav className="flex items-center gap-6 sm:gap-8 text-sm font-medium" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => setActiveView('home')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeView === 'home'
                  ? 'border-purple-400 text-white'
                  : 'border-transparent text-purple-200/70 hover:text-white'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setActiveView('payments')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeView === 'payments'
                  ? 'border-purple-400 text-white'
                  : 'border-transparent text-purple-200/70 hover:text-white'
              }`}
            >
              Payments{pendingOrdersCount > 0 ? ` (${pendingOrdersCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('admin')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeView === 'admin'
                  ? 'border-purple-400 text-white'
                  : 'border-transparent text-purple-200/70 hover:text-white'
              }`}
            >
              Admin
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <>
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 via-fuchsia-600 to-indigo-700 border border-purple-300/40 shadow-[0_0_18px_rgba(168,85,247,0.35)] flex items-center justify-center font-display text-sm font-semibold text-white shrink-0"
                    title={`${user.fullName} (@${user.username})`}
                    aria-label={`User avatar ${avatarLetter}`}
                  >
                    {avatarLetter}
                  </div>
                  <div className="hidden md:block leading-tight max-w-[140px]">
                    <p className="text-xs font-medium text-white truncate">{user.fullName}</p>
                    <p className="text-[11px] text-purple-200/60 truncate">@{user.username}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleUserLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/25 bg-black/50 hover:bg-white/10 text-purple-100 text-xs font-medium py-2 px-3.5 transition-colors whitespace-nowrap shrink-0"
                  aria-label="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPendingBuyCard(null);
                  setAuthModalMode('login');
                  setShowAuthModal(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium py-2 px-4 transition-colors shadow-[0_0_20px_rgba(147,51,234,0.35)] whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-8">
        {activeView === 'home' && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-7"
          >
            <div className="glass-panel rounded-2xl p-6 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.65)] relative overflow-hidden">
              <img
                src="/src/assets/images/vespera_luxury_backdrop_1796369280942.jpg"
                alt="Obsidian titanium and amethyst silk waves"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
              />
              <div
                className="absolute inset-0 bg-gradient-to-r from-[#06050A]/95 via-[#090611]/85 to-[#06050A]/75 pointer-events-none"
                aria-hidden="true"
              />

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-purple-100">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-purple-400/30 bg-black/55 px-3 py-1.5 shadow-[0_0_16px_rgba(168,85,247,0.18)]">
                      <Lock className="w-3.5 h-3.5 text-purple-300" />
                      256-bit Encryption
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-black/55 px-3 py-1.5 shadow-[0_0_16px_rgba(16,185,129,0.15)]">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                      Verified Secure
                    </span>
                  </div>

                  <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white text-balance leading-[1.15]">
                    Curated Virtual Prepaid Card Marketplace
                  </h1>
                  <p className="text-sm sm:text-base text-purple-100/75 leading-relaxed">
                    Select any Visa or Mastercard edition below. Card credentials remain blurred until your UPI QR payment and UTR verification are approved.
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-xl bg-black/65 border border-purple-500/25 self-start lg:self-end shrink-0">
                  {(['ALL', 'VISA', 'MASTERCARD'] as const).map((net) => (
                    <button
                      key={net}
                      type="button"
                      onClick={() => setNetworkFilter(net)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        networkFilter === net
                          ? 'bg-purple-600 text-white shadow-[0_0_16px_rgba(147,51,234,0.35)]'
                          : 'text-purple-200/70 hover:text-white'
                      }`}
                    >
                      {net === 'ALL' ? 'All Cards' : net === 'VISA' ? 'Visa' : 'Mastercard'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {loadingStore ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-[370px] rounded-2xl glass-panel animate-pulse" />
                ))}
              </div>
            ) : filteredCards.length === 0 ? (
              <div className="glass-panel rounded-2xl p-10 text-center text-sm text-purple-200/70">
                No cards match the selected network filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCards.map((card) => {
                  const approvedOrder = orders.find(
                    (o) => o.cardId === card.id && o.status === 'approved' && o.cardDetails
                  );
                  const pendingOrder = orders.find(
                    (o) => o.cardId === card.id && o.status === 'pending'
                  );

                  return (
                    <article
                      key={card.id}
                      className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_18px_46px_rgba(0,0,0,0.55)]"
                    >
                      <VirtualCardVisual
                        card={card}
                        unlockedDetails={approvedOrder?.cardDetails ?? null}
                      />

                      <div className="space-y-3 flex-1 flex flex-col justify-between pt-1">
                        <div>
                          <div className="flex items-baseline justify-between gap-3">
                            <h2 className="font-display text-lg font-semibold text-white truncate">
                              {card.title}
                            </h2>
                            <span className="font-mono text-base font-semibold text-purple-200 tabular-nums shrink-0">
                              ₹{card.priceInr.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <p className="text-xs text-purple-200/75 leading-relaxed mt-1.5">
                            {card.description}
                          </p>
                        </div>

                        <div className="pt-2">
                          {approvedOrder ? (
                            <button
                              type="button"
                              onClick={() => setActiveView('payments')}
                              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600/25 border border-emerald-400/35 hover:bg-emerald-600/35 text-emerald-200 text-sm font-medium py-2.5 px-4 transition-colors whitespace-nowrap"
                            >
                              <ShieldCheck className="w-4 h-4" />
                              <span>Unlocked — View Details</span>
                            </button>
                          ) : pendingOrder ? (
                            <button
                              type="button"
                              onClick={() => setActiveView('payments')}
                              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600/20 border border-amber-400/35 hover:bg-amber-600/30 text-amber-200 text-sm font-medium py-2.5 px-4 transition-colors whitespace-nowrap"
                            >
                              <Clock className="w-4 h-4" />
                              <span>Pending UTR Approval</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={card.soldOut}
                              onClick={() => handleBuyClick(card)}
                              className={`w-full rounded-xl text-sm font-medium py-2.5 px-4 transition-all whitespace-nowrap ${
                                card.soldOut
                                  ? 'bg-white/5 border border-white/10 text-purple-200/40 cursor-not-allowed'
                                  : 'bg-purple-600 hover:bg-purple-500 text-white shadow-[0_0_20px_rgba(147,51,234,0.32)]'
                              }`}
                            >
                              {card.soldOut ? 'Sold Out' : `Buy for ₹${card.priceInr.toLocaleString('en-IN')}`}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </motion.section>
        )}

        {activeView === 'payments' && (
          userToken ? (
            <OrdersView
              orders={orders}
              cards={cards}
              refreshing={refreshingOrders}
              onRefresh={() => fetchMyOrders(userToken)}
              onBrowseCards={() => setActiveView('home')}
            />
          ) : (
            <div className="glass-panel rounded-2xl p-10 text-center max-w-xl mx-auto space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
              <h2 className="font-display text-2xl font-semibold text-white">
                Track Payments & Unlocked Cards
              </h2>
              <p className="text-sm text-purple-200/70">
                Sign in or create your member account to view submitted UTR verifications and access unlocked card details.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalMode('login');
                    setShowAuthModal(true);
                  }}
                  className="rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium py-2.5 px-5 transition-colors whitespace-nowrap"
                >
                  Sign In / Register
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('home')}
                  className="rounded-xl bg-white/10 hover:bg-white/15 text-purple-100 text-sm font-medium py-2.5 px-5 transition-colors whitespace-nowrap"
                >
                  Back to Home
                </button>
              </div>
            </div>
          )
        )}

        {activeView === 'admin' && (
          <AdminPortal
            adminToken={adminToken}
            adminUsername={adminUsername}
            qrSettings={qrSettings}
            onAdminAuthenticated={handleAdminAuthenticated}
            onAdminLogout={handleAdminLogout}
            onMarketplaceMutated={() => {
              fetchMarketplace();
              if (userToken) fetchMyOrders(userToken);
            }}
            onBackToStore={() => setActiveView('home')}
          />
        )}
      </main>

      <footer className="border-t border-purple-500/15 py-6 px-4 sm:px-6 text-center text-xs text-purple-200/50">
        Vespera Vault · 256-bit Encryption · UPI & UTR Verified Checkout
      </footer>

      {showAuthModal && (
        <AuthScreen
          initialMode={authModalMode}
          onAuthenticated={handleUserAuthenticated}
          onClose={() => {
            setShowAuthModal(false);
            setPendingBuyCard(null);
          }}
        />
      )}

      {checkoutCard && userToken && (
        <CheckoutModal
          card={checkoutCard}
          qrSettings={qrSettings}
          userToken={userToken}
          onClose={() => setCheckoutCard(null)}
          onOrderCreated={(newOrder) => {
            setOrders((prev) => [newOrder, ...prev]);
          }}
          onViewOrders={() => {
            setCheckoutCard(null);
            setActiveView('payments');
          }}
        />
      )}
    </div>
  );
}
