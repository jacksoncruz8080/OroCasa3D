import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  AvatarPosition,
  Product,
  CategoryInfo,
  Manufacturer,
  Project,
  Quote,
  UserProfile,
  UserRole,
  QuoteStatus,
  OperationalSettings,
  Library,
  LibraryVisibility,
  ProfessionalType,
} from '../types/index.ts';
import {
  INITIAL_CATEGORIES,
  INITIAL_MANUFACTURERS,
  INITIAL_PRODUCTS,
  INITIAL_PROJECTS,
  INITIAL_QUOTES,
  INITIAL_USERS,
} from '../data/mockData.ts';
import { calculateQuoteAggregate, generateProposalCode } from '../utils/calculations.ts';
import { apiClient, getStoredSessionToken } from '../lib/apiClient.ts';

export type CurrentView =
  | 'home'
  | 'catalog'
  | 'product-detail'
  | 'libraries'
  | 'library-detail'
  | 'my-account'
  | 'about'
  | 'contact'
  | 'login'
  | 'register-architect'
  | 'portal-dashboard'
  | 'portal-catalog'
  | 'portal-comparator'
  | 'portal-favorites'
  | 'portal-projects'
  | 'portal-project-detail'
  | 'portal-quotes'
  | 'portal-quote-detail'
  | 'admin-dashboard'
  | 'admin-products'
  | 'admin-users'
  | 'admin-quotes'
  | 'admin-converter';

export interface PendingGoogleOnboarding {
  onboardingToken?: string;
  name: string;
  email: string;
  photoUrl?: string;
}

interface AppContextType {
  // Navigation
  currentView: CurrentView;
  setCurrentView: (view: CurrentView) => void;
  selectedProductId: string | null;
  setSelectedProductId: (id: string | null) => void;
  selectedProjectId: string | null;
  setSelectedProjectId: (id: string | null) => void;
  selectedQuoteId: string | null;
  setSelectedQuoteId: (id: string | null) => void;
  selectedLibraryId: string | null;
  selectedLibraryPreviewAsGuest: boolean;
  setSelectedLibraryPreviewAsGuest: (v: boolean) => void;
  navigateToProduct: (id: string) => void;
  navigateToProject: (id: string) => void;
  navigateToQuote: (id: string) => void;
  navigateToLibrary: (id: string, previewAsGuest?: boolean) => void;

  // Authentication & Users
  currentUser: UserProfile | null;
  setCurrentUser: (user: UserProfile | null) => void;
  users: UserProfile[];
  isAuthLoading: boolean;
  pendingGoogleOnboarding: PendingGoogleOnboarding | null;
  setPendingGoogleOnboarding: (data: PendingGoogleOnboarding | null) => void;
  pendingResetToken: string | null;
  clearPendingResetToken: () => void;
  googleOAuthConfigured: boolean;
  googleCallbackUrl: string;
  loginWithGoogle: () => Promise<void>;
  completeGoogleOnboarding: (payload: {
    onboardingToken?: string;
    name: string;
    email: string;
    photoUrl?: string;
    professionalType: ProfessionalType;
    phone?: string;
    company?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  registerWithCredentials: (payload: {
    name: string;
    email: string;
    password: string;
    professionalType: ProfessionalType;
    phone?: string;
    company?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  loginWithCredentials: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; message?: string; error?: string }>;
  resetPassword: (payload: {
    token?: string;
    email?: string;
    code?: string;
    newPassword: string;
  }) => Promise<{ success: boolean; message?: string; error?: string }>;
  logout: () => Promise<void>;
  updateCurrentUser: (updates: Partial<UserProfile>) => Promise<void>;
  registerArchitect: (data: Omit<UserProfile, 'id' | 'role' | 'status' | 'createdAt'>) => void;
  approveUser: (userId: string) => void;
  blockUser: (userId: string) => void;
  createUser: (userData: Omit<UserProfile, 'id' | 'createdAt'>) => void;
  updateUserRole: (userId: string, role: UserRole) => void;

  // Products & Pricing
  products: Product[];
  categories: CategoryInfo[];
  manufacturers: Manufacturer[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => Promise<void>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  togglePublishProduct: (id: string) => Promise<void>;
  bulkUpdatePrices: (percentage: number, categoryId?: string) => Promise<void>;

  // Personal & Public Libraries
  publicLibraries: Library[];
  myLibraries: Library[];
  isLibrariesLoading: boolean;
  refreshPublicLibraries: (params?: {
    q?: string;
    professionalType?: 'all' | ProfessionalType;
    sort?: 'recent' | 'items-desc' | 'name-asc';
    page?: number;
    limit?: number;
  }) => Promise<void>;
  refreshMyLibraries: () => Promise<void>;
  createLibrary: (payload: {
    name: string;
    description: string;
    coverImage: string;
    ownerPhotoUrl?: string | null;
    ownerPhotoPosition?: AvatarPosition | null;
    applyPhotoToProfile?: boolean;
    visibility: LibraryVisibility;
  }) => Promise<Library | null>;
  updateLibrary: (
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
  ) => Promise<Library | null>;
  deleteLibrary: (id: string) => Promise<boolean>;
  copyLibrary: (
    sourceLibraryId: string,
    payload: {
      mode: 'new' | 'existing';
      targetLibraryId?: string;
      name?: string;
      description?: string;
      visibility?: LibraryVisibility;
    }
  ) => Promise<{ library: Library; addedCount: number; skippedCount: number } | null>;
  addProductToLibrary: (libraryId: string, productId: string) => Promise<Library | null>;
  removeProductFromLibrary: (libraryId: string, productId: string) => Promise<Library | null>;
  reorderLibraryProducts: (libraryId: string, productIds: string[]) => Promise<Library | null>;
  addToLibraryModalProductId: string | null;
  openAddToLibraryModal: (productId: string) => void;
  closeAddToLibraryModal: () => void;

  // Taxonomies & Partners
  addCategory: (cat: CategoryInfo) => void;
  updateCategory: (id: string, updates: Partial<CategoryInfo>) => void;
  deleteCategory: (id: string) => void;
  addManufacturer: (m: Manufacturer) => void;
  updateManufacturer: (id: string, updates: Partial<Manufacturer>) => void;
  deleteManufacturer: (id: string) => void;

  // Operational Settings & Policies
  operationalSettings: OperationalSettings;
  updateOperationalSettings: (updates: Partial<OperationalSettings>) => void;

  // Favorites
  favorites: string[];
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;

  // Comparator
  comparatorIds: string[];
  addToComparator: (productId: string) => { success: boolean; message: string };
  removeFromComparator: (productId: string) => void;
  toggleComparator: (productId: string) => void;
  clearComparator: () => void;

  // Projects
  projects: Project[];
  addProject: (data: { name: string; clientName: string; description: string; rooms: string[] }) => Project;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  addProductToProjectRoom: (projectId: string, roomId: string, productId: string, finishSelected?: string, notes?: string) => void;
  removeProductFromProjectRoom: (projectId: string, roomId: string, itemId: string) => void;
  addRoomToProject: (projectId: string, roomName: string) => void;
  deleteRoomFromProject: (projectId: string, roomId: string) => void;
  generateQuoteFromProject: (projectId: string) => Quote;

  // Quotes (Orçamentos)
  quotes: Quote[];
  createQuote: (quoteData: Omit<Quote, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'subtotal' | 'totalDiscount' | 'grandTotal'>) => Quote;
  updateQuote: (id: string, updates: Partial<Quote>) => void;
  updateQuoteStatus: (id: string, status: QuoteStatus) => void;
  duplicateQuote: (id: string) => Quote;
  deleteQuote: (id: string) => void;

  // UI Toast notification
  toastMessage: string | null;
  showToast: (msg: string) => void;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Navigation states
  const [currentView, setCurrentView] = useState<CurrentView>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('resetToken')) return 'login';
      if (params.get('library')) return 'library-detail';
    } catch {
      // ignore
    }
    return 'home';
  });
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [selectedLibraryId, setSelectedLibraryId] = useState<string | null>(() => {
    try {
      return new URLSearchParams(window.location.search).get('library');
    } catch {
      return null;
    }
  });
  const [selectedLibraryPreviewAsGuest, setSelectedLibraryPreviewAsGuest] = useState(false);

