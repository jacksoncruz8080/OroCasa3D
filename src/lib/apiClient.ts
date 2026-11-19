import type { AvatarPosition, Library, LibraryVisibility, Product, ProfessionalType, UserProfile } from '../types/index.ts';

const TOKEN_STORAGE_KEY = 'oro_casa_session_token';

export function getStoredSessionToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredSessionToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredSessionToken();
  const headers = new Headers(options.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (options.body && !headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.error || `Erro HTTP ${response.status}`) as Error & {
      status?: number;
      code?: string;
    };
    error.status = response.status;
    error.code = data?.code;
    throw error;
  }
  return data as T;
}

export const apiClient = {
  // Auth
  async getMe(): Promise<{ user: UserProfile | null }> {
    return apiRequest('/api/auth/me');
  },

  async updateMe(updates: {
    name?: string;
    phone?: string;
    professionalType?: ProfessionalType;
    company?: string;
    caurcau?: string;
    city?: string;
    state?: string;
    photoUrl?: string;
    photoPosition?: AvatarPosition | null;
  }): Promise<{ success: boolean; user: UserProfile }> {
    return apiRequest('/api/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  async getGoogleAuthStatus(): Promise<{ configured: boolean; callbackUrl: string }> {
    const origin = encodeURIComponent(window.location.origin);
    return apiRequest(`/api/auth/google/status?origin=${origin}`);
  },

  async getGoogleAuthUrl(): Promise<{ configured: boolean; callbackUrl: string; url?: string; message?: string }> {
    const origin = encodeURIComponent(window.location.origin);
    return apiRequest(`/api/auth/google/url?origin=${origin}`);
  },

  async completeOnboarding(payload: {
    onboardingToken?: string;
    name: string;
    email: string;
    photoUrl?: string;
    professionalType: ProfessionalType;
    phone?: string;
    company?: string;
  }): Promise<{ success: boolean; token: string; user: UserProfile }> {
    const res = await apiRequest<{ success: boolean; token: string; user: UserProfile }>('/api/auth/complete-onboarding', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.token) setStoredSessionToken(res.token);
    return res;
  },

  async registerWithEmail(payload: {
    name: string;
    email: string;
    password: string;
    professionalType: ProfessionalType;
    phone?: string;
    company?: string;
  }): Promise<{ success: boolean; token: string; user: UserProfile }> {
    const res = await apiRequest<{ success: boolean; token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.token) setStoredSessionToken(res.token);
    return res;
  },

  async loginWithEmail(email: string, password: string): Promise<{ success: boolean; token: string; user: UserProfile }> {
    const res = await apiRequest<{ success: boolean; token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.token) setStoredSessionToken(res.token);
    return res;
  },

  async requestPasswordReset(email: string): Promise<{ success: boolean; message: string }> {
    return apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(payload: {
    token?: string;
    email?: string;
    code?: string;
    newPassword: string;
  }): Promise<{ success: boolean; token?: string; user?: UserProfile; message: string }> {
    const res = await apiRequest<{ success: boolean; token?: string; user?: UserProfile; message: string }>(
      '/api/auth/reset-password',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    if (res.token) setStoredSessionToken(res.token);
    return res;
  },

  async logout(): Promise<void> {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setStoredSessionToken(null);
  },

  // Products
  async getProducts(): Promise<{ products: Product[] }> {
    return apiRequest('/api/products');
  },

  async getProductsPaginated(params: {
    page?: number;
    limit?: number;
    q?: string;
    category?: string;
    environment?: string;
    style?: string;
    manufacturerId?: string;
    onlyInStock?: boolean;
    sort?: 'featured' | 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc';
  }): Promise<{
    products: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    categoryCounts: Record<string, number>;
    totalPublished: number;
  }> {
    const search = new URLSearchParams();
    search.set('page', String(params.page || 1));
    search.set('limit', String(params.limit || 12));
    if (params.q?.trim()) search.set('q', params.q.trim());
    if (params.category && params.category !== 'all') search.set('category', params.category);
    if (params.environment && params.environment !== 'all') search.set('environment', params.environment);
    if (params.style && params.style !== 'all') search.set('style', params.style);
    if (params.manufacturerId && params.manufacturerId !== 'all') search.set('manufacturerId', params.manufacturerId);
    if (params.onlyInStock) search.set('onlyInStock', 'true');
    if (params.sort) search.set('sort', params.sort);
    return apiRequest(`/api/products?${search.toString()}`);
  },

  async createProduct(product: Omit<Product, 'id' | 'createdAt'>): Promise<{ success: boolean; product: Product }> {
    return apiRequest('/api/products', {
      method: 'POST',
      body: JSON.stringify(product),
    });
  },

  async updateProduct(id: string, updates: Partial<Product>): Promise<{ success: boolean; product: Product }> {
    return apiRequest(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  async deleteProduct(id: string): Promise<{ success: boolean }> {
    return apiRequest(`/api/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async bulkUpdatePrices(percentage: number, categoryId?: string): Promise<{ success: boolean; updated: number }> {
    return apiRequest('/api/products/bulk-price', {
      method: 'POST',
      body: JSON.stringify({ percentage, categoryId }),
    });
  },

  // Libraries
  async getPublicLibraries(params?: {
    q?: string;
    professionalType?: 'all' | ProfessionalType;
    sort?: 'recent' | 'items-desc' | 'name-asc';
    page?: number;
    limit?: number;
  }): Promise<{
    libraries: Library[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const search = new URLSearchParams();
    if (params?.q) search.set('q', params.q);
    if (params?.professionalType && params.professionalType !== 'all') {
      search.set('professionalType', params.professionalType);
    }
    if (params?.sort) search.set('sort', params.sort);
    if (params?.page !== undefined) search.set('page', String(params.page));
    if (params?.limit !== undefined) search.set('limit', String(params.limit));
    const qs = search.toString();
    return apiRequest(`/api/libraries/public${qs ? `?${qs}` : ''}`);
  },

  async getMyLibraries(): Promise<{ libraries: Library[] }> {
    return apiRequest('/api/libraries/mine');
  },

  async getLibraryById(id: string): Promise<{ library: Library }> {
    return apiRequest(`/api/libraries/${encodeURIComponent(id)}`);
  },

  async createLibrary(payload: {
    name: string;
    description: string;
    coverImage: string;
    ownerPhotoUrl?: string | null;
    ownerPhotoPosition?: AvatarPosition | null;
    applyPhotoToProfile?: boolean;
    visibility: LibraryVisibility;
  }): Promise<{ success: boolean; library: Library; user?: UserProfile }> {
    return apiRequest('/api/libraries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateLibrary(
    id: string,
    updates: Partial<{
      name: string;
      description: string;
      coverImage: string;
      ownerPhotoUrl: string | null;
      ownerPhotoPosition: AvatarPosition | null;
      applyPhotoToProfile: boolean;
      visibility: LibraryVisibility;
    }>
  ): Promise<{ success: boolean; library: Library; user?: UserProfile }> {
    return apiRequest(`/api/libraries/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  async deleteLibrary(id: string): Promise<{ success: boolean }> {
    return apiRequest(`/api/libraries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async addProductToLibrary(libraryId: string, productId: string): Promise<{ success: boolean; library: Library }> {
    return apiRequest(`/api/libraries/${encodeURIComponent(libraryId)}/products`, {
      method: 'POST',
      body: JSON.stringify({ productId }),
    });
  },

  async removeProductFromLibrary(libraryId: string, productId: string): Promise<{ success: boolean; library: Library }> {
    return apiRequest(`/api/libraries/${encodeURIComponent(libraryId)}/products/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    });
  },

  async reorderLibraryProducts(libraryId: string, productIds: string[]): Promise<{ success: boolean; library: Library }> {
    return apiRequest(`/api/libraries/${encodeURIComponent(libraryId)}/products/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ productIds }),
    });
  },

  async copyLibrary(
    sourceLibraryId: string,
    payload: {
      mode: 'new' | 'existing';
      targetLibraryId?: string;
      name?: string;
      description?: string;
      visibility?: LibraryVisibility;
    }
  ): Promise<{
    success: boolean;
    mode: 'new' | 'existing';
    addedCount: number;
    skippedCount: number;
    library: Library;
  }> {
    return apiRequest(`/api/libraries/${encodeURIComponent(sourceLibraryId)}/copy`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
