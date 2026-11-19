export type UserRole = 'guest' | 'architect' | 'sales' | 'admin';
export type ProfessionalType = 'architect' | 'seller';
export type SystemRole = 'user' | 'admin';
export type LibraryVisibility = 'public' | 'private';

export interface AvatarPosition {
  x: number; // 0-100
  y: number; // 0-100
  scale: number; // 1-2.5
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  professionalType?: ProfessionalType;
  systemRole?: SystemRole;
  company?: string;
  caurcau?: string; // CAU / CREA for Brazilian architects
  instagram?: string;
  city?: string;
  state?: string;
  specialty?: string;
  rtBankDetails?: string;
  status: 'active' | 'pending_approval' | 'blocked';
  createdAt: string;
  avatarUrl?: string;
  avatarPosition?: AvatarPosition;
}

export interface LibraryOwnerSummary {
  id: string;
  name: string;
  photoUrl?: string;
  photoPosition?: AvatarPosition;
  professionalType: ProfessionalType;
  company?: string;
}

export interface LibraryProductEntry {
  id: string;
  libraryId: string;
  productId: string;
  position: number;
  addedAt: string;
  product?: Product;
}

export interface Library {
  id: string;
  userId: string;
  name: string;
  description: string;
  coverImage: string;
  ownerPhotoUrl?: string | null;
  ownerPhotoPosition?: AvatarPosition;
  visibility: LibraryVisibility;
  createdAt: string;
  updatedAt: string;
  productCount: number;
  previewImages?: string[];
  owner?: LibraryOwnerSummary;
  items?: LibraryProductEntry[];
}

export type ProductCategory = 
  | 'sofas-poltronas' 
  | 'mesas-cadeiras' 
  | 'aparadores-complementos' 
  | 'mobiliario-externo';

export interface CategoryInfo {
  id: ProductCategory;
  name: string;
  subtitle: string;
  description: string;
  image: string;
}

export interface Manufacturer {
  id: string;
  name: string;
  country: string;
  city: string;
  description: string;
  badge: string;
}

export interface OperationalSettings {
  defaultRtPercentage: number;
  maxSalesDiscount: number;
  companyAddress: string;
  companyCnpj: string;
  showroomPhone: string;
  showroomEmail: string;
  bankDetails: string;
}

export interface ProductDimensions {
  widthCm: number;
  heightCm: number;
  depthCm: number;
  seatHeightCm?: number;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  category: ProductCategory;
  manufacturerId: string;
  designer?: string;
  shortDescription: string;
  fullDescription: string;
  dimensions: ProductDimensions;
  materials: string[];
  finishes: string[];
  images: string[];
  price: number; // In BRL, displayed only to authenticated professionals
  sketchUpFileName?: string;
  sketchUpFileSize?: string;
  sketchUpUrl?: string;
  // Campos do Visualizador 3D
  model_3d_url?: string;
  model_3d_format?: 'glb' | 'gltf' | 'procedural';
  model_3d_preview?: string;
  model_3d_status?: 'ready' | 'processing' | 'none';
  environment: 'living' | 'dining' | 'bedroom' | 'outdoor' | 'office';
  style: 'contemporary' | 'minimalist' | 'classic-modern' | 'organic';
  inStock: boolean;
  leadTimeWeeks: number;
  featured?: boolean;
  published: boolean;
  createdAt: string;
}

export interface ProjectRoomItem {
  id: string;
  productId: string;
  quantity: number;
  finishSelected?: string;
  notes?: string;
}

export interface ProjectRoom {
  id: string;
  name: string; // e.g. "Sala de Estar", "Varanda Gourmet"
  items: ProjectRoomItem[];
}

export interface Project {
  id: string;
  name: string;
  clientName: string;
  architectId: string;
  architectName: string;
  description: string;
  rooms: ProjectRoom[];
  createdAt: string;
  updatedAt: string;
}

export type QuoteStatus = 'draft' | 'sent' | 'negotiation' | 'approved' | 'rejected';

export interface QuoteItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  discountPercentage: number;
  finishSelected?: string;
  roomName?: string;
  notes?: string;
}

export interface Quote {
  id: string;
  code: string; // e.g. "ORC-2026-0042"
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  projectId?: string;
  projectName?: string;
  architectId: string;
  architectName: string;
  salesPersonName?: string;
  items: QuoteItem[];
  subtotal: number;
  totalDiscount: number;
  grandTotal: number;
  notes: string;
  validUntil: string;
  status: QuoteStatus;
  createdAt: string;
  updatedAt: string;
}
