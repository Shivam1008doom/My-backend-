import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

type CardNetwork = 'VISA' | 'MASTERCARD';
type CardTheme = 'obsidian' | 'amethyst' | 'midnight' | 'onyx';
type OrderStatus = 'pending' | 'approved' | 'rejected';

interface StoredUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredCard {
  id: string;
  title: string;
  network: CardNetwork;
  tier: string;
  priceInr: number;
  balanceText: string;
  description: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
  holderName: string;
  theme: CardTheme;
  soldOut: boolean;
  createdAt: string;
}

interface StoredOrder {
  id: string;
  userId: string;
  userFullName: string;
  username: string;
  userEmail: string;
  cardId: string;
  cardTitle: string;
  cardNetwork: CardNetwork;
  amountInr: number;
  utrNumber: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

interface StoreData {
  users: StoredUser[];
  adminCredential: {
    username: string;
    passwordHash: string;
    createdAt: string;
  } | null;
  cards: StoredCard[];
  orders: StoredOrder[];
  settings: {
    qrCodeDataUrl: string | null;
    qrLabel: string;
  };
}

interface TokenPayload {
  sub: string;
  role: 'user' | 'admin';
  username: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  user?: StoredUser;
  adminUsername?: string;
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7;

const SEED_CARDS: StoredCard[] = [
  {
    id: 'card-vespera-obsidian-01',
    title: 'Obsidian Reserve Visa',
    network: 'VISA',
    tier: 'Signature Virtual',
    priceInr: 1000,
    balanceText: '₹1,000 Usable Balance',
    description: '₹1,000 Usable Balance · Zero Forex Markup · Instant Online E-Commerce & OTT Activation',
    cardNumber: '4000 0018 4421 9042',
    expiry: '08/29',
    cvv: '418',
    holderName: 'VESPERA MEMBER',
    theme: 'obsidian',
    soldOut: false,
    createdAt: new Date('2026-01-15T10:00:00Z').toISOString(),
  },
  {
    id: 'card-vespera-amethyst-02',
    title: 'Amethyst Elite Mastercard',
    network: 'MASTERCARD',
    tier: 'World Prepaid',
    priceInr: 1000,
    balanceText: '₹1,000 Usable Balance',
    description: '₹1,000 Usable Balance · 2% Dining & Travel Rewards · Global SaaS & Cloud Billing Ready',
    cardNumber: '5100 0074 8812 3104',
    expiry: '11/28',
    cvv: '729',
    holderName: 'VESPERA MEMBER',
    theme: 'amethyst',
    soldOut: false,
    createdAt: new Date('2026-01-16T10:00:00Z').toISOString(),
  },
  {
    id: 'card-vespera-midnight-03',
    title: 'Midnight Velvet Visa',
    network: 'VISA',
    tier: 'Platinum Gift',
    priceInr: 1000,
    balanceText: '₹1,000 Usable Balance',
    description: '₹1,000 Usable Balance · Dedicated Single-Merchant Lock · Streaming & App Store Optimized',
    cardNumber: '4000 0052 1903 4418',
    expiry: '05/29',
    cvv: '604',
    holderName: 'VESPERA MEMBER',
    theme: 'midnight',
    soldOut: false,
    createdAt: new Date('2026-01-17T10:00:00Z').toISOString(),
  },
  {
    id: 'card-vespera-onyx-04',
    title: 'Onyx Sovereign Mastercard',
    network: 'MASTERCARD',
    tier: 'Black Edition',
    priceInr: 1000,
    balanceText: '₹1,000 Usable Balance',
    description: '₹1,000 Usable Balance · Priority Lounge Partner Perks · Instant Apple & Google Wallet Link',
    cardNumber: '5100 0039 6720 8825',
    expiry: '09/30',
    cvv: '912',
    holderName: 'VESPERA MEMBER',
    theme: 'onyx',
    soldOut: false,
    createdAt: new Date('2026-01-18T10:00:00Z').toISOString(),
  },
  {
    id: 'card-vespera-eclipse-05',
    title: 'Eclipse Privé Visa',
    network: 'VISA',
    tier: 'Limited Vault',
    priceInr: 1000,
    balanceText: '₹1,000 Usable Balance',
    description: '₹1,000 Usable Balance · Complimentary Gift Wrapping · Multi-Currency Digital Checkout',
    cardNumber: '4000 0081 7349 1150',
    expiry: '12/29',
    cvv: '355',
    holderName: 'VESPERA MEMBER',
    theme: 'obsidian',
    soldOut: true,
    createdAt: new Date('2026-01-19T10:00:00Z').toISOString(),
  },
];

function ensureStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_FILE)) {
    const initial: StoreData = {
      users: [],
      adminCredential: null,
      cards: SEED_CARDS,
      orders: [],
      settings: {
        qrCodeDataUrl: null,
        qrLabel: 'Vespera Vault Merchant UPI',
      },
    };
    saveStore(initial);
    return initial;
  }

  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      adminCredential: parsed.adminCredential ?? null,
      cards: Array.isArray(parsed.cards) && parsed.cards.length > 0 ? parsed.cards : SEED_CARDS,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      settings: parsed.settings ?? { qrCodeDataUrl: null, qrLabel: 'Vespera Vault Merchant UPI' },
    };
  } catch {
    const fallback: StoreData = {
      users: [],
      adminCredential: null,
      cards: SEED_CARDS,
      orders: [],
      settings: {
        qrCodeDataUrl: null,
        qrLabel: 'Vespera Vault Merchant UPI',
      },
    };
    saveStore(fallback);
    return fallback;
  }
}

function saveStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = path.join(DATA_DIR, `store.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

let store: StoreData = ensureStore();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

function timingSafeCompareText(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function maskCardNumber(cardNumber: string): { maskedNumber: string; last4: string } {
  const digits = cardNumber.replace(/\D/g, '');
  const first4 = digits.slice(0, 4) || '4000';
  const last4 = digits.slice(-4) || '0000';
  return {
    maskedNumber: `${first4} •••• •••• ${last4}`,
    last4,
  };
}

function toPublicCard(card: StoredCard) {
  const { maskedNumber, last4 } = maskCardNumber(card.cardNumber);
  return {
    id: card.id,
    title: card.title,
    network: card.network,
    tier: card.tier,
    priceInr: card.priceInr,
    balanceText: card.balanceText,
    description: card.description,
    maskedNumber,
    last4,
    holderName: card.holderName,
    theme: card.theme,
    soldOut: card.soldOut,
    createdAt: card.createdAt,
  };
}

function hasEnvAdmin(): boolean {
  return Boolean(process.env.ADMIN_USERNAME?.trim() && process.env.ADMIN_PASSWORD?.trim());
}

function requireUser(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'user') {
    res.status(401).json({ error: 'Invalid or expired user session' });
    return;
  }
  const user = store.users.find((u) => u.id === payload.sub);
  if (!user) {
    res.status(401).json({ error: 'User account not found' });
    return;
  }
  req.user = user;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Admin authentication required' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Admin privileges required' });
    return;
  }
  req.adminUsername = payload.username;
  next();
}

function isValidQrDataUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (value.length > 2_800_000) return false;
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '3mb' }));

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const fullName = String(req.body?.fullName ?? '').trim();
    const username = String(req.body?.username ?? '').trim().toLowerCase();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (fullName.length < 2 || fullName.length > 80) {
      res.status(400).json({ error: 'Full Name must be between 2 and 80 characters.' });
      return;
    }
    if (!/^[a-z0-9_.-]{3,30}$/.test(username)) {
      res.status(400).json({ error: 'Username must be 3–30 characters (letters, numbers, _, ., -).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    if (store.users.some((u) => u.username === username)) {
      res.status(409).json({ error: 'This username is already taken.' });
      return;
    }

    const newUser: StoredUser = {
      id: `usr_${crypto.randomUUID()}`,
      fullName,
      username,
      email,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    saveStore(store);

    const token = signToken({ sub: newUser.id, role: 'user', username: newUser.username });
    res.status(201).json({
      token,
      user: {
        id: newUser.id,
        fullName: newUser.fullName,
        username: newUser.username,
        email: newUser.email,
      },
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const identifier = String(req.body?.identifier ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!identifier || !password) {
      res.status(400).json({ error: 'Please enter your username/email and password.' });
      return;
    }

    const user = store.users.find((u) => u.email === identifier || u.username === identifier);
    if (!user || !verifyPasswordHash(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid credentials. Please check your details and try again.' });
      return;
    }

    const token = signToken({ sub: user.id, role: 'user', username: user.username });
    res.json({
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        username: user.username,
        email: user.email,
      },
    });
  });

  app.get('/api/auth/me', requireUser, (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    res.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        username: user.username,
        email: user.email,
      },
    });
  });

  app.get('/api/cards', (_req: Request, res: Response) => {
    res.json({
      cards: store.cards.map(toPublicCard),
    });
  });

  app.get('/api/settings/qr', (_req: Request, res: Response) => {
    res.json({
      qrCodeDataUrl: store.settings.qrCodeDataUrl,
      qrLabel: store.settings.qrLabel,
    });
  });

  app.get('/api/orders/mine', requireUser, (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const userOrders = store.orders
      .filter((o) => o.userId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((order) => {
        const card = store.cards.find((c) => c.id === order.cardId);
        const cardDetails =
          order.status === 'approved' && card
            ? {
                cardNumber: card.cardNumber,
                expiry: card.expiry,
                cvv: card.cvv,
                holderName: card.holderName,
              }
            : null;
        return {
          ...order,
          cardDetails,
        };
      });

    res.json({ orders: userOrders });
  });

  app.post('/api/orders', requireUser, (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const cardId = String(req.body?.cardId ?? '').trim();
    const utrNumber = String(req.body?.utrNumber ?? '').trim().toUpperCase();

    if (!cardId) {
      res.status(400).json({ error: 'Card selection is required.' });
      return;
    }

    const card = store.cards.find((c) => c.id === cardId);
    if (!card) {
      res.status(404).json({ error: 'Selected card was not found.' });
      return;
    }
    if (card.soldOut) {
      res.status(409).json({ error: 'This card is currently sold out.' });
      return;
    }

    if (!/^[A-Z0-9]{8,26}$/.test(utrNumber)) {
      res.status(400).json({ error: 'Enter a valid 8–26 character alphanumeric UTR reference number.' });
      return;
    }

    const duplicateUtr = store.orders.some(
      (o) => o.utrNumber.toUpperCase() === utrNumber && o.status !== 'rejected'
    );
    if (duplicateUtr) {
      res.status(409).json({ error: 'This UTR reference number has already been submitted.' });
      return;
    }

    const now = new Date().toISOString();
    const order: StoredOrder = {
      id: `ord_${crypto.randomUUID()}`,
      userId: user.id,
      userFullName: user.fullName,
      username: user.username,
      userEmail: user.email,
      cardId: card.id,
      cardTitle: card.title,
      cardNetwork: card.network,
      amountInr: card.priceInr,
      utrNumber,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    store.orders.unshift(order);
    saveStore(store);

    res.status(201).json({
      order: {
        ...order,
        cardDetails: null,
      },
    });
  });

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    if (hasEnvAdmin()) {
      res.json({ configured: true, source: 'env' });
      return;
    }
    if (store.adminCredential) {
      res.json({ configured: true, source: 'claimed' });
      return;
    }
    res.json({ configured: false, source: 'unclaimed' });
  });

  app.post('/api/admin/bootstrap', (req: Request, res: Response) => {
    if (hasEnvAdmin()) {
      res.status(403).json({ error: 'Admin access is configured via environment variables.' });
      return;
    }
    if (store.adminCredential) {
      res.status(409).json({ error: 'Admin credentials have already been claimed.' });
      return;
    }

    const username = String(req.body?.username ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!/^[a-zA-Z0-9_.-]{4,40}$/.test(username)) {
      res.status(400).json({ error: 'Admin username must be 4–40 characters (letters, numbers, _, ., -).' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters long.' });
      return;
    }

    store.adminCredential = {
      username,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    saveStore(store);

    console.info(`[Vespera Vault] Initial admin account claimed for username "${username}".`);
    const token = signToken({ sub: 'admin', role: 'admin', username });
    res.status(201).json({
      token,
      admin: { username },
    });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const username = String(req.body?.username ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!username || !password) {
      res.status(400).json({ error: 'Admin username and password are required.' });
      return;
    }

    if (hasEnvAdmin()) {
      const envUser = process.env.ADMIN_USERNAME!.trim();
      const envPass = process.env.ADMIN_PASSWORD!.trim();
      if (!timingSafeCompareText(username, envUser) || !timingSafeCompareText(password, envPass)) {
        res.status(401).json({ error: 'Invalid admin credentials.' });
        return;
      }
      const token = signToken({ sub: 'admin', role: 'admin', username: envUser });
      res.json({ token, admin: { username: envUser } });
      return;
    }

    if (!store.adminCredential) {
      res.status(400).json({ error: 'Initial admin setup has not been completed yet.' });
      return;
    }

    const userMatch = timingSafeCompareText(username, store.adminCredential.username);
    const passMatch = verifyPasswordHash(password, store.adminCredential.passwordHash);
    if (!userMatch || !passMatch) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }

    const token = signToken({ sub: 'admin', role: 'admin', username: store.adminCredential.username });
    res.json({ token, admin: { username: store.adminCredential.username } });
  });

  app.get('/api/admin/me', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    res.json({ admin: { username: req.adminUsername } });
  });

  app.get('/api/admin/cards', requireAdmin, (_req: Request, res: Response) => {
    const adminCards = store.cards.map((card) => ({
      ...toPublicCard(card),
      cardNumber: card.cardNumber,
      expiry: card.expiry,
      cvv: card.cvv,
    }));
    res.json({ cards: adminCards });
  });

  app.post('/api/admin/cards', requireAdmin, (req: Request, res: Response) => {
    const title = String(req.body?.title ?? '').trim();
    const network = req.body?.network === 'MASTERCARD' ? 'MASTERCARD' : 'VISA';
    const tier = String(req.body?.tier ?? 'Signature Virtual').trim();
    const rawPrice = Number(req.body?.priceInr ?? 1000);
    const priceInr = Number.isFinite(rawPrice) && rawPrice >= 1 ? Math.round(rawPrice) : 1000;
    const balanceText = String(req.body?.balanceText ?? `₹${priceInr.toLocaleString('en-IN')} Usable Balance`).trim();
    const description = String(req.body?.description ?? '').trim();
    const cardNumber = String(req.body?.cardNumber ?? '').trim();
    const expiry = String(req.body?.expiry ?? '').trim();
    const cvv = String(req.body?.cvv ?? '').trim();
    const holderName = String(req.body?.holderName ?? 'VESPERA MEMBER').trim().toUpperCase();
    const themeRaw = String(req.body?.theme ?? 'obsidian');
    const theme: CardTheme = ['obsidian', 'amethyst', 'midnight', 'onyx'].includes(themeRaw)
      ? (themeRaw as CardTheme)
      : 'obsidian';
    const soldOut = Boolean(req.body?.soldOut);

    if (!title || !description || !cardNumber || !expiry || !cvv) {
      res.status(400).json({ error: 'All card fields (title, description, number, expiry, CVV) are required.' });
      return;
    }

    const newCard: StoredCard = {
      id: `card_${crypto.randomUUID()}`,
      title,
      network,
      tier,
      priceInr,
      balanceText,
      description,
      cardNumber,
      expiry,
      cvv,
      holderName: holderName || 'VESPERA MEMBER',
      theme,
      soldOut,
      createdAt: new Date().toISOString(),
    };

    store.cards.unshift(newCard);
    saveStore(store);
    res.status(201).json({
      card: {
        ...toPublicCard(newCard),
        cardNumber: newCard.cardNumber,
        expiry: newCard.expiry,
        cvv: newCard.cvv,
      },
    });
  });

  app.patch('/api/admin/cards/:id', requireAdmin, (req: Request, res: Response) => {
    const card = store.cards.find((c) => c.id === req.params.id);
    if (!card) {
      res.status(404).json({ error: 'Card not found.' });
      return;
    }

    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      card.title = req.body.title.trim();
    }
    if (req.body?.network === 'VISA' || req.body?.network === 'MASTERCARD') {
      card.network = req.body.network;
    }
    if (typeof req.body?.tier === 'string' && req.body.tier.trim()) {
      card.tier = req.body.tier.trim();
    }
    if (req.body?.priceInr !== undefined) {
      const price = Number(req.body.priceInr);
      if (Number.isFinite(price) && price >= 1) {
        card.priceInr = Math.round(price);
      }
    }
    if (typeof req.body?.balanceText === 'string' && req.body.balanceText.trim()) {
      card.balanceText = req.body.balanceText.trim();
    }
    if (typeof req.body?.description === 'string' && req.body.description.trim()) {
      card.description = req.body.description.trim();
    }
    if (typeof req.body?.cardNumber === 'string' && req.body.cardNumber.trim()) {
      card.cardNumber = req.body.cardNumber.trim();
    }
    if (typeof req.body?.expiry === 'string' && req.body.expiry.trim()) {
      card.expiry = req.body.expiry.trim();
    }
    if (typeof req.body?.cvv === 'string' && req.body.cvv.trim()) {
      card.cvv = req.body.cvv.trim();
    }
    if (typeof req.body?.holderName === 'string' && req.body.holderName.trim()) {
      card.holderName = req.body.holderName.trim().toUpperCase();
    }
    if (typeof req.body?.theme === 'string' && ['obsidian', 'amethyst', 'midnight', 'onyx'].includes(req.body.theme)) {
      card.theme = req.body.theme as CardTheme;
    }
    if (typeof req.body?.soldOut === 'boolean') {
      card.soldOut = req.body.soldOut;
    }

    saveStore(store);
    res.json({
      card: {
        ...toPublicCard(card),
        cardNumber: card.cardNumber,
        expiry: card.expiry,
        cvv: card.cvv,
      },
    });
  });

  app.delete('/api/admin/cards/:id', requireAdmin, (req: Request, res: Response) => {
    const idx = store.cards.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Card not found.' });
      return;
    }
    store.cards.splice(idx, 1);
    saveStore(store);
    res.json({ deleted: true });
  });

  app.get('/api/admin/orders', requireAdmin, (_req: Request, res: Response) => {
    const sorted = [...store.orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json({ orders: sorted });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req: Request, res: Response) => {
    const status = req.body?.status;
    if (status !== 'approved' && status !== 'rejected' && status !== 'pending') {
      res.status(400).json({ error: 'Status must be approved, rejected, or pending.' });
      return;
    }
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Payment request not found.' });
      return;
    }

    order.status = status;
    order.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ order });
  });

  app.put('/api/admin/qr', requireAdmin, (req: Request, res: Response) => {
    const qrCodeDataUrl = req.body?.qrCodeDataUrl;
    const qrLabel = String(req.body?.qrLabel ?? store.settings.qrLabel).trim().slice(0, 80);

    if (qrCodeDataUrl !== null && qrCodeDataUrl !== undefined && !isValidQrDataUrl(qrCodeDataUrl)) {
      res.status(400).json({ error: 'QR image must be a valid PNG, JPG, or WEBP file under 2 MB.' });
      return;
    }

    if (qrCodeDataUrl !== undefined) {
      store.settings.qrCodeDataUrl = qrCodeDataUrl;
    }
    if (qrLabel) {
      store.settings.qrLabel = qrLabel;
    }
    saveStore(store);
    res.json({
      qrCodeDataUrl: store.settings.qrCodeDataUrl,
      qrLabel: store.settings.qrLabel,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.info(`Vespera Vault server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Vespera Vault server:', err);
  process.exit(1);
});