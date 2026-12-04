import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ImagePlus,
  KeyRound,
  LogOut,
  Pencil,
  Plus,
  QrCode,
  ReceiptIndianRupee,
  Shield,
  Store,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type {
  AdminCard,
  AdminStatusResponse,
  CardNetwork,
  CardTheme,
  OrderRecord,
  QrSettings,
} from '../types';
import { QrCodePreview } from './QrCodePreview';

interface AdminPortalProps {
  adminToken: string | null;
  adminUsername: string | null;
  qrSettings: QrSettings;
  onAdminAuthenticated: (token: string, username: string) => void;
  onAdminLogout: () => void;
  onMarketplaceMutated: () => void;
  onBackToStore: () => void;
}

function generateSecureCredentials(): { username: string; password: string } {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  const bytes = new Uint8Array(20);
  window.crypto.getRandomValues(bytes);

  const suffix = Array.from(bytes.slice(0, 4))
    .map((b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31])
    .join('');
  const password = Array.from(bytes.slice(4, 20))
    .map((b) => chars[b % chars.length])
    .join('');

  return {
    username: `admin_vespera_${suffix}`,
    password,
  };
}

export function AdminPortal({
  adminToken,
  adminUsername,
  qrSettings,
  onAdminAuthenticated,
  onAdminLogout,
  onMarketplaceMutated,
  onBackToStore,
}: AdminPortalProps) {
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [setupUser, setSetupUser] = useState('');
  const [setupPass, setSetupPass] = useState('');
  const [generatedBanner, setGeneratedBanner] = useState<{ username: string; password: string } | null>(null);
  const [copiedCred, setCopiedCred] = useState<'user' | 'pass' | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<'requests' | 'cards' | 'qr'>('requests');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [cards, setCards] = useState<AdminCard[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [showCardForm, setShowCardForm] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardTitle, setCardTitle] = useState('');
  const [cardNetwork, setCardNetwork] = useState<CardNetwork>('VISA');
  const [cardTier, setCardTier] = useState('Signature Virtual');
  const [cardPrice, setCardPrice] = useState('1000');
  const [cardBalanceText, setCardBalanceText] = useState('₹1,000 Usable Balance');
  const [cardDescription, setCardDescription] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('12/29');
  const [cardCvv, setCardCvv] = useState('418');
  const [cardHolder, setCardHolder] = useState('VESPERA MEMBER');
  const [cardTheme, setCardTheme] = useState<CardTheme>('obsidian');
  const [cardSoldOut, setCardSoldOut] = useState(false);

  const [qrLabelInput, setQrLabelInput] = useState(qrSettings.qrLabel);
  const [qrSaving, setQrSaving] = useState(false);

  useEffect(() => {
    setQrLabelInput(qrSettings.qrLabel);
  }, [qrSettings.qrLabel]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/admin/status');
        const data = (await res.json()) as AdminStatusResponse;
        if (active) {
          setStatus(data);
          if (data.source === 'unclaimed') {
            const creds = generateSecureCredentials();
            setSetupUser(creds.username);
            setSetupPass(creds.password);
          }
        }
      } catch {
        if (active) setAuthError('Failed to check admin portal status.');
      } finally {
        if (active) setLoadingStatus(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const loadAdminData = async (token: string) => {
    try {
      const [ordersRes, cardsRes] = await Promise.all([
        fetch('/api/admin/orders', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/cards', { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (ordersRes.ok) {
        const oData = await ordersRes.json();
        setOrders(oData.orders || []);
      }
      if (cardsRes.ok) {
        const cData = await cardsRes.json();
        setCards(cData.cards || []);
      }
    } catch {
      setActionError('Unable to load admin records.');
    }
  };

  useEffect(() => {
    if (adminToken) {
      loadAdminData(adminToken);
    }
  }, [adminToken]);

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: setupUser, password: setupPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Could not initialize admin credentials.');
        setAuthSubmitting(false);
        return;
      }
      setGeneratedBanner({ username: setupUser, password: setupPass });
      console.info(`[Admin Setup] Admin username initialized: ${setupUser}`);
      setStatus({ configured: true, source: 'claimed' });
      onAdminAuthenticated(data.token, data.admin.username);
    } catch {
      setAuthError('Network error during admin initialization.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Invalid admin credentials.');
        setAuthSubmitting(false);
        return;
      }
      onAdminAuthenticated(data.token, data.admin.username);
    } catch {
      setAuthError('Network error during admin login.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleCopyText = async (val: string, field: 'user' | 'pass') => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedCred(field);
      window.setTimeout(() => setCopiedCred(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleOrderDecision = async (orderId: string, decision: 'approved' | 'rejected') => {
    if (!adminToken) return;
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: decision }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data?.error || 'Failed to update payment request.');
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      setActionNotice(
        decision === 'approved'
          ? `Payment approved — card unlocked for ${data.order.userFullName}.`
          : `Payment request ${data.order.utrNumber} marked rejected.`
      );
      onMarketplaceMutated();
    } catch {
      setActionError('Network error updating order.');
    }
  };

  const openAddCard = () => {
    setEditingCardId(null);
    setCardTitle('');
    setCardNetwork('VISA');
    setCardTier('Signature Virtual');
    setCardPrice('1000');
    setCardBalanceText('₹1,000 Usable Balance');
    setCardDescription('₹1,000 Usable Balance · Zero Forex Markup · Instant Card Issuance');
    setCardNumber('4000 0092 4810 2231');
    setCardExpiry('12/29');
    setCardCvv('512');
    setCardHolder('VESPERA MEMBER');
    setCardTheme('obsidian');
    setCardSoldOut(false);
    setShowCardForm(true);
  };

  const openEditCard = (card: AdminCard) => {
    setEditingCardId(card.id);
    setCardTitle(card.title);
    setCardNetwork(card.network);
    setCardTier(card.tier);
    setCardPrice(String(card.priceInr));
    setCardBalanceText(card.balanceText);
    setCardDescription(card.description);
    setCardNumber(card.cardNumber);
    setCardExpiry(card.expiry);
    setCardCvv(card.cvv);
    setCardHolder(card.holderName);
    setCardTheme(card.theme);
    setCardSoldOut(card.soldOut);
    setShowCardForm(true);
  };

  const handleSaveCard = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setActionError(null);
    const payload = {
      title: cardTitle,
      network: cardNetwork,
      tier: cardTier,
      priceInr: Number(cardPrice) || 1000,
      balanceText: cardBalanceText,
      description: cardDescription,
      cardNumber,
      expiry: cardExpiry,
      cvv: cardCvv,
      holderName: cardHolder,
      theme: cardTheme,
      soldOut: cardSoldOut,
    };

    try {
      const url = editingCardId ? `/api/admin/cards/${editingCardId}` : '/api/admin/cards';
      const method = editingCardId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data?.error || 'Could not save card.');
        return;
      }
      await loadAdminData(adminToken);
      onMarketplaceMutated();
      setShowCardForm(false);
      setActionNotice(editingCardId ? 'Card updated.' : 'New card added to marketplace.');
    } catch {
      setActionError('Network error saving card.');
    }
  };

  const handleToggleSoldOut = async (card: AdminCard) => {
    if (!adminToken) return;
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/cards/${card.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ soldOut: !card.soldOut }),
      });
      if (res.ok) {
        await loadAdminData(adminToken);
        onMarketplaceMutated();
      }
    } catch {
      setActionError('Could not update Sold Out state.');
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    if (!adminToken) return;
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/cards/${cardId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        setCards((prev) => prev.filter((c) => c.id !== cardId));
        onMarketplaceMutated();
        setActionNotice('Card removed from marketplace.');
      }
    } catch {
      setActionError('Could not remove card.');
    }
  };

  const handleQrFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !adminToken) return;
    setActionError(null);

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setActionError('Please upload a PNG, JPG, or WEBP QR code image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setActionError('QR image file must be under 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) return;
      setQrSaving(true);
      try {
        const res = await fetch('/api/admin/qr', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ qrCodeDataUrl: dataUrl, qrLabel: qrLabelInput }),
        });
        const data = await res.json();
        if (!res.ok) {
          setActionError(data?.error || 'Failed to update QR image.');
        } else {
          setActionNotice('Custom UPI QR code uploaded and active in checkout.');
          onMarketplaceMutated();
        }
      } catch {
        setActionError('Network error saving QR code.');
      } finally {
        setQrSaving(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveQrLabel = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setQrSaving(true);
    setActionError(null);
    try {
      const res = await fetch('/api/admin/qr', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ qrLabel: qrLabelInput }),
      });
      if (res.ok) {
        setActionNotice('Merchant UPI display name updated.');
        onMarketplaceMutated();
      }
    } catch {
      setActionError('Could not update QR label.');
    } finally {
      setQrSaving(false);
    }
  };

  const handleResetQr = async () => {
    if (!adminToken) return;
    setQrSaving(true);
    try {
      const res = await fetch('/api/admin/qr', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ qrCodeDataUrl: null }),
      });
      if (res.ok) {
        setActionNotice('Cleared custom QR upload; fallback merchant QR active.');
        onMarketplaceMutated();
      }
    } finally {
      setQrSaving(false);
    }
  };

  if (loadingStatus) {
    return (
      <div className="max-w-md mx-auto py-20 text-center text-sm text-purple-200/70">
        Loading admin portal...
      </div>
    );
  }

  if (!adminToken) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-600/25 border border-purple-400/30 flex items-center justify-center text-purple-200">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  {status?.source === 'unclaimed' ? 'Initial Admin Setup' : 'Admin Portal Sign In'}
                </h2>
                <p className="text-xs text-purple-200/65">
                  {status?.source === 'unclaimed'
                    ? 'Generate & lock your initial administrator credentials.'
                    : 'Sign in to manage cards, UPI QR uploads, and UTR requests.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToStore}
              className="text-xs text-purple-300 hover:text-white whitespace-nowrap shrink-0"
            >
              Back
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
            >
              {authError}
            </div>
          )}

          {status?.source === 'unclaimed' ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <div className="rounded-xl bg-black/45 border border-purple-500/20 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-purple-200">
                    Auto-Generated Secure Credentials
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const creds = generateSecureCredentials();
                      setSetupUser(creds.username);
                      setSetupPass(creds.password);
                    }}
                    className="text-xs font-medium text-purple-300 hover:text-white whitespace-nowrap"
                  >
                    Regenerate
                  </button>
                </div>
                <p className="text-xs text-purple-200/65 leading-relaxed">
                  Save these initial credentials before activating. Once claimed, they are securely hashed on the server.
                </p>
              </div>

              <div>
                <label htmlFor="admin-setup-user" className="block text-xs font-medium text-purple-200/80 mb-1.5">
                  Admin Username
                </label>
                <input
                  id="admin-setup-user"
                  type="text"
                  required
                  value={setupUser}
                  onChange={(e) => setSetupUser(e.target.value)}
                  className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-4 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-purple-400"
                />
              </div>

              <div>
                <label htmlFor="admin-setup-pass" className="block text-xs font-medium text-purple-200/80 mb-1.5">
                  Admin Password (min 8 chars)
                </label>
                <input
                  id="admin-setup-pass"
                  type="text"
                  required
                  minLength={8}
                  value={setupPass}
                  onChange={(e) => setSetupPass(e.target.value)}
                  className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-4 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-purple-400"
                />
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-medium text-sm py-3 px-6 transition-colors whitespace-nowrap"
              >
                <KeyRound className="w-4 h-4" />
                <span>{authSubmitting ? 'Initializing...' : 'Activate & Enter Admin Panel'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="admin-login-user" className="block text-xs font-medium text-purple-200/80 mb-1.5">
                  Admin Username
                </label>
                <input
                  id="admin-login-user"
                  type="text"
                  required
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  placeholder="Enter admin username"
                  className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
                />
              </div>

              <div>
                <label htmlFor="admin-login-pass" className="block text-xs font-medium text-purple-200/80 mb-1.5">
                  Admin Password
                </label>
                <input
                  id="admin-login-pass"
                  type="password"
                  required
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
                />
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-medium text-sm py-3 px-6 transition-colors whitespace-nowrap"
              >
                {authSubmitting ? 'Verifying...' : 'Sign In as Admin'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  return (
    <section className="space-y-6">
      {generatedBanner && (
        <div className="glass-panel rounded-2xl p-5 border-emerald-400/35 bg-emerald-950/20 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-emerald-200">
                Admin Credentials Generated & Saved
              </h3>
              <p className="text-xs text-emerald-100/75 mt-0.5">
                Copy and store these credentials securely for future sign-ins.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGeneratedBanner(null)}
              className="text-emerald-200/70 hover:text-white p-1"
              aria-label="Dismiss credentials banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center justify-between gap-2 rounded-lg bg-black/50 border border-white/10 px-3 py-2">
              <span className="text-purple-200/70">Username:</span>
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-white truncate">{generatedBanner.username}</span>
                <button
                  type="button"
                  onClick={() => handleCopyText(generatedBanner.username, 'user')}
                  className="text-purple-200 hover:text-white shrink-0"
                  aria-label="Copy admin username"
                >
                  {copiedCred === 'user' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg bg-black/50 border border-white/10 px-3 py-2">
              <span className="text-purple-200/70">Password:</span>
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-white truncate">{generatedBanner.password}</span>
                <button
                  type="button"
                  onClick={() => handleCopyText(generatedBanner.password, 'pass')}
                  className="text-purple-200 hover:text-white shrink-0"
                  aria-label="Copy admin password"
                >
                  {copiedCred === 'pass' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 glass-panel rounded-2xl p-5 space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
          <div className="pb-4 border-b border-purple-500/15">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-600/25 border border-purple-400/30 flex items-center justify-center text-purple-200 shrink-0">
                <Shield className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base font-semibold text-white truncate">
                  Admin Console
                </h2>
                <p className="font-mono text-[11px] text-purple-200/65 truncate">{adminUsername}</p>
              </div>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar" aria-label="Admin sections">
            <button
              type="button"
              onClick={() => setActiveTab('requests')}
              className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'requests'
                  ? 'bg-purple-600 text-white shadow-[0_0_18px_rgba(147,51,234,0.35)]'
                  : 'text-purple-200/75 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <ReceiptIndianRupee className="w-4 h-4" />
                <span>Payment Requests</span>
              </span>
              <span className="font-mono tabular-nums text-[11px] opacity-85">{pendingCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('cards')}
              className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'cards'
                  ? 'bg-purple-600 text-white shadow-[0_0_18px_rgba(147,51,234,0.35)]'
                  : 'text-purple-200/75 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <CreditCard className="w-4 h-4" />
                <span>Card Inventory</span>
              </span>
              <span className="font-mono tabular-nums text-[11px] opacity-85">{cards.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('qr')}
              className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'qr'
                  ? 'bg-purple-600 text-white shadow-[0_0_18px_rgba(147,51,234,0.35)]'
                  : 'text-purple-200/75 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <QrCode className="w-4 h-4" />
                <span>Custom UPI QR</span>
              </span>
              <span className="text-[11px] opacity-85">
                {qrSettings.qrCodeDataUrl ? 'Custom' : 'Default'}
              </span>
            </button>
          </nav>

          <div className="pt-4 border-t border-purple-500/15 flex lg:flex-col gap-2">
            <button
              type="button"
              onClick={onBackToStore}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-purple-500/25 bg-black/40 hover:bg-white/10 text-purple-100 text-xs font-medium py-2.5 px-3.5 transition-colors whitespace-nowrap"
            >
              <Store className="w-3.5 h-3.5" />
              <span>View Storefront</span>
            </button>
            <button
              type="button"
              onClick={onAdminLogout}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/30 hover:bg-rose-900/40 text-rose-200 text-xs font-medium py-2.5 px-3.5 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-5">
          {actionError && (
            <div role="alert" className="rounded-xl border border-rose-500/35 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
              {actionError}
            </div>
          )}
          {actionNotice && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">
              {actionNotice}
            </div>
          )}

          {activeTab === 'requests' && (
            <div className="glass-panel rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
              <div className="px-6 py-4 border-b border-purple-500/15 flex items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    Incoming UTR Payment Requests
                  </h3>
                  <p className="text-xs text-purple-200/65 mt-0.5">
                    Verify submitted UTR references to unlock card details for buyers.
                  </p>
                </div>
                <span className="font-mono text-xs text-purple-200/75 tabular-nums">
                  {orders.length} total
                </span>
              </div>

              {orders.length === 0 ? (
                <div className="p-10 text-center text-sm text-purple-200/65">
                  No UTR payment requests have been submitted yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-purple-500/15 text-[11px] uppercase tracking-wider text-purple-200/60">
                        <th className="py-3.5 px-5 font-medium">Customer</th>
                        <th className="py-3.5 px-5 font-medium">Card</th>
                        <th className="py-3.5 px-5 font-medium">UTR Number</th>
                        <th className="py-3.5 px-5 font-medium text-right">Amount</th>
                        <th className="py-3.5 px-5 font-medium">Status</th>
                        <th className="py-3.5 px-5 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-500/10 text-sm">
                      {orders.map((order) => (
                        <tr key={order.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3.5 px-5">
                            <p className="font-medium text-white">{order.userFullName}</p>
                            <p className="text-xs text-purple-200/60">@{order.username}</p>
                          </td>
                          <td className="py-3.5 px-5">
                            <p className="text-white">{order.cardTitle}</p>
                            <p className="text-xs text-purple-200/60">{order.cardNetwork}</p>
                          </td>
                          <td className="py-3.5 px-5 font-mono text-xs text-purple-100 tabular-nums">
                            {order.utrNumber}
                          </td>
                          <td className="py-3.5 px-5 font-mono text-right text-white tabular-nums">
                            ₹{order.amountInr.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-5">
                            {order.status === 'approved' && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approved
                              </span>
                            )}
                            {order.status === 'pending' && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                                Pending
                              </span>
                            )}
                            {order.status === 'rejected' && (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300">
                                <XCircle className="w-3.5 h-3.5" />
                                Rejected
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={order.status === 'approved'}
                                onClick={() => handleOrderDecision(order.id, 'approved')}
                                className="rounded-lg bg-emerald-600/85 hover:bg-emerald-500 disabled:opacity-35 text-white text-xs font-medium py-1.5 px-3 transition-colors whitespace-nowrap"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={order.status === 'rejected'}
                                onClick={() => handleOrderDecision(order.id, 'rejected')}
                                className="rounded-lg bg-rose-600/80 hover:bg-rose-500 disabled:opacity-35 text-white text-xs font-medium py-1.5 px-3 transition-colors whitespace-nowrap"
                              >
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'cards' && (
            <div className="space-y-5">
              <div className="glass-panel rounded-2xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    Card Inventory & Pricing
                  </h3>
                  <p className="text-xs text-purple-200/65 mt-0.5">
                    Edit pricing (default ₹1,000), card details, descriptions, and Sold Out states.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddCard}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium py-2.5 px-4 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Card</span>
                </button>
              </div>

              {showCardForm && (
                <form onSubmit={handleSaveCard} className="glass-panel rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-purple-500/15">
                    <h4 className="font-display text-lg font-semibold text-white">
                      {editingCardId ? 'Edit Card Details' : 'Add New Virtual Card'}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowCardForm(false)}
                      className="text-purple-200/70 hover:text-white p-1"
                      aria-label="Close card editor"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs text-purple-200/80 mb-1">Card Name</label>
                      <input
                        type="text"
                        required
                        value={cardTitle}
                        onChange={(e) => setCardTitle(e.target.value)}
                        placeholder="Obsidian Reserve Visa"
                        className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-purple-200/80 mb-1">Network</label>
                      <select
                        value={cardNetwork}
                        onChange={(e) => setCardNetwork(e.target.value as CardNetwork)}
                        className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
                      >
                        <option value="VISA">VISA</option>
                        <option value="MASTERCARD">MASTERCARD</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-purple-200/80 mb-1">Price (₹ INR)</label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={cardPrice}
                        onChange={(e) => setCardPrice(e.target.value)}
                        className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-3.5 py-2 font-mono text-sm text-white focus:outline-none focus:border-purple-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-purple-200/80 mb-1">Tier Label</label>
                      <input
                        type="text"
                        required
                        value={cardTier}
                        onChange={(e) => setCardTier(e.target.value)}
                        className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-purple-200/80 mb-1">Balance Highlight</label>
                      <input
                        type="text"
                        required
                        value={cardBalanceText}
                        onChange={(e) => setCardBalanceText(e.target.value)}
                        className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-purple-200/80 mb-1">Card Surface Theme</label>
                      <select
                        value={cardTheme}
                        onChange={(e) => setCardTheme(e.target.value as CardTheme)}
                        className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
                      >
                        <option value="obsidian">Obsidian</option>
                        <option value="amethyst">Amethyst</option>
                        <option value="midnight">Midnight</option>
                        <option value="onyx">Onyx</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-purple-200/80 mb-1">Card Number</label>
                      <input
                        type="text"
                        required
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4000 0018 4421 9042"
                        className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-3.5 py-2 font-mono text-sm text-white focus:outline-none focus:border-purple-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-purple-200/80 mb-1">Expiry (MM/YY)</label>
                      <input
                        type="text"
                        required
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="08/29"
                        className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-3.5 py-2 font-mono text-sm text-white focus:outline-none focus:border-purple-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-purple-200/80 mb-1">CVV</label>
                      <input
                        type="text"
                        required
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="418"
                        className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-3.5 py-2 font-mono text-sm text-white focus:outline-none focus:border-purple-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-purple-200/80 mb-1">
                        Description & Balance Features
                      </label>
                      <input
                        type="text"
                        required
                        value={cardDescription}
                        onChange={(e) => setCardDescription(e.target.value)}
                        placeholder="₹1,000 Usable Balance · Zero Forex Markup · Instant Card Issuance"
                        className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-purple-400"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2.5 text-sm text-purple-100 py-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cardSoldOut}
                        onChange={(e) => setCardSoldOut(e.target.checked)}
                        className="w-4 h-4 accent-purple-600"
                      />
                      <span>Mark as Sold Out</span>
                    </label>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowCardForm(false)}
                      className="rounded-xl bg-white/10 hover:bg-white/15 text-purple-100 text-xs font-medium py-2.5 px-4 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium py-2.5 px-5 transition-colors"
                    >
                      {editingCardId ? 'Save Changes' : 'Create Card'}
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cards.map((card) => (
                  <div key={card.id} className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-purple-200/65">
                          <span>{card.network}</span>
                          <span aria-hidden="true">·</span>
                          <span>{card.tier}</span>
                          <span aria-hidden="true">·</span>
                          <span className={card.soldOut ? 'text-rose-300 font-medium' : 'text-emerald-300 font-medium'}>
                            {card.soldOut ? 'Sold Out' : 'Available'}
                          </span>
                        </div>
                        <h4 className="font-display text-lg font-semibold text-white mt-1 truncate">
                          {card.title}
                        </h4>
                      </div>
                      <span className="font-mono text-base font-semibold text-white tabular-nums shrink-0">
                        ₹{card.priceInr.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <p className="text-xs text-purple-200/70 leading-relaxed">{card.description}</p>

                    <div className="rounded-lg bg-black/50 border border-white/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-purple-100/85 tabular-nums">
                      <span>{card.cardNumber}</span>
                      <span>
                        {card.expiry} · CVV {card.cvv}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-purple-500/15">
                      <button
                        type="button"
                        onClick={() => handleToggleSoldOut(card)}
                        className={`rounded-lg text-xs font-medium py-1.5 px-3 transition-colors whitespace-nowrap ${
                          card.soldOut
                            ? 'bg-emerald-600/25 text-emerald-200 hover:bg-emerald-600/40 border border-emerald-500/30'
                            : 'bg-rose-600/20 text-rose-200 hover:bg-rose-600/35 border border-rose-500/30'
                        }`}
                      >
                        {card.soldOut ? 'Mark Available' : 'Mark Sold Out'}
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditCard(card)}
                          className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/15 text-purple-100 text-xs font-medium py-1.5 px-3 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCard(card.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 text-rose-200 text-xs font-medium py-1.5 px-3 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'qr' && (
            <div className="glass-panel rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
              <div className="flex flex-col items-center gap-3">
                {qrSettings.qrCodeDataUrl ? (
                  <QrCodePreview qrCodeDataUrl={qrSettings.qrCodeDataUrl} qrLabel={qrLabelInput} size={220} />
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-[248px] h-[248px] rounded-2xl border-2 border-dashed border-purple-400/40 bg-black/55 flex flex-col items-center justify-center p-6 text-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-purple-600/20 border border-purple-400/30 flex items-center justify-center text-purple-300">
                        <ImagePlus className="w-6 h-6" />
                      </div>
                      <p className="text-xs font-medium text-white">Custom UPI QR Placeholder</p>
                      <p className="text-[11px] text-purple-200/60 leading-relaxed">
                        Upload your merchant UPI QR image to replace the default checkout QR code.
                      </p>
                    </div>
                    <p className="text-xs font-medium text-purple-200/80">{qrLabelInput}</p>
                  </div>
                )}
              </div>

              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-xl font-semibold text-white">
                    Custom UPI QR Code Upload
                  </h3>
                  <p className="text-sm text-purple-200/70 mt-1">
                    Upload a PNG, JPG, or WEBP QR image file (under 2 MB). Customers scan this QR during Step 1 of checkout.
                  </p>
                </div>

                <label className="flex items-center justify-center gap-2.5 w-full rounded-xl border border-dashed border-purple-400/45 bg-purple-950/25 hover:bg-purple-950/45 px-5 py-4 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-purple-300" />
                  <span className="text-sm font-medium text-purple-100">
                    {qrSaving ? 'Uploading QR Image...' : 'Upload Custom UPI QR Image'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleQrFileChange}
                    className="sr-only"
                  />
                </label>

                <form onSubmit={handleSaveQrLabel} className="space-y-3">
                  <div>
                    <label htmlFor="qr-label-input" className="block text-xs font-medium text-purple-200/80 mb-1.5">
                      Merchant UPI Display Name
                    </label>
                    <input
                      id="qr-label-input"
                      type="text"
                      value={qrLabelInput}
                      onChange={(e) => setQrLabelInput(e.target.value)}
                      className="w-full rounded-xl bg-black/60 border border-purple-500/25 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={qrSaving}
                      className="rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium py-2.5 px-4 transition-colors whitespace-nowrap"
                    >
                      Save Display Label
                    </button>
                    {qrSettings.qrCodeDataUrl && (
                      <button
                        type="button"
                        onClick={handleResetQr}
                        className="rounded-xl bg-white/10 hover:bg-white/15 text-purple-100 text-xs font-medium py-2.5 px-4 transition-colors whitespace-nowrap"
                      >
                        Clear Custom Upload
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
