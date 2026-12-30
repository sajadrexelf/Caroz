import type {
  UserRole,
  VehicleCategory,
  VehicleStatus,
  VerificationStatus,
} from '../utils/format.ts';

export interface VehicleImage {
  id: number;
  vehicleId: number;
  url: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface VehicleItem {
  id: number;
  dealershipId: number;
  brand: string;
  model: string;
  trim: string;
  category: VehicleCategory;
  year: number;
  mileage: number;
  color: string;
  bodyCondition: string;
  price: number | null;
  priceNegotiable: boolean;
  description: string;
  status: VehicleStatus;
  isFeatured?: boolean;
  createdAt: string;
  updatedAt: string;
  images: VehicleImage[];
  dealershipName?: string;
  dealershipManagerName?: string;
  dealershipCity?: string;
  dealershipAddress?: string;
  dealershipPhone?: string;
  dealershipLogoUrl?: string;
  dealershipVerificationStatus?: VerificationStatus;
}

export interface DealershipProfile {
  id: number;
  ownerId?: number;
  name: string;
  managerName: string;
  phone: string;
  city: string;
  address: string;
  logoUrl: string;
  description: string;
  verificationStatus: VerificationStatus;
  activeVehicleCount?: number;
  vehicleCount?: number;
  ownerEmail?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
  dealershipName?: string | null;
}

export interface SearchFacets {
  brands: string[];
  modelsByBrand: Record<string, string[]>;
  years: number[];
  cities: string[];
  bodyConditions: string[];
}

export interface PublicStats {
  activeVehicles: number;
  verifiedDealerships: number;
  categories: Record<VehicleCategory, number>;
}

export interface PublicSettings {
  site_name: string;
  support_phone: string;
  support_email: string;
  office_address: string;
}

export interface AdminActivityItem {
  id: number;
  action: string;
  targetType: string;
  targetId: number | null;
  details: string;
  createdAt: string;
  adminEmail?: string | null;
}

export interface InquiryItem {
  id: number;
  vehicleId: number | null;
  dealershipId: number | null;
  senderName: string;
  senderPhone: string;
  senderDealership: string;
  message: string;
  createdAt: string;
  dealershipName?: string | null;
  vehicleLabel?: string | null;
}