  // Entities states
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [categories, setCategories] = useState<CategoryInfo[]>(() => {
    const saved = localStorage.getItem('oro_casa_categories');
    return saved ? JSON.parse(saved) : INITIAL_CATEGORIES;
  });
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>(() => {
    const saved = localStorage.getItem('oro_casa_manufacturers');
    return saved ? JSON.parse(saved) : INITIAL_MANUFACTURERS;
  });

  const [operationalSettings, setOperationalSettings] = useState<OperationalSettings>(() => {
    const defaultSettings: OperationalSettings = {
      defaultRtPercentage: 10,
      maxSalesDiscount: 15,
      companyAddress: 'Av. São Sebastião, 2271 - Popular, Cuiabá - MT, 78045-400',
      companyCnpj: '48.912.340/0001-85',
      showroomPhone: '(65) 99911-6685',
      showroomEmail: 'atendimento@orocasa.com.br',
      bankDetails: 'Banco Itaú Personnalité · Agência: 0842 · C/C: 19840-2 · Chave PIX: financeiro@orocasa.com.br',
    };
    const saved = localStorage.getItem('oro_casa_settings');
    if (!saved) return defaultSettings;
    try {
      const parsed = JSON.parse(saved);
      const isLegacyAddress = typeof parsed.companyAddress === 'string' && parsed.companyAddress.includes('Gabriel Monteiro');
      const isLegacyPhone = typeof parsed.showroomPhone === 'string' && parsed.showroomPhone.includes('3088');
      return {
        ...defaultSettings,
        ...parsed,
        companyAddress: isLegacyAddress ? defaultSettings.companyAddress : parsed.companyAddress,
        showroomPhone: isLegacyPhone ? defaultSettings.showroomPhone : parsed.showroomPhone,
      };
    } catch {
      return defaultSettings;
    }
  });

  const [users, setUsers] = useState<UserProfile[]>(() => {
    const saved = localStorage.getItem('oro_casa_users');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [pendingGoogleOnboarding, setPendingGoogleOnboarding] = useState<PendingGoogleOnboarding | null>(null);
  const [pendingResetToken, setPendingResetToken] = useState<string | null>(() => {
    try {
      return new URLSearchParams(window.location.search).get('resetToken');
    } catch {
      return null;
    }
  });
  const [googleOAuthConfigured, setGoogleOAuthConfigured] = useState<boolean>(false);
  const [googleCallbackUrl, setGoogleCallbackUrl] = useState<string>('');

  // Libraries state
  const [publicLibraries, setPublicLibraries] = useState<Library[]>([]);
  const [myLibraries, setMyLibraries] = useState<Library[]>([]);
  const [isLibrariesLoading, setIsLibrariesLoading] = useState<boolean>(false);
  const [addToLibraryModalProductId, setAddToLibraryModalProductId] = useState<string | null>(null);
  const [pendingLibraryProductId, setPendingLibraryProductId] = useState<string | null>(null);

  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('oro_casa_favorites');
    return saved ? JSON.parse(saved) : ['prod-sofa-verona', 'prod-poltrona-milano'];
  });

