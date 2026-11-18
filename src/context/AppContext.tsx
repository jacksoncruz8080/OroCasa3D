import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  Product, 
  CategoryInfo, 
  Manufacturer, 
  Project, 
  Quote, 
  UserProfile, 
  UserRole, 
  QuoteStatus,
  OperationalSettings 
} from '../types/index.ts';
import { 
  INITIAL_CATEGORIES, 
  INITIAL_MANUFACTURERS, 
  INITIAL_PRODUCTS, 
  INITIAL_PROJECTS, 
  INITIAL_QUOTES, 
  INITIAL_USERS 
} from '../data/mockData.ts';
import { calculateQuoteAggregate, generateProposalCode } from '../utils/calculations.ts';
import { auth, googleAuthProvider, signInWithPopup, signOut, testFirestoreConnection } from '../lib/firebase.ts';

export type CurrentView = 
  | 'home' 
  | 'catalog' 
  | 'product-detail' 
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
  navigateToProduct: (id: string) => void;
  navigateToProject: (id: string) => void;
  navigateToQuote: (id: string) => void;

  // Authentication & Users
  currentUser: UserProfile | null;
  setCurrentUser: (user: UserProfile | null) => void;
  users: UserProfile[];
  isAuthLoading: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithCredentials: (email: string, password?: string) => { success: boolean; message?: string };
  logout: () => Promise<void>;
  updateCurrentUser: (updates: Partial<UserProfile>) => void;
  switchDemoRole: (role: UserRole) => void;
  registerArchitect: (data: Omit<UserProfile, 'id' | 'role' | 'status' | 'createdAt'>) => void;
  approveUser: (userId: string) => void;
  blockUser: (userId: string) => void;
  createUser: (userData: Omit<UserProfile, 'id' | 'createdAt'>) => void;
  updateUserRole: (userId: string, role: UserRole) => void;

  // Products & Pricing
  products: Product[];
  categories: CategoryInfo[];
  manufacturers: Manufacturer[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  togglePublishProduct: (id: string) => void;
  bulkUpdatePrices: (percentage: number, categoryId?: string) => void;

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
  favorites: string[]; // product IDs
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;

  // Comparator
  comparatorIds: string[]; // up to 4 product IDs
  addToComparator: (productId: string) => { success: boolean; message: string };
  removeFromComparator: (productId: string) => void;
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
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Navigation states
  const [currentView, setCurrentView] = useState<CurrentView>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);

  // Entities states with initial data loaded
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('oro_casa_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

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

  // Default demo user: Architect Camila Drummond
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('oro_casa_currentUser');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    // Default to Guest or Architect
    return null; // Visitors start as guest
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('oro_casa_favorites');
    return saved ? JSON.parse(saved) : ['prod-sofa-verona', 'prod-poltrona-milano'];
  });

  const [comparatorIds, setComparatorIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('oro_casa_comparator');
    return saved ? JSON.parse(saved) : ['prod-sofa-verona', 'prod-poltrona-milano'];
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
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(false);

  useEffect(() => {
    testFirestoreConnection().catch(() => {});
  }, []);

  // Persistence to local storage for realistic demo experience
  useEffect(() => {
    localStorage.setItem('oro_casa_products', JSON.stringify(products));
  }, [products]);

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
    if (currentUser) {
      localStorage.setItem('oro_casa_currentUser', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('oro_casa_currentUser');
    }
  }, [currentUser]);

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

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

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

  // Login with Google Auth popup
  const loginWithGoogle = async () => {
    setIsAuthLoading(true);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      const email = result.user.email || '';
      const displayName = result.user.displayName || email.split('@')[0] || 'Arquiteto';
      const photoURL = result.user.photoURL || undefined;

      const existingUser = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (existingUser) {
        if (existingUser.status === 'blocked') {
          showToast('Acesso bloqueado pela administração ORO CASA.');
          setIsAuthLoading(false);
          return;
        }
        setCurrentUser(existingUser);
        if (existingUser.role === 'admin') {
          setCurrentView('admin-dashboard');
        } else {
          setCurrentView('portal-dashboard');
        }
        showToast(`Bem-vindo de volta, ${existingUser.name}!`);
      } else {
        const isAdminEmail = email.toLowerCase() === 'jacksontesteapi@gmail.com';
        const newUser: UserProfile = {
          id: result.user.uid,
          name: displayName,
          email: email,
          phone: result.user.phoneNumber || '',
          role: isAdminEmail ? 'admin' : 'architect',
          status: 'active',
          company: isAdminEmail ? 'ORO CASA Matriz' : 'Studio de Arquitetura & Design',
          caurcau: isAdminEmail ? undefined : 'CAU em Verificação',
          avatarUrl: photoURL,
          createdAt: new Date().toISOString(),
        };
        setUsers((prev) => [newUser, ...prev]);
        setCurrentUser(newUser);
        if (newUser.role === 'admin') {
          setCurrentView('admin-dashboard');
        } else {
          setCurrentView('portal-dashboard');
        }
        showToast(`Conectado via Google como ${displayName}`);
      }
    } catch (err: any) {
      console.warn('Google Sign-in warning/error:', err);
      if (err?.code !== 'auth/popup-closed-by-user') {
        showToast('Não foi possível conectar com o Google no momento. Utilize o acesso por credenciais ou demonstração.');
      }
    } finally {
      setIsAuthLoading(false);
    }
  };

  // Login with email and password
  const loginWithCredentials = (email: string, _password?: string) => {
    const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim());
    if (!found) {
      return { success: false, message: 'E-mail não localizado na base credenciada.' };
    }
    if (found.status === 'blocked') {
      return { success: false, message: 'Acesso bloqueado pela administração da ORO CASA.' };
    }
    if (found.status === 'pending_approval') {
      return { success: false, message: 'Cadastro em análise pelo setor de credenciamento. Retorno em até 24h.' };
    }
    setCurrentUser(found);
    if (found.role === 'admin') {
      setCurrentView('admin-dashboard');
    } else {
      setCurrentView('portal-dashboard');
    }
    showToast(`Acesso concedido: ${found.name}`);
    return { success: true };
  };

  // Sign out
  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('SignOut warning:', e);
    }
    setCurrentUser(null);
    setCurrentView('home');
    showToast('Sessão profissional encerrada.');
  };

  // Update current user details
  const updateCurrentUser = (updates: Partial<UserProfile>) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...updates };
    setCurrentUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === currentUser.id ? updated : u)));
    showToast('Dados cadastrais atualizados com sucesso.');
  };

  // Switch demo persona
  const switchDemoRole = (role: UserRole) => {
    if (role === 'guest') {
      setCurrentUser(null);
      setCurrentView('home');
      showToast('Visualizando como Visitante Público');
      return;
    }

    const matching = users.find((u) => u.role === role && u.status === 'active');
    if (matching) {
      setCurrentUser(matching);
      if (role === 'admin') {
        setCurrentView('admin-dashboard');
        showToast(`Acesso concedido: ${matching.name} (Administrador)`);
      } else {
        setCurrentView('portal-dashboard');
        showToast(`Conectado como: ${matching.name} (${role === 'architect' ? 'Arquiteto' : 'Vendedor'})`);
      }
    }
  };

  // Register architect
  const registerArchitect = (data: Omit<UserProfile, 'id' | 'role' | 'status' | 'createdAt'>) => {
    const newUser: UserProfile = {
      ...data,
      id: `usr-arq-${Date.now()}`,
      role: 'architect',
      status: 'pending_approval',
      createdAt: new Date().toISOString(),
    };
    setUsers((prev) => [newUser, ...prev]);
    showToast('Cadastro realizado com sucesso! Aguardando aprovação administrativa.');
  };

  const approveUser = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, status: 'active' } : u))
    );
    showToast('Usuário aprovado com sucesso.');
  };

  const blockUser = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, status: 'blocked' } : u))
    );
    showToast('Usuário bloqueado.');
  };

  const createUser = (userData: Omit<UserProfile, 'id' | 'createdAt'>) => {
    const newUser: UserProfile = {
      ...userData,
      id: `usr-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setUsers((prev) => [newUser, ...prev]);
    showToast('Novo usuário cadastrado com sucesso.');
  };

  const updateUserRole = (userId: string, role: UserRole) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role } : u))
    );
    if (currentUser?.id === userId) {
      setCurrentUser((prev) => prev ? { ...prev, role } : null);
    }
    showToast(`Papel do usuário atualizado para "${role}".`);
  };

  // Product CRUD
  const addProduct = (productData: Omit<Product, 'id' | 'createdAt'>) => {
    const newProduct: Product = {
      ...productData,
      id: `prod-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setProducts((prev) => [newProduct, ...prev]);
    showToast(`Produto "${newProduct.name}" cadastrado com sucesso.`);
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
    showToast('Produto atualizado com sucesso.');
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    showToast('Produto removido do catálogo.');
  };

  const togglePublishProduct = (id: string) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, published: !p.published } : p))
    );
    showToast('Status de publicação alterado.');
  };

  const bulkUpdatePrices = (percentage: number, categoryId?: string) => {
    if (percentage === 0) return;
    setProducts((prev) =>
      prev.map((p) => {
        if (categoryId && categoryId !== 'all' && p.category !== categoryId) {
          return p;
        }
        const factor = 1 + percentage / 100;
        const newPrice = Math.max(100, Math.round(p.price * factor));
        return { ...p, price: newPrice };
      })
    );
    const scope = categoryId && categoryId !== 'all' ? 'na categoria selecionada' : 'em todo o catálogo';
    showToast(`Reajuste de ${percentage > 0 ? '+' : ''}${percentage}% aplicado com sucesso ${scope}.`);
  };

  // Taxonomies CRUD
  const addCategory = (category: CategoryInfo) => {
    setCategories((prev) => [...prev, category]);
    showToast(`Categoria "${category.name}" adicionada ao catálogo.`);
  };

  const updateCategory = (id: string, updates: Partial<CategoryInfo>) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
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
    setManufacturers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...updates } : m))
    );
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
      return { success: false, message: 'Produto já está no comparador.' };
    }
    if (comparatorIds.length >= 4) {
      return { success: false, message: 'Limite máximo de 4 produtos atingido.' };
    }
    setComparatorIds((prev) => [...prev, productId]);
    showToast('Produto adicionado ao comparador.');
    return { success: true, message: 'Produto adicionado ao comparador.' };
  };

  const removeFromComparator = (productId: string) => {
    setComparatorIds((prev) => prev.filter((id) => id !== productId));
    showToast('Produto removido do comparador.');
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
      prev.map((proj) =>
        proj.id === id ? { ...proj, ...updates, updatedAt: new Date().toISOString() } : proj
      )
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
            return {
              ...room,
              items: [...room.items, newItem],
            };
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
            return {
              ...room,
              items: room.items.filter((i) => i.id !== itemId),
            };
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
        const newRoom = {
          id: `room-${Date.now()}`,
          name: roomName.trim(),
          items: [],
        };
        return {
          ...proj,
          updatedAt: new Date().toISOString(),
          rooms: [...proj.rooms, newRoom],
        };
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
        return {
          ...proj,
          updatedAt: new Date().toISOString(),
          rooms: proj.rooms.filter((r) => r.id !== roomId),
        };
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
        navigateToProduct,
        navigateToProject,
        navigateToQuote,

        currentUser,
        setCurrentUser,
        users,
        isAuthLoading,
        loginWithGoogle,
        loginWithCredentials,
        logout,
        updateCurrentUser,
        switchDemoRole,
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
