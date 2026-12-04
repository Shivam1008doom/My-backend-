export type CardNetwork = 'VISA' | 'MASTERCARD';
export type CardTheme = 'obsidian' | 'amethyst' | 'midnight' | 'onyx';
export type OrderStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  id: string;
  fullName: string;
  username: string;
  email: string;
}

export interface MarketplaceCard {
  id: string;
  title: string;
  network: CardNetwork;
  tier: string;
  priceInr: number;
  balanceText: string;
  description: string;
  maskedNumber: string;
  last4: string;
  holderName: string;
  theme: CardTheme;
  soldOut: boolean;
  createdAt: string;
}

export interface AdminCard extends MarketplaceCard {
  cardNumber: string;
  expiry: string;
  cvv: string;
}

export interface UnlockedCardDetails {
  cardNumber: string;
  expiry: string;
  cvv: string;
  holderName: string;
}

export interface OrderRecord {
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
  cardDetails?: UnlockedCardDetails | null;
}

export interface QrSettings {
  qrCodeDataUrl: string | null;
  qrLabel: string;
}

export interface AdminStatusResponse {
  configured: boolean;
  source: 'env' | 'claimed' | 'unclaimed';
}