  const [comparatorIds, setComparatorIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('oro_casa_comparator');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [projects, setProjects] = useState<Project[]>(() => {
    const saved = localStorage.getItem('oro_casa_projects');
    return saved ? JSON.parse(saved) : INITIAL_PROJECTS;
  });

  const [quotes, setQuotes] = useState<Quote[]>(() => {
    const saved = localStorage.getItem('oro_casa_quotes');
    return saved ? JSON.parse(saved) : INITIAL_QUOTES;
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(false);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastMessage(null);
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 4200);
  }, []);

  const refreshProducts = useCallback(async () => {
    try {
      const res = await apiClient.getProducts();
      if (Array.isArray(res.products)) {
        setProducts(res.products);
      }
    } catch {
      // keep fallback products if backend unreachable
    }
  }, []);

  const refreshPublicLibraries = useCallback(
    async (params?: {
      q?: string;
      professionalType?: 'all' | ProfessionalType;
      sort?: 'recent' | 'items-desc' | 'name-asc';
      page?: number;
      limit?: number;
    }) => {
      setIsLibrariesLoading(true);
      try {
        const res = await apiClient.getPublicLibraries(params ?? { page: 1, limit: 6 });
        setPublicLibraries(res.libraries || []);
      } catch {
        // ignore
      } finally {
        setIsLibrariesLoading(false);
      }
    },
    []
  );

  const refreshMyLibraries = useCallback(async () => {
    if (!getStoredSessionToken() && !currentUser) {
      setMyLibraries([]);
      return;
    }
    try {
      const res = await apiClient.getMyLibraries();
      setMyLibraries(res.libraries || []);
    } catch {
      setMyLibraries([]);
    }
  }, [currentUser]);

