import { Product, ProductCategory, ProductDimensions, Quote, QuoteItem, UserProfile } from '../types/index.ts';

/**
 * Calculates subtotal, discount amount, and net total for a quote item.
 */
export function calculateItemTotal(quantity: number, unitPrice: number, discountPercentage: number = 0): {
  subtotal: number;
  discountAmount: number;
  netTotal: number;
} {
  const safeQty = Math.max(0, quantity);
  const safePrice = Math.max(0, unitPrice);
  const safeDiscount = Math.min(100, Math.max(0, discountPercentage));

  const subtotal = safeQty * safePrice;
  const discountAmount = (subtotal * safeDiscount) / 100;
  const netTotal = subtotal - discountAmount;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discountAmount: Math.round(discountAmount * 100) / 100,
    netTotal: Math.round(netTotal * 100) / 100,
  };
}

/**
 * Calculates aggregate totals for an entire quotation list.
 */
export function calculateQuoteAggregate(items: QuoteItem[]): {
  subtotal: number;
  totalDiscount: number;
  grandTotal: number;
  totalPieces: number;
} {
  let subtotal = 0;
  let totalDiscount = 0;
  let grandTotal = 0;
  let totalPieces = 0;

  for (const item of items) {
    const itemCalc = calculateItemTotal(item.quantity, item.unitPrice, item.discountPercentage);
    subtotal += itemCalc.subtotal;
    totalDiscount += itemCalc.discountAmount;
    grandTotal += itemCalc.netTotal;
    totalPieces += Math.max(0, item.quantity);
  }

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    totalDiscount: Math.round(totalDiscount * 100) / 100,
    grandTotal: Math.round(grandTotal * 100) / 100,
    totalPieces,
  };
}

/**
 * Format value to Brazilian Real (R$) currency without awkward spacing.
 */
export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Format physical dimensions into standard architectural notation: L × A × P cm.
 */
export function formatDimensions(dim: ProductDimensions): string {
  const base = `${dim.widthCm} × ${dim.heightCm} × ${dim.depthCm} cm`;
  if (dim.seatHeightCm) {
    return `${base} (Assento: ${dim.seatHeightCm} cm)`;
  }
  return base;
}

/**
 * Enforces the maximum 4 products comparison constraint.
 */
export function canAddProductToCompare(currentIds: string[], newId: string, maxItems: number = 4): {
  canAdd: boolean;
  reason?: string;
} {
  if (currentIds.includes(newId)) {
    return { canAdd: false, reason: 'Produto já está na lista de comparação.' };
  }
  if (currentIds.length >= maxItems) {
    return { canAdd: false, reason: `Máximo de ${maxItems} produtos para comparação simultânea.` };
  }
  return { canAdd: true };
}

/**
 * Filter product list based on criteria.
 */
export interface ProductFilters {
  searchQuery?: string;
  category?: ProductCategory | 'all';
  environment?: string;
  style?: string;
  manufacturerId?: string;
  onlyInStock?: boolean;
}

export function filterProducts(products: Product[], filters: ProductFilters): Product[] {
  return products.filter((product) => {
    // Check if published
    if (!product.published) return false;

    // Search query
    if (filters.searchQuery && filters.searchQuery.trim() !== '') {
      const q = filters.searchQuery.toLowerCase().trim();
      const matchName = product.name.toLowerCase().includes(q);
      const matchCode = product.code.toLowerCase().includes(q);
      const matchDesc = product.shortDescription.toLowerCase().includes(q);
      const matchMat = product.materials.some(m => m.toLowerCase().includes(q));
      if (!matchName && !matchCode && !matchDesc && !matchMat) {
        return false;
      }
    }

    // Category
    if (filters.category && filters.category !== 'all') {
      if (product.category !== filters.category) return false;
    }

    // Environment
    if (filters.environment && filters.environment !== 'all') {
      if (product.environment !== filters.environment) return false;
    }

    // Style
    if (filters.style && filters.style !== 'all') {
      if (product.style !== filters.style) return false;
    }

    // Manufacturer
    if (filters.manufacturerId && filters.manufacturerId !== 'all') {
      if (product.manufacturerId !== filters.manufacturerId) return false;
    }

    // In Stock
    if (filters.onlyInStock && !product.inStock) {
      return false;
    }

    return true;
  });
}

