// Global variables injected by the environment
declare global {
  var __firebase_config: string;
  var __app_id: string;
  var __initial_auth_token: string | undefined;
}

export interface SetMenuItem {
  id: number;
  name: string;
  price: number;
  canSpicy: boolean;
  spicyCost: number;
  desc: string;
}

export interface AddonItem {
  id: string;
  name: string;
  price: number;
}

export interface AlaCarteItem {
  id: string;
  name: string;
  price: number;
}

export interface SelectedSetOption {
  spicy: boolean;
  addon: string | null;
  qty: number;
}

export interface OrderData {
  id?: string;
  userName: string;
  sets?: Record<string, SelectedSetOption>;
  alaCarte?: Record<string, number>;
  totalAmount: number;
  setSummary?: string;
  alaCarteSummary?: string;
  timestamp?: any;
  userId: string;
}

export interface PivotStats {
  totalMoney: number;
  itemCounts: Record<string, number>;
}