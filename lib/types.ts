export type Role = "customer" | "vendor" | "admin";
export type MenuStatus = "pending" | "approved" | "rejected" | "inactive";
export type OrderStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type Plan = "free" | "premium";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  image: string | null;
  role: Role;
  isBlocked: boolean;
  subscriptionPlan: Plan;
  isPremium: boolean;
  subscriptionExpiresAt: string | null;
  premiumSince: string | null;
  businessName: string;
  restaurantDescription: string;
  restaurantLocation: string;
  restaurantCity: string;
  restaurantImage: string;
  restaurantContact: string;
  restaurantPhone: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface PublicVendor {
  id: string;
  name: string;
  businessName: string;
  ownerName?: string;
  image: string | null;
  location: string;
  city: string;
  description: string;
  contact: string;
  phone: string;
  isPremium: boolean;
  subscriptionPlan: Plan;
  itemCount?: number;
}

export interface AdminVendor {
  id: string;
  name: string;
  email: string;
  image: string | null;
  businessName: string;
  restaurantImage: string;
  restaurantLocation: string;
  restaurantCity: string;
  role: Role;
  subscriptionPlan: Plan;
  isPremium: boolean;
  isBlocked: boolean;
  createdAt: string | null;
  // Optional public-profile aliases so shared UI can render admin vendor records.
  ownerName?: string;
  location?: string;
  city?: string;
  description?: string;
  contact?: string;
  phone?: string;
}

export interface MenuItem {
  id: string;
  vendorId: string;
  itemName: string;
  category: string;
  description: string;
  price: number;
  location: string;
  images: string[];
  image: string;
  status: MenuStatus;
  isAvailable: boolean;
  rejectionReason?: string;
  approvedAt?: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  vendor: PublicVendor | AdminVendor | null;
}

export interface Order {
  id: string;
  itemId: string;
  vendorId: string;
  customerId: string;
  itemName: string;
  itemNameSnapshot: string;
  itemImage: string;
  itemImageSnapshot: string;
  priceSnapshot: number;
  quantity: number;
  totalPrice: number;
  deliveryDate: string;
  deliveryAddress: string;
  message: string;
  status: OrderStatus;
  createdAt: string | null;
  updatedAt: string | null;
  vendor: PublicVendor | null;
  customer: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  } | null;
}

export interface Transaction {
  id: string;
  vendorId: string;
  vendorName: string;
  vendorEmail: string;
  plan: Plan;
  amount: number;
  currency: string;
  stripeSessionId: string;
  stripePaymentIntentId: string;
  priceId: string;
  status: string;
  paymentStatus: string;
  createdAt: string | null;
  verifiedAt: string | null;
}

export interface CheckoutSessionResponse {
  sessionId: string;
  url: string;
  mode: string;
  amount: number;
  currency: string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface OrderStats {
  total: number;
  pending: number;
  accepted: number;
  rejected: number;
  cancelled: number;
  totalValue: number;
}

export interface MenuStats {
  total: number;
  active: number;
  pending: number;
  approved: number;
  rejected: number;
  inactive: number;
}

export interface RestaurantProfile extends PublicVendor {
  ownerName: string;
  email: string;
  restaurantImage: string;
  restaurantLocation: string;
  restaurantCity: string;
  restaurantDescription: string;
  restaurantContact: string;
  restaurantPhone: string;
  createdAt: string | null;
  updatedAt: string | null;
}
