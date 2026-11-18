import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { uploadImageAsset } from '../../lib/storageService.ts';
import { Library, LibraryVisibility, ProfessionalType } from '../../types/index.ts';
import {
  BookOpen,
  Briefcase,
  Compass,
  Edit3,
  Eye,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Shield,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';

const CURATED_COVERS = [
  '/src/assets/images/oro_hero_living_1794251818175.jpg',
  '/src/assets/images/oro_sofa_verona_1794251819128.jpg',
  '/src/assets/images/oro_mesa_carrara_1794251822905.jpg',
  '/src/assets/images/oro_outdoor_toscana_1794251826441.jpg',
];

export const MyAccountView: React.FC = () => {
  const {
    currentUser,
    setCurrentView,
    updateCurrentUser,
    logout,
    myLibraries,
    createLibrary,
    updateLibrary,
    deleteLibrary,
    navigateToLibrary,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'libraries' | 'profile'>('libraries');

  // Profile form state
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [professionalType, setProfessionalType] = useState<ProfessionalType>(
    currentUser?.professionalType || (currentUser?.role === 'sales' ? 'seller' : 'architect')
  );
  const [company, setCompany] = useState(currentUser?.company || '');
  const [caurcau, setCaurcau] = useState(currentUser?.caurcau || '');
  const [city, setCity] = useState(currentUser?.city || '');
  const [stateUf, setStateUf] = useState(currentUser?.state || '');
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatarUrl || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // Create / Edit Library Modal
  const [libModalOpen, setLibModalOpen] = useState(false);
  const [editingLibrary, setEditingLibrary] = useState<Library | null>(null);
  const [libName, setLibName] = useState('');
  const [libDesc, setLibDesc] = useState('');
  const [libCover, setLibCover] = useState(CURATED_COVERS[0]);
  const [libVisibility, setLibVisibility] = useState<LibraryVisibility>('private');
  const [isSavingLib, setIsSavingLib] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const libBackdropDownRef = useRef(false);

  // Delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setPhone(currentUser.phone || '');
      setProfessionalType(
        currentUser.professionalType || (currentUser.role === 'sales' ? 'seller' : 'architect')
      );
      setCompany(currentUser.company || '');
      setCaurcau(currentUser.caurcau || '');
      setCity(currentUser.city || '');
      setStateUf(currentUser.state || '');
      setAvatarUrl(currentUser.avatarUrl || '');
    }
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="py-20 px-6 bg-[#F7F6F2] min-h-[75vh] flex items-center justify-center">
        <div className="max-w-md w-full bg-white p-8 rounded border border-[#D9D1C5] text-center space-y-5 shadow-xs">
          <User className="w-8 h-8 text-[#A58A60] mx-auto" />
          <div className="space-y-2">
            <h1 className="font-serif text-2xl text-[#242424]">Minha Conta</h1>
            <p className="text-sm text-[#5A5752] leading-relaxed">
              Entre com sua conta Google ou e-mail cadastrado para gerenciar seus dados, seu perfil e suas bibliotecas pessoais.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCurrentView('login')}
            className="w-full py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors cursor-pointer"
          >
            Entrar ou Fazer Primeiro Cadastro
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      await updateCurrentUser({
        name: name.trim(),
        phone: phone.trim(),
        professionalType,
        company: company.trim(),
        caurcau: caurcau.trim(),
        city: city.trim(),
        state: stateUf.trim(),
        avatarUrl: avatarUrl.trim(),
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAvatar(true);
    try {
      const res = await uploadImageAsset(file);
      setAvatarUrl(res.url);
      showToast('Foto de perfil carregada. Clique em "Salvar Dados" para confirmar.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao enviar foto.');
    } finally {
      setIsUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const openCreateLibraryModal = () => {
    setEditingLibrary(null);
    setLibName('');
    setLibDesc('');
    setLibCover(CURATED_COVERS[0]);
    setLibVisibility('private');
    setLibModalOpen(true);
  };

  const openEditLibraryModal = (lib: Library) => {
    setEditingLibrary(lib);
    setLibName(lib.name);
    setLibDesc(lib.description);
    setLibCover(lib.coverImage);
    setLibVisibility(lib.visibility);
    setLibModalOpen(true);
  };

  const handleSaveLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libName.trim()) return;
    setIsSavingLib(true);
    try {
      if (editingLibrary) {
        await updateLibrary(editingLibrary.id, {
          name: libName.trim(),
          description: libDesc.trim(),
          coverImage: libCover.trim(),
          visibility: libVisibility,
        });
      } else {
        await createLibrary({
          name: libName.trim(),
          description: libDesc.trim(),
          coverImage: libCover.trim(),
          visibility: libVisibility,
        });
      }
      setLibModalOpen(false);
    } finally {
      setIsSavingLib(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingCover(true);
    try {
      const res = await uploadImageAsset(file);
      setLibCover(res.url);
      showToast('Capa enviada para o servidor.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Erro ao enviar capa.');
    } finally {
      setIsUploadingCover(false);
      e.target.value = '';
    }
  };

  const getInitials = (fullName: string) =>
    fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');

  const profLabel = professionalType === 'seller' ? 'Vendedor' : 'Arquiteto';

  return (
    <div className="py-12 lg:py-16 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-10">
        {/* Top Account Header */}
        <div className="bg-white rounded border border-[#D9D1C5]/60 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-full bg-[#EFECE6] border border-[#D9D1C5] overflow-hidden flex items-center justify-center shrink-0">
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-serif text-xl text-[#242424] font-semibold">
                  {getInitials(currentUser.name)}
                </span>
              )}
            </div>

            <div className="space-y-1">
              <div className="text-xs uppercase tracking-[0.22em] text-[#8C734B] font-semibold">
                Minha Conta · Área Pessoal
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl text-[#242424] font-normal">
                {currentUser.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-sm text-[#5A5752]">
                <span>{currentUser.email}</span>
                <span>·</span>
                <span className="text-[#242424] font-medium">{profLabel}</span>
                {currentUser.role === 'admin' && (
                  <>
                    <span>·</span>
                    <span className="text-[#8C734B] font-medium">Administrador Oficial</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {currentUser.role === 'admin' && (
              <button
                type="button"
                onClick={() => setCurrentView('admin-dashboard')}
                className="px-4 py-2.5 border border-[#D9D1C5] hover:border-[#A58A60] text-[#242424] text-xs uppercase tracking-wider rounded flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Shield className="w-4 h-4 text-[#8C734B]" />
                <span>Painel Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCurrentView('catalog')}
              className="px-4 py-2.5 border border-[#D9D1C5] hover:border-[#242424] text-[#242424] text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
            >
              Explorar Catálogo
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2.5 border border-red-200 hover:bg-red-50 text-red-700 text-xs uppercase tracking-wider rounded flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair da Conta</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-[#D9D1C5]/60 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('libraries')}
            className={`px-5 py-3 text-xs sm:text-sm uppercase tracking-[0.12em] font-medium border-b-2 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'libraries'
                ? 'border-[#A58A60] text-[#242424]'
                : 'border-transparent text-[#5A5752] hover:text-[#242424]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Minhas Bibliotecas ({myLibraries.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`px-5 py-3 text-xs sm:text-sm uppercase tracking-[0.12em] font-medium border-b-2 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-[#A58A60] text-[#242424]'
                : 'border-transparent text-[#5A5752] hover:text-[#242424]'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Meus Dados & Perfil Profissional</span>
          </button>
        </div>

        {/* TAB 1: MINHAS BIBLIOTECAS */}
        {activeTab === 'libraries' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-serif text-2xl text-[#242424]">Minhas Bibliotecas</h2>
                <p className="text-sm text-[#5A5752]">
                  Monte pastas com os móveis favoritos do catálogo. As bibliotecas públicas ficam visíveis na página Bibliotecas; as privadas só você pode ver.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateLibraryModal}
                className="px-5 py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded flex items-center gap-2 transition-colors shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Criar Biblioteca</span>
              </button>
            </div>

            {myLibraries.length === 0 ? (
              <div className="bg-white rounded border border-[#D9D1C5]/60 p-12 text-center space-y-4">
                <BookOpen className="w-8 h-8 text-[#A58A60] mx-auto" />
                <h3 className="font-serif text-2xl text-[#242424]">Nenhuma biblioteca criada ainda</h3>
                <p className="text-sm text-[#5A5752] max-w-md mx-auto leading-relaxed">
                  Crie sua primeira biblioteca para guardar móveis favoritos, organizar listas por ambiente e compartilhar com clientes.
                </p>
                <button
                  type="button"
                  onClick={openCreateLibraryModal}
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
                >
                  Criar Primeira Biblioteca
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myLibraries.map((lib) => (
                  <div
                    key={lib.id}
                    className="bg-white rounded border border-[#D9D1C5]/60 overflow-hidden flex flex-col justify-between shadow-xs"
                  >
                    <div>
                      <div
                        onClick={() => navigateToLibrary(lib.id, false)}
                        className="relative aspect-[16/10] bg-[#EFECE6] overflow-hidden cursor-pointer group"
                      >
                        <img
                          src={lib.coverImage}
                          alt={lib.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-xs text-xs uppercase tracking-wider font-medium text-[#242424] flex items-center gap-1 shadow-xs">
                          {lib.visibility === 'public' ? (
                            <>
                              <Globe className="w-3.5 h-3.5 text-[#8C734B]" />
                              <span>Pública</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5 text-[#242424]" />
                              <span>Privada</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="p-5 space-y-2">
                        <div className="flex items-center justify-between text-xs text-[#5A5752]">
                          <span>
                            {lib.productCount} {lib.productCount === 1 ? 'móvel' : 'móveis'}
                          </span>
                          <span>{new Date(lib.updatedAt).toLocaleDateString('pt-BR')}</span>
                        </div>
                        <h3
                          onClick={() => navigateToLibrary(lib.id, false)}
                          className="font-serif text-xl text-[#242424] hover:text-[#8C734B] transition-colors cursor-pointer"
                        >
                          {lib.name}
                        </h3>
                        {lib.description && (
                          <p className="text-sm text-[#5A5752] line-clamp-2">
                            {lib.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="p-4 pt-3 border-t border-[#F7F6F2] space-y-2.5 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => navigateToLibrary(lib.id, false)}
                          className="px-3 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white rounded font-medium text-center transition-colors cursor-pointer"
                        >
                          Gerenciar Móveis
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditLibraryModal(lib)}
                          className="px-3 py-2.5 border border-[#D9D1C5] hover:border-[#242424] text-[#242424] rounded flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateLibrary(lib.id, {
                              visibility: lib.visibility === 'public' ? 'private' : 'public',
                            })
                          }
                          className="text-xs text-[#5A5752] hover:text-[#242424] underline cursor-pointer"
                        >
                          {lib.visibility === 'public' ? 'Mudar para Privada' : 'Tornar Pública'}
                        </button>

                        <div className="flex items-center gap-3">
                          {lib.visibility === 'public' && (
                            <button
                              type="button"
                              onClick={() => navigateToLibrary(lib.id, true)}
                              className="text-xs text-[#8C734B] hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Ver como visitante</span>
                            </button>
                          )}
                          {confirmDeleteId === lib.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteLibrary(lib.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="text-xs text-red-700 font-semibold underline cursor-pointer"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-xs text-[#5A5752] cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(lib.id)}
                              className="text-xs text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Excluir</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MEUS DADOS & PERFIL PROFISSIONAL */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleSaveProfile}
              className="lg:col-span-8 bg-white rounded border border-[#D9D1C5]/60 p-6 sm:p-8 space-y-6 shadow-xs text-sm"
            >
              <div className="border-b border-[#F7F6F2] pb-4">
                <h2 className="font-serif text-2xl text-[#242424]">Meus Dados e Perfil Profissional</h2>
                <p className="text-sm text-[#5A5752] mt-1">
                  Essas informações identificam você nas suas bibliotecas públicas e nas ferramentas de atendimento da ORO CASA.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                  />
                </div>

                <div>
                  <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                    E-mail (Google / Conta)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={currentUser.email}
                    className="w-full p-2.5 bg-[#EFECE6] border border-[#D9D1C5]/60 rounded text-[#5A5752] text-sm cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                    Telefone (opcional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(65) 99999-9999"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                  />
                </div>

                <div>
                  <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                    Escritório / Empresa
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Nome do escritório ou loja"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                  />
                </div>
              </div>

              {/* Professional Type Selector */}
              <div className="space-y-2 pt-2">
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] font-medium">
                  Meu Perfil Profissional *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setProfessionalType('architect')}
                    className={`p-4 rounded border text-left transition-colors cursor-pointer ${
                      professionalType === 'architect'
                        ? 'border-[#A58A60] bg-[#F7F6F2]'
                        : 'border-[#D9D1C5] bg-white hover:border-[#242424]'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-medium text-[#242424] text-sm">
                      <Compass className="w-4 h-4 text-[#8C734B]" />
                      <span>Arquiteto(a) / Designer</span>
                    </div>
                    <p className="text-xs text-[#5A5752] mt-1 leading-relaxed">
                      Escolha de móveis, listas para clientes e download de blocos 3D.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProfessionalType('seller')}
                    className={`p-4 rounded border text-left transition-colors cursor-pointer ${
                      professionalType === 'seller'
                        ? 'border-[#A58A60] bg-[#F7F6F2]'
                        : 'border-[#D9D1C5] bg-white hover:border-[#242424]'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-medium text-[#242424] text-sm">
                      <Briefcase className="w-4 h-4 text-[#8C734B]" />
                      <span>Vendedor(a) / Consultor</span>
                    </div>
                    <p className="text-xs text-[#5A5752] mt-1 leading-relaxed">
                      Listas de móveis para clientes, tabelas de valores e apresentações personalizadas.
                    </p>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {professionalType === 'architect' && (
                  <div>
                    <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                      Registro CAU / CREA
                    </label>
                    <input
                      type="text"
                      value={caurcau}
                      onChange={(e) => setCaurcau(e.target.value)}
                      placeholder="Ex: CAU A142890-MT"
                      className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                    Cidade
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Cuiabá"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                  />
                </div>

                <div>
                  <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                    UF
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    value={stateUf}
                    onChange={(e) => setStateUf(e.target.value.toUpperCase())}
                    placeholder="MT"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                  Foto de Perfil
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="URL da foto ou envie uma imagem"
                    className="flex-1 p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                  />
                  <label className="px-3.5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white rounded flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors text-xs uppercase tracking-wider font-medium">
                    {isUploadingAvatar ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    <span>Enviar Foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#F7F6F2]">
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="px-6 py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded flex items-center gap-2 transition-colors cursor-pointer"
                >
                  {isSavingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Salvar Dados Cadastrais</span>
                </button>
              </div>
            </form>

            {/* Right Sidebar: Governance & Privacy Notes */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded border border-[#D9D1C5]/60 p-6 space-y-3">
                <h3 className="font-serif text-lg text-[#242424]">Privacidade & Segurança</h3>
                <p className="text-sm text-[#5A5752] leading-relaxed">
                  Suas bibliotecas privadas são protegidas: apenas você consegue visualizar as pastas marcadas como <strong>Privadas</strong>.
                </p>
              </div>

              <div className="bg-white rounded border border-[#D9D1C5]/60 p-6 space-y-3">
                <h3 className="font-serif text-lg text-[#242424]">Catálogo Oficial</h3>
                <p className="text-sm text-[#5A5752] leading-relaxed">
                  Todos os móveis salvos nas suas bibliotecas ficam sempre atualizados com as medidas, materiais e modelos 3D oficiais da ORO CASA.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Library Modal */}
      {libModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
          onMouseDown={(e) => {
            libBackdropDownRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (libBackdropDownRef.current && e.target === e.currentTarget) {
              setLibModalOpen(false);
            }
            libBackdropDownRef.current = false;
          }}
        >
          <div
            className="bg-white rounded max-w-lg w-full max-h-[90vh] overflow-y-auto border border-[#D9D1C5] shadow-2xl p-6 sm:p-8 space-y-5 my-auto"
          >
            <div className="flex items-center justify-between border-b border-[#D9D1C5]/40 pb-3">
              <h3 className="font-serif text-2xl text-[#242424]">
                {editingLibrary ? 'Editar Biblioteca' : 'Criar Nova Biblioteca'}
              </h3>
              <button
                type="button"
                onClick={() => setLibModalOpen(false)}
                className="text-[#5A5752] hover:text-[#242424] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLibrary} className="space-y-4 text-sm">
              <div>
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                  Nome da Biblioteca *
                </label>
                <input
                  type="text"
                  required
                  value={libName}
                  onChange={(e) => setLibName(e.target.value)}
                  placeholder="Ex: Casa Goiabeiras — Sala de Estar"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                />
              </div>

              <div>
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                  Descrição
                </label>
                <textarea
                  rows={3}
                  value={libDesc}
                  onChange={(e) => setLibDesc(e.target.value)}
                  placeholder="Descreva o estilo ou o ambiente desta lista..."
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] font-medium">
                  Imagem de Capa
                </label>
                <div className="aspect-[16/9] rounded overflow-hidden bg-[#EFECE6] border border-[#D9D1C5]">
                  <img
                    src={libCover}
                    alt="Prévia da capa"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={libCover}
                    onChange={(e) => setLibCover(e.target.value)}
                    placeholder="URL da imagem de capa"
                    className="flex-1 p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                  />
                  <label className="px-3 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white rounded flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors text-xs uppercase tracking-wider font-medium">
                    {isUploadingCover ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    <span>Enviar Foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCoverUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {CURATED_COVERS.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLibCover(imgUrl)}
                      className={`aspect-[16/10] rounded overflow-hidden border-2 cursor-pointer ${
                        libCover === imgUrl ? 'border-[#A58A60]' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] font-medium">
                  Configuração de Privacidade
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setLibVisibility('private')}
                    className={`p-3 rounded border text-left transition-colors cursor-pointer ${
                      libVisibility === 'private'
                        ? 'border-[#242424] bg-[#242424] text-white'
                        : 'border-[#D9D1C5] bg-[#F7F6F2] text-[#242424]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-medium text-sm">
                      <Lock className="w-4 h-4" />
                      <span>Privada</span>
                    </div>
                    <p className="text-xs opacity-85 mt-0.5">Somente você vê</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLibVisibility('public')}
                    className={`p-3 rounded border text-left transition-colors cursor-pointer ${
                      libVisibility === 'public'
                        ? 'border-[#A58A60] bg-[#A58A60] text-white'
                        : 'border-[#D9D1C5] bg-[#F7F6F2] text-[#242424]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-medium text-sm">
                      <Globe className="w-4 h-4" />
                      <span>Pública</span>
                    </div>
                    <p className="text-xs opacity-85 mt-0.5">Aberta em Bibliotecas</p>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F7F6F2]">
                <button
                  type="button"
                  onClick={() => setLibModalOpen(false)}
                  className="px-4 py-2 text-sm text-[#5A5752] hover:text-[#242424] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingLib}
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isSavingLib && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingLibrary ? 'Salvar Alterações' : 'Criar Biblioteca'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