/**
 * Generates an architectural proposal reference code.
 */
export function generateProposalCode(sequence: number): string {
  const currentYear = new Date().getFullYear();
  const padded = String(sequence).padStart(4, '0');
  return `ORO-${currentYear}-${padded}`;
}

/**
  * Applies a percentage adjustment to a product price (e.g. +5% or -10%),
  * rounding to the nearest integer for luxury furniture pricing cleanliness.
  */
export function applyPriceAdjustment(currentPrice: number, percentageChange: number): number {
  if (currentPrice < 0) return 0;
  const factor = 1 + percentageChange / 100;
  const newPrice = Math.max(0, currentPrice * factor);
  return Math.round(newPrice);
}

/**
 * Filter products for admin management (includes unpublished products).
 */
export function filterAdminProducts(
  products: Product[],
  filters: {
    query?: string;
    category?: string;
    manufacturerId?: string;
    status?: 'all' | 'published' | 'hidden' | 'inStock';
  }
): Product[] {
  return products.filter((p) => {
    if (filters.query && filters.query.trim()) {
      const q = filters.query.toLowerCase().trim();
      const matchName = p.name.toLowerCase().includes(q);
      const matchCode = p.code.toLowerCase().includes(q);
      const matchMaterials = p.materials.some((m) => m.toLowerCase().includes(q));
      if (!matchName && !matchCode && !matchMaterials) return false;
    }

    if (filters.category && filters.category !== 'all') {
      if (p.category !== filters.category) return false;
    }

    if (filters.manufacturerId && filters.manufacturerId !== 'all') {
      if (p.manufacturerId !== filters.manufacturerId) return false;
    }

    if (filters.status && filters.status !== 'all') {
      if (filters.status === 'published' && !p.published) return false;
      if (filters.status === 'hidden' && p.published) return false;
      if (filters.status === 'inStock' && !p.inStock) return false;
    }

    return true;
  });
}

/**
 * Filter users for admin governance.
 */
export function filterAdminUsers(
  users: UserProfile[],
  filters: {
    query?: string;
    role?: string;
    status?: string;
  }
): UserProfile[] {
  return users.filter((u) => {
    if (filters.query && filters.query.trim()) {
      const q = filters.query.toLowerCase().trim();
      const matchName = u.name.toLowerCase().includes(q);
      const matchEmail = u.email.toLowerCase().includes(q);
      const matchCompany = u.company?.toLowerCase().includes(q);
      const matchCau = u.caurcau?.toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchCompany && !matchCau) return false;
    }

    if (filters.role && filters.role !== 'all') {
      if (u.role !== filters.role) return false;
    }

    if (filters.status && filters.status !== 'all') {
      if (u.status !== filters.status) return false;
    }

    return true;
  });
}

/**
 * Computes consolidated KPIs for the administration dashboard.
 */
export function calculateAdminKpis(products: Product[], users: UserProfile[], quotes: Quote[]) {
  const totalProducts = products.length;
  const activeProducts = products.filter((p) => p.published).length;
  const totalUsers = users.length;
  const pendingApprovals = users.filter((u) => u.status === 'pending_approval').length;
  const totalQuotes = quotes.length;
  const pipelineValue = quotes.reduce((acc, q) => acc + q.grandTotal, 0);
  const averageTicket = totalQuotes > 0 ? pipelineValue / totalQuotes : 0;

  return {
    totalProducts,
    activeProducts,
    totalUsers,
    pendingApprovals,
    totalQuotes,
    pipelineValue,
    averageTicket: Math.round(averageTicket * 100) / 100,
  };
}