  // Hydrate auth session, Google OAuth status, products, and public libraries on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [meRes, statusRes] = await Promise.all([
          apiClient.getMe().catch(() => ({ user: null })),
          apiClient.getGoogleAuthStatus().catch(() => ({ configured: false, callbackUrl: `${window.location.origin}/auth/callback` })),
        ]);
        if (!mounted) return;
        setGoogleOAuthConfigured(Boolean(statusRes.configured));
        setGoogleCallbackUrl(statusRes.callbackUrl || `${window.location.origin}/auth/callback`);
        if (meRes.user) {
          setCurrentUser(meRes.user);
        }
      } finally {
        if (mounted) {
          refreshProducts();
          refreshPublicLibraries();
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshProducts, refreshPublicLibraries]);

  // Whenever currentUser changes, refresh products (prices visibility) & personal libraries
  useEffect(() => {
    refreshProducts();
    if (currentUser) {
      apiClient
        .getMyLibraries()
        .then((res) => setMyLibraries(res.libraries || []))
        .catch(() => setMyLibraries([]));
    } else {
      setMyLibraries([]);
    }
  }, [currentUser?.id, refreshProducts]);

  // Persistence for auxiliary local data
  useEffect(() => {
    localStorage.setItem('oro_casa_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('oro_casa_manufacturers', JSON.stringify(manufacturers));
  }, [manufacturers]);

  useEffect(() => {
    localStorage.setItem('oro_casa_settings', JSON.stringify(operationalSettings));
  }, [operationalSettings]);

  useEffect(() => {
    localStorage.setItem('oro_casa_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('oro_casa_favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem('oro_casa_comparator', JSON.stringify(comparatorIds));
  }, [comparatorIds]);

  useEffect(() => {
    localStorage.setItem('oro_casa_projects', JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem('oro_casa_quotes', JSON.stringify(quotes));
  }, [quotes]);

  // Listen for Google OAuth popup postMessage
  useEffect(() => {
    const handleOAuthMessage = async (event: MessageEvent) => {
      const data = event.data as {
        type?: string;
        needsOnboarding?: boolean;
        token?: string;
        user?: UserProfile;
        onboardingToken?: string;
        googleProfile?: { name: string; email: string; photoUrl?: string };
        error?: string;
      };
      if (!data || !data.type) return;

      if (data.type === 'ORO_GOOGLE_AUTH_ERROR') {
        setIsAuthLoading(false);
        showToast(data.error || 'Falha ao autenticar com Google.');
        return;
      }

      if (data.type === 'ORO_GOOGLE_AUTH_SUCCESS') {
        setIsAuthLoading(false);
        if (data.needsOnboarding && data.googleProfile) {
          setPendingGoogleOnboarding({
            onboardingToken: data.onboardingToken,
            name: data.googleProfile.name,
            email: data.googleProfile.email,
            photoUrl: data.googleProfile.photoUrl,
          });
          setCurrentView('login');
          showToast('Conta Google verificada! Escolha seu perfil profissional para finalizar.');
        } else if (data.user) {
          if (data.token) {
            const { setStoredSessionToken } = await import('../lib/apiClient.ts');
            setStoredSessionToken(data.token);
          }
          setCurrentUser(data.user);
          setPendingGoogleOnboarding(null);
          if (pendingLibraryProductId) {
            setAddToLibraryModalProductId(pendingLibraryProductId);
            setPendingLibraryProductId(null);
            setCurrentView('product-detail');
          } else if (data.user.role === 'admin') {
            setCurrentView('admin-dashboard');
          } else {
            setCurrentView('my-account');
          }
          showToast(`Bem-vindo(a), ${data.user.name}!`);
        }
      }
    };

    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, [pendingLibraryProductId, showToast]);

  const navigateToProduct = (id: string) => {
    setSelectedProductId(id);
    setCurrentView('product-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToProject = (id: string) => {
    setSelectedProjectId(id);
    setCurrentView('portal-project-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToQuote = (id: string) => {
    setSelectedQuoteId(id);
    setCurrentView('portal-quote-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToLibrary = (id: string, previewAsGuest = false) => {
    setSelectedLibraryId(id);
    setSelectedLibraryPreviewAsGuest(previewAsGuest);
    setCurrentView('library-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Google OAuth popup flow
  const loginWithGoogle = async () => {
    setIsAuthLoading(true);
    try {
      const res = await apiClient.getGoogleAuthUrl();
      if (!res.configured || !res.url) {
        setIsAuthLoading(false);
        showToast('Login com Google indisponível no momento. Utilize seu e-mail e senha para entrar ou criar sua conta.');
        return;
      }

      const popup = window.open(res.url, 'oro_google_oauth', 'width=540,height=660');
      if (!popup) {
        setIsAuthLoading(false);
        showToast('Permita pop-ups no navegador para concluir a autenticação Google.');
      }
    } catch (err: unknown) {
      setIsAuthLoading(false);
      showToast(err instanceof Error ? err.message : 'Erro ao iniciar autenticação Google.');
    }
  };

  const completeGoogleOnboarding = async (payload: {
    onboardingToken?: string;
    name: string;
    email: string;
    photoUrl?: string;
    professionalType: ProfessionalType;
    phone?: string;
    company?: string;
  }) => {
    setIsAuthLoading(true);
    try {
      const res = await apiClient.completeOnboarding(payload);
      setCurrentUser(res.user);
      setPendingGoogleOnboarding(null);
      setUsers((prev) => {
        const exists = prev.some((u) => u.id === res.user.id || u.email.toLowerCase() === res.user.email.toLowerCase());
        return exists ? prev.map((u) => (u.email.toLowerCase() === res.user.email.toLowerCase() ? res.user : u)) : [res.user, ...prev];
      });

      if (pendingLibraryProductId) {
        const targetProdId = pendingLibraryProductId;
        setPendingLibraryProductId(null);
        setSelectedProductId(targetProdId);
        setCurrentView('product-detail');
        setAddToLibraryModalProductId(targetProdId);
      } else {
        setCurrentView('my-account');
      }
      showToast(`Conta criada com sucesso! Bem-vindo(a), ${res.user.name}.`);
      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Não foi possível concluir o cadastro.';
      return { success: false, error: message };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const clearPendingResetToken = useCallback(() => {
    setPendingResetToken(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('resetToken')) {
        url.searchParams.delete('resetToken');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      // ignore
    }
  }, []);

  const registerWithCredentials = async (payload: {
    name: string;
    email: string;
    password: string;
    professionalType: ProfessionalType;
    phone?: string;
    company?: string;
  }) => {
    setIsAuthLoading(true);
    try {
      const res = await apiClient.registerWithEmail(payload);
      setCurrentUser(res.user);
      setPendingGoogleOnboarding(null);
      setUsers((prev) => {
        const exists = prev.some((u) => u.id === res.user.id || u.email.toLowerCase() === res.user.email.toLowerCase());
        return exists
          ? prev.map((u) => (u.email.toLowerCase() === res.user.email.toLowerCase() ? res.user : u))
          : [res.user, ...prev];
      });

      if (pendingLibraryProductId) {
        const targetProdId = pendingLibraryProductId;
        setPendingLibraryProductId(null);
        setSelectedProductId(targetProdId);
        setCurrentView('product-detail');
        setAddToLibraryModalProductId(targetProdId);
      } else {
        setCurrentView('my-account');
      }
      showToast(`Conta criada com sucesso! Bem-vindo(a), ${res.user.name}.`);
      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Não foi possível criar sua conta.';
      return { success: false, error: message };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const loginWithCredentials = async (email: string, password: string) => {
    setIsAuthLoading(true);
    try {
      const res = await apiClient.loginWithEmail(email, password);
      setCurrentUser(res.user);
      setPendingGoogleOnboarding(null);

      if (pendingLibraryProductId) {
        const targetProdId = pendingLibraryProductId;
        setPendingLibraryProductId(null);
        setSelectedProductId(targetProdId);
        setCurrentView('product-detail');
        setAddToLibraryModalProductId(targetProdId);
      } else if (res.user.role === 'admin') {
        setCurrentView('admin-dashboard');
      } else {
        setCurrentView('my-account');
      }
      showToast(`Acesso concedido: ${res.user.name}`);
      return { success: true };
    } catch (err: unknown) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'E-mail ou senha incorretos.',
      };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const requestPasswordReset = async (email: string) => {
    setIsAuthLoading(true);
    try {
      const res = await apiClient.requestPasswordReset(email);
      showToast(res.message);
      return { success: true, message: res.message };
    } catch (err: unknown) {
      const error = err instanceof Error ? err.message : 'Não foi possível enviar o e-mail de recuperação.';
      return { success: false, error };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const resetPassword = async (payload: {
    token?: string;
    email?: string;
    code?: string;
    newPassword: string;
  }) => {
    setIsAuthLoading(true);
    try {
      const res = await apiClient.resetPassword(payload);
      clearPendingResetToken();
      if (res.user) {
        setCurrentUser(res.user);
        setPendingGoogleOnboarding(null);
        if (pendingLibraryProductId) {
          const targetProdId = pendingLibraryProductId;
          setPendingLibraryProductId(null);
          setSelectedProductId(targetProdId);
          setCurrentView('product-detail');
          setAddToLibraryModalProductId(targetProdId);
        } else if (res.user.role === 'admin') {
          setCurrentView('admin-dashboard');
        } else {
          setCurrentView('my-account');
        }
      }
      showToast(res.message || 'Senha redefinida com sucesso!');
      return { success: true, message: res.message };
    } catch (err: unknown) {
      const error = err instanceof Error ? err.message : 'Não foi possível redefinir a senha.';
      return { success: false, error };
    } finally {
      setIsAuthLoading(false);
    }
  };

  const logout = async () => {
    await apiClient.logout();
    setCurrentUser(null);
    setPendingGoogleOnboarding(null);
    setPendingLibraryProductId(null);
    setMyLibraries([]);
    setCurrentView('home');
    showToast('Sessão profissional encerrada.');
  };

  const updateCurrentUser = async (updates: Partial<UserProfile>) => {
    if (!currentUser) return;
    try {
      const res = await apiClient.updateMe({
        name: updates.name,
        phone: updates.phone,
        professionalType: updates.professionalType,
        company: updates.company,
        caurcau: updates.caurcau,
        city: updates.city,
        state: updates.state,
        photoUrl: updates.avatarUrl,
        ...('avatarPosition' in updates ? { photoPosition: updates.avatarPosition ?? null } : {}),
      });
      setCurrentUser(res.user);
      setUsers((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)));
      refreshPublicLibraries();
      refreshMyLibraries();
      showToast('Dados cadastrais atualizados com sucesso.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar perfil.');
    }
  };

  const registerArchitect = (data: Omit<UserProfile, 'id' | 'role' | 'status' | 'createdAt'>) => {
    const newUser: UserProfile = {
      ...data,
      id: `usr-arq-${Date.now()}`,
      role: 'architect',
      professionalType: 'architect',
      status: 'pending_approval',
      createdAt: new Date().toISOString(),
    };
    setUsers((prev) => [newUser, ...prev]);
    showToast('Cadastro realizado com sucesso! Aguardando aprovação administrativa.');
  };

  const approveUser = (userId: string) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status: 'active' } : u)));
    showToast('Usuário aprovado com sucesso.');
  };

  const blockUser = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (target?.role === 'admin') {
      showToast('A conta do administrador oficial não pode ser bloqueada.');
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status: 'blocked' } : u)));
    showToast('Usuário bloqueado.');
  };

  const createUser = (userData: Omit<UserProfile, 'id' | 'createdAt'>) => {
    if (userData.role === 'admin') {
      showToast('O sistema permite apenas o administrador oficial cadastrado.');
      return;
    }
    const newUser: UserProfile = {
      ...userData,
      id: `usr-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setUsers((prev) => [newUser, ...prev]);
    showToast('Novo usuário cadastrado com sucesso.');
  };

  const updateUserRole = (userId: string, role: UserRole) => {
    const target = users.find((u) => u.id === userId);
    if (role === 'admin' || target?.role === 'admin') {
      showToast('A permissão de administrador é exclusiva da conta oficial.');
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    if (currentUser?.id === userId) {
      setCurrentUser((prev) => (prev ? { ...prev, role } : null));
    }
    showToast(`Papel do usuário atualizado para "${role === 'sales' ? 'Vendedor' : 'Arquiteto'}".`);
  };

  // Official Product CRUD (Admin-exclusive on backend)
  const addProduct = async (productData: Omit<Product, 'id' | 'createdAt'>) => {
    if (currentUser?.role !== 'admin') {
      showToast('Acesso negado: apenas administradores podem cadastrar produtos oficiais.');
      return;
    }
    try {
      const res = await apiClient.createProduct(productData);
      setProducts((prev) => [res.product, ...prev]);
      showToast(`Produto "${res.product.name}" cadastrado com sucesso.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao cadastrar produto.');
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    if (currentUser?.role !== 'admin') {
      showToast('Acesso negado: apenas administradores podem editar produtos oficiais.');
      return;
    }
    try {
      const res = await apiClient.updateProduct(id, updates);
      setProducts((prev) => prev.map((p) => (p.id === id ? res.product : p)));
      showToast('Produto atualizado com sucesso.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar produto.');
    }
  };

  const deleteProduct = async (id: string) => {
    if (currentUser?.role !== 'admin') {
      showToast('Acesso negado: apenas administradores podem excluir produtos oficiais.');
      return;
    }
    try {
      await apiClient.deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      refreshPublicLibraries();
      refreshMyLibraries();
      showToast('Produto removido do catálogo.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao excluir produto.');
    }
  };

  const togglePublishProduct = async (id: string) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;
    await updateProduct(id, { published: !target.published });
  };

  const bulkUpdatePrices = async (percentage: number, categoryId?: string) => {
    if (currentUser?.role !== 'admin') {
      showToast('Acesso negado: apenas administradores podem reajustar preços.');
      return;
    }
    if (percentage === 0) return;
    try {
      await apiClient.bulkUpdatePrices(percentage, categoryId);
      await refreshProducts();
      const scope = categoryId && categoryId !== 'all' ? 'na categoria selecionada' : 'em todo o catálogo';
      showToast(`Reajuste de ${percentage > 0 ? '+' : ''}${percentage}% aplicado com sucesso ${scope}.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao reajustar preços.');
    }
  };

  // Libraries CRUD & Membership
  const createLibrary = async (payload: {
    name: string;
    description: string;
    coverImage: string;
    ownerPhotoUrl?: string | null;
    ownerPhotoPosition?: AvatarPosition | null;
    applyPhotoToProfile?: boolean;
    visibility: LibraryVisibility;
  }): Promise<Library | null> => {
    try {
      const res = await apiClient.createLibrary(payload);
      setMyLibraries((prev) => [res.library, ...prev]);
      if (res.user) {
        setCurrentUser(res.user);
        setUsers((prev) => prev.map((u) => (u.id === res.user!.id ? res.user! : u)));
      }
      refreshPublicLibraries();
      showToast(`Biblioteca "${res.library.name}" criada com sucesso!`);
      return res.library;
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao criar biblioteca.');
      return null;
    }
  };

  const updateLibrary = async (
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
  ): Promise<Library | null> => {
    try {
      const res = await apiClient.updateLibrary(id, updates);
      setMyLibraries((prev) => prev.map((l) => (l.id === id ? res.library : l)));
      if (res.user) {
        setCurrentUser(res.user);
        setUsers((prev) => prev.map((u) => (u.id === res.user!.id ? res.user! : u)));
        refreshMyLibraries();
      }
      refreshPublicLibraries();
      showToast('Biblioteca atualizada.');
      return res.library;
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar biblioteca.');
      return null;
    }
  };

  const deleteLibrary = async (id: string): Promise<boolean> => {
    try {
      await apiClient.deleteLibrary(id);
      setMyLibraries((prev) => prev.filter((l) => l.id !== id));
      refreshPublicLibraries();
      showToast('Biblioteca excluída.');
      return true;
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao excluir biblioteca.');
      return false;
    }
  };

  const copyLibrary = async (
    sourceLibraryId: string,
    payload: {
      mode: 'new' | 'existing';
      targetLibraryId?: string;
      name?: string;
      description?: string;
      visibility?: LibraryVisibility;
    }
  ): Promise<{ library: Library; addedCount: number; skippedCount: number } | null> => {
    try {
      const res = await apiClient.copyLibrary(sourceLibraryId, payload);
      setMyLibraries((prev) => {
        const exists = prev.some((l) => l.id === res.library.id);
        return exists
          ? prev.map((l) => (l.id === res.library.id ? res.library : l))
          : [res.library, ...prev];
      });
      refreshPublicLibraries();

      if (res.mode === 'existing') {
        if (res.addedCount === 0) {
          showToast(`Todos os móveis já estavam salvos em "${res.library.name}".`);
        } else {
          showToast(
            `${res.addedCount} ${res.addedCount === 1 ? 'móvel copiado' : 'móveis copiados'} para "${res.library.name}"!`
          );
        }
      } else {
        showToast(
          `Biblioteca "${res.library.name}" copiada para sua conta (${res.addedCount} ${res.addedCount === 1 ? 'móvel' : 'móveis'}).`
        );
      }

      return {
        library: res.library,
        addedCount: res.addedCount,
        skippedCount: res.skippedCount,
      };
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao copiar biblioteca.');
      return null;
    }
  };

  const addProductToLibrary = async (libraryId: string, productId: string): Promise<Library | null> => {
    try {
      const res = await apiClient.addProductToLibrary(libraryId, productId);
      setMyLibraries((prev) => prev.map((l) => (l.id === libraryId ? res.library : l)));
      refreshPublicLibraries();
      showToast(`Peça adicionada à biblioteca "${res.library.name}".`);
      return res.library;
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao adicionar produto à biblioteca.');
      return null;
    }
  };

  const removeProductFromLibrary = async (libraryId: string, productId: string): Promise<Library | null> => {
    try {
      const res = await apiClient.removeProductFromLibrary(libraryId, productId);
      setMyLibraries((prev) => prev.map((l) => (l.id === libraryId ? res.library : l)));
      refreshPublicLibraries();
      showToast('Peça removida da biblioteca.');
      return res.library;
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao remover produto da biblioteca.');
      return null;
    }
  };

  const reorderLibraryProducts = async (libraryId: string, productIds: string[]): Promise<Library | null> => {
    try {
      const res = await apiClient.reorderLibraryProducts(libraryId, productIds);
      setMyLibraries((prev) => prev.map((l) => (l.id === libraryId ? res.library : l)));
      return res.library;
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao reordenar peças.');
      return null;
    }
  };

  const openAddToLibraryModal = (productId: string) => {
    if (!currentUser) {
      setPendingLibraryProductId(productId);
      setCurrentView('login');
      showToast('Entre ou faça seu cadastro para adicionar peças às suas bibliotecas pessoais.');
      return;
    }
    setAddToLibraryModalProductId(productId);
  };

  const closeAddToLibraryModal = () => {
    setAddToLibraryModalProductId(null);
  };

  // Taxonomies CRUD
  const addCategory = (category: CategoryInfo) => {
    setCategories((prev) => [...prev, category]);
    showToast(`Categoria "${category.name}" adicionada ao catálogo.`);
  };

  const updateCategory = (id: string, updates: Partial<CategoryInfo>) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    showToast('Categoria atualizada com sucesso.');
  };

  const deleteCategory = (id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
    showToast('Categoria removida.');
  };

  // Manufacturers CRUD
  const addManufacturer = (m: Manufacturer) => {
    setManufacturers((prev) => [...prev, m]);
    showToast(`Atelier "${m.name}" adicionado à rede de fabricantes.`);
  };

  const updateManufacturer = (id: string, updates: Partial<Manufacturer>) => {
    setManufacturers((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
    showToast('Fabricante parceiro atualizado.');
  };

  const deleteManufacturer = (id: string) => {
    setManufacturers((prev) => prev.filter((m) => m.id !== id));
    showToast('Fabricante removido.');
  };

  // Operational Settings
  const updateOperationalSettings = (updates: Partial<OperationalSettings>) => {
    setOperationalSettings((prev) => ({ ...prev, ...updates }));
    showToast('Diretrizes e configurações operacionais salvas.');
  };

  // Favorites
  const toggleFavorite = (productId: string) => {
    if (!currentUser) {
      setPendingLibraryProductId(productId);
      setCurrentView('login');
      showToast('Entre ou cadastre-se para favoritar peças do catálogo.');
      return;
    }
    setFavorites((prev) => {
      if (prev.includes(productId)) {
        showToast('Removido dos favoritos.');
        return prev.filter((id) => id !== productId);
      } else {
        showToast('Adicionado aos seus favoritos.');
        return [...prev, productId];
      }
    });
  };

  const isFavorite = (productId: string) => favorites.includes(productId);

  // Comparator
  const addToComparator = (productId: string): { success: boolean; message: string } => {
    if (comparatorIds.includes(productId)) {
      showToast('Este produto já está selecionado na comparação.');
      return { success: false, message: 'Produto já está no comparador.' };
    }
    if (comparatorIds.length >= 4) {
      showToast('Limite máximo de 4 produtos no comparador atingido.');
      return { success: false, message: 'Limite máximo de 4 produtos atingido.' };
    }

    const nextIds = [...comparatorIds, productId];
    setComparatorIds(nextIds);

    if (nextIds.length === 1) {
      const msg = 'Produto adicionado! Selecione outro produto para comparar.';
      showToast(msg);
      return { success: true, message: msg };
    }

    const msg = `${nextIds.length} produtos selecionados para comparação.`;
    showToast(msg);
    setCurrentView('portal-comparator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return { success: true, message: msg };
  };

  const removeFromComparator = (productId: string) => {
    setComparatorIds((prev) => prev.filter((id) => id !== productId));
    showToast('Produto removido do comparador.');
  };

  const toggleComparator = (productId: string) => {
    if (comparatorIds.includes(productId)) {
      removeFromComparator(productId);
    } else {
      addToComparator(productId);
    }
  };

  const clearComparator = () => {
    setComparatorIds([]);
    showToast('Comparador esvaziado.');
  };

  // Projects
  const addProject = (data: { name: string; clientName: string; description: string; rooms: string[] }): Project => {
    const newProject: Project = {
      id: `proj-${Date.now()}`,
      name: data.name,
      clientName: data.clientName,
      description: data.description,
      architectId: currentUser?.id || 'usr-arq-01',
      architectName: currentUser?.name || 'Arquiteto Conectado',
      rooms: data.rooms.map((r, idx) => ({
        id: `room-${Date.now()}-${idx}`,
        name: r,
        items: [],
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => [newProject, ...prev]);
    showToast(`Projeto "${newProject.name}" criado com sucesso.`);
    return newProject;
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    setProjects((prev) =>
      prev.map((proj) => (proj.id === id ? { ...proj, ...updates, updatedAt: new Date().toISOString() } : proj))
    );
    showToast('Projeto atualizado.');
  };

  const deleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    showToast('Projeto removido.');
  };

  const addProductToProjectRoom = (
    projectId: string,
    roomId: string,
    productId: string,
    finishSelected?: string,
    notes?: string
  ) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        return {
          ...proj,
          updatedAt: new Date().toISOString(),
          rooms: proj.rooms.map((room) => {
            if (room.id !== roomId) return room;
            const newItem = {
              id: `item-${Date.now()}`,
              productId,
              quantity: 1,
              finishSelected,
              notes,
            };
            return { ...room, items: [...room.items, newItem] };
          }),
        };
      })
    );
    showToast('Peça adicionada ao ambiente do projeto.');
  };

  const removeProductFromProjectRoom = (projectId: string, roomId: string, itemId: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        return {
          ...proj,
          updatedAt: new Date().toISOString(),
          rooms: proj.rooms.map((room) => {
            if (room.id !== roomId) return room;
            return { ...room, items: room.items.filter((i) => i.id !== itemId) };
          }),
        };
      })
    );
    showToast('Item removido do ambiente.');
  };

  const addRoomToProject = (projectId: string, roomName: string) => {
    if (!roomName.trim()) return;
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const newRoom = { id: `room-${Date.now()}`, name: roomName.trim(), items: [] };
        return { ...proj, updatedAt: new Date().toISOString(), rooms: [...proj.rooms, newRoom] };
      })
    );
    showToast(`Ambiente "${roomName}" adicionado ao projeto.`);
  };

  const deleteRoomFromProject = (projectId: string, roomId: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        if (proj.rooms.length <= 1) {
          showToast('O projeto deve ter ao menos um ambiente.');
          return proj;
        }
        return { ...proj, updatedAt: new Date().toISOString(), rooms: proj.rooms.filter((r) => r.id !== roomId) };
      })
    );
    showToast('Ambiente removido.');
  };

  const generateQuoteFromProject = (projectId: string): Quote => {
    const project = projects.find((p) => p.id === projectId);
    if (!project) throw new Error('Projeto não encontrado');

    const quoteItems: any[] = [];
    project.rooms.forEach((room) => {
      room.items.forEach((item) => {
        const prod = products.find((p) => p.id === item.productId);
        if (prod) {
          quoteItems.push({
            id: `qi-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            productId: prod.id,
            quantity: item.quantity,
            unitPrice: prod.price,
            discountPercentage: 5,
            finishSelected: item.finishSelected,
            roomName: room.name,
            notes: item.notes,
          });
        }
      });
    });

    const aggregates = calculateQuoteAggregate(quoteItems);
    const newQuote: Quote = {
      id: `quote-${Date.now()}`,
      code: generateProposalCode(quotes.length + 101),
      clientName: project.clientName,
      projectId: project.id,
      projectName: project.name,
      architectId: project.architectId,
      architectName: project.architectName,
      salesPersonName: 'Consultoria ORO CASA',
      items: quoteItems,
      subtotal: aggregates.subtotal,
      totalDiscount: aggregates.totalDiscount,
      grandTotal: aggregates.grandTotal,
      notes: `Orçamento gerado automaticamente a partir do projeto "${project.name}". Válido por 30 dias.`,
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setQuotes((prev) => [newQuote, ...prev]);
    showToast(`Orçamento ${newQuote.code} gerado a partir do projeto!`);
    return newQuote;
  };

  // Quotes
  const createQuote = (
    quoteData: Omit<Quote, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'subtotal' | 'totalDiscount' | 'grandTotal'>
  ): Quote => {
    const aggregates = calculateQuoteAggregate(quoteData.items);
    const newQuote: Quote = {
      ...quoteData,
      id: `quote-${Date.now()}`,
      code: generateProposalCode(quotes.length + 101),
      subtotal: aggregates.subtotal,
      totalDiscount: aggregates.totalDiscount,
      grandTotal: aggregates.grandTotal,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setQuotes((prev) => [newQuote, ...prev]);
    showToast(`Orçamento ${newQuote.code} criado com sucesso.`);
    return newQuote;
  };

  const updateQuote = (id: string, updates: Partial<Quote>) => {
    setQuotes((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const merged = { ...q, ...updates };
        if (updates.items) {
          const aggregates = calculateQuoteAggregate(updates.items);
          merged.subtotal = aggregates.subtotal;
          merged.totalDiscount = aggregates.totalDiscount;
          merged.grandTotal = aggregates.grandTotal;
        }
        merged.updatedAt = new Date().toISOString();
        return merged;
      })
    );
    showToast('Orçamento atualizado.');
  };

  const updateQuoteStatus = (id: string, status: QuoteStatus) => {
    setQuotes((prev) =>
      prev.map((q) => (q.id === id ? { ...q, status, updatedAt: new Date().toISOString() } : q))
    );
    showToast(`Status do orçamento atualizado para "${status}".`);
  };

  const duplicateQuote = (id: string): Quote => {
    const original = quotes.find((q) => q.id === id);
    if (!original) throw new Error('Orçamento não encontrado');

    const copy: Quote = {
      ...original,
      id: `quote-${Date.now()}`,
      code: generateProposalCode(quotes.length + 102),
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setQuotes((prev) => [copy, ...prev]);
    showToast(`Orçamento duplicado como ${copy.code}.`);
    return copy;
  };

  const deleteQuote = (id: string) => {
    setQuotes((prev) => prev.filter((q) => q.id !== id));
    showToast('Orçamento excluído.');
  };

  return (
    <AppContext.Provider
      value={{
        currentView,
        setCurrentView,
        selectedProductId,
        setSelectedProductId,
        selectedProjectId,
        setSelectedProjectId,
        selectedQuoteId,
        setSelectedQuoteId,
        selectedLibraryId,
        selectedLibraryPreviewAsGuest,
        setSelectedLibraryPreviewAsGuest,
        navigateToProduct,
        navigateToProject,
        navigateToQuote,
        navigateToLibrary,

        currentUser,
        setCurrentUser,
        users,
        isAuthLoading,
        pendingGoogleOnboarding,
        setPendingGoogleOnboarding,
        pendingResetToken,
        clearPendingResetToken,
        googleOAuthConfigured,
        googleCallbackUrl,
        loginWithGoogle,
        completeGoogleOnboarding,
        registerWithCredentials,
        loginWithCredentials,
        requestPasswordReset,
        resetPassword,
        logout,
        updateCurrentUser,
        registerArchitect,
        approveUser,
        blockUser,
        createUser,
        updateUserRole,

        products,
        categories,
        manufacturers,
        addProduct,
        updateProduct,
        deleteProduct,
        togglePublishProduct,
        bulkUpdatePrices,

        publicLibraries,
        myLibraries,
        isLibrariesLoading,
        refreshPublicLibraries,
        refreshMyLibraries,
        createLibrary,
        updateLibrary,
        deleteLibrary,
        copyLibrary,
        addProductToLibrary,
        removeProductFromLibrary,
        reorderLibraryProducts,
        addToLibraryModalProductId,
        openAddToLibraryModal,
        closeAddToLibraryModal,

        addCategory,
        updateCategory,
        deleteCategory,
        addManufacturer,
        updateManufacturer,
        deleteManufacturer,

        operationalSettings,
        updateOperationalSettings,

        favorites,
        toggleFavorite,
        isFavorite,

        comparatorIds,
        addToComparator,
        removeFromComparator,
        toggleComparator,
        clearComparator,

        projects,
        addProject,
        updateProject,
        deleteProject,
        addProductToProjectRoom,
        removeProductFromProjectRoom,
        addRoomToProject,
        deleteRoomFromProject,
        generateQuoteFromProject,

        quotes,
        createQuote,
        updateQuote,
        updateQuoteStatus,
        duplicateQuote,
        deleteQuote,

        toastMessage,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
