import {
  Utensils,
  ShoppingBag,
  Car,
  Film,
  HeartPulse,
  GraduationCap,
  Zap,
  Plane,
  Repeat,
  Sparkles,
  TrendingUp,
  Layers,
  User,
  Briefcase,
  Laptop,
  Globe,
  Wallet,
  CreditCard,
  Landmark,
  PiggyBank,
  Smartphone,
  Banknote,
  Coffee,
  Home,
  Shield,
  Music,
  Gift,
  Dumbbell,
} from 'lucide-react';

export const CATEGORY_ICON_MAP = {
  Utensils,
  ShoppingBag,
  Car,
  Film,
  HeartPulse,
  GraduationCap,
  Zap,
  Plane,
  Repeat,
  Sparkles,
  TrendingUp,
  Layers,
  Coffee,
  Home,
  Shield,
  Music,
  Gift,
  Dumbbell,
};

export const WORKSPACE_ICON_MAP = {
  User,
  Briefcase,
  Laptop,
  GraduationCap,
  Plane,
  Globe,
  Sparkles,
};

export const WALLET_ICON_MAP = {
  Cash: Banknote,
  'Bank Account': Landmark,
  'Savings Account': PiggyBank,
  'Credit Card': CreditCard,
  'Debit Card': CreditCard,
  'Digital Wallet': Smartphone,
  'Custom Wallet': Wallet,
};

export function getCategoryIcon(name) {
  return CATEGORY_ICON_MAP[name] || Layers;
}

export function getWorkspaceIcon(name) {
  return WORKSPACE_ICON_MAP[name] || Briefcase;
}

export function getWalletIcon(type) {
  return WALLET_ICON_MAP[type] || Wallet;
}
