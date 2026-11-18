import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { 
  Menu, 
  X, 
  Bookmark, 
  Scale, 
  User, 
  Shield, 
  LogOut, 
  FolderKanban, 
  FileText,
  ChevronDown,
  Box,
  BookOpen
} from 'lucide-react';
import { UserRole } from '../../types/index.ts';
import { OroCasaLogo } from '../common/OroCasaLogo.tsx';

export const Navbar: React.FC = () => {
  const { 
    currentView, 
    setCurrentView, 
    currentUser, 
    switchDemoRole, 
    logout,
    favorites, 
    comparatorIds 
  } = useApp();
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);

  const isPortalView = currentView.startsWith('portal-');
  const isAdminView = currentView.startsWith('admin-');

  const navLinks = [
    { label: 'Início', view: 'home' as const },
    { label: 'Coleção', view: 'catalog' as const },
    { label: 'Bibliotecas', view: 'libraries' as const },
    { label: 'Sobre a Oro Casa', view: 'about' as const },
    { label: 'Contato', view: 'contact' as const },
  ];

  const handleRoleSelect = (role: UserRole) => {
    switchDemoRole(role);
    setRoleDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F7F6F2]/90 backdrop-blur-md border-b border-[#D9D1C5]/40 transition-all duration-200">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Logo */}
        <button
          onClick={() => {
            setCurrentView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-left group cursor-pointer focus:outline-none flex items-center gap-3"
          aria-label="ORO casa Início"
        >
          <OroCasaLogo
            variant="dark"
            size="md"
            className="transition-opacity group-hover:opacity-80"
          />
        </button>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7 text-[13px] tracking-[0.1em] uppercase font-medium text-[#77746F] shrink-0">
          {navLinks.map((link) => (
            <button
              key={link.view}
              onClick={() => {
                setCurrentView(link.view);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`hover:text-[#242424] transition-colors py-1 relative cursor-pointer whitespace-nowrap shrink-0 ${
                currentView === link.view ? 'text-[#242424] font-semibold' : ''
              }`}
            >
              {link.label}
              {currentView === link.view && (
                <span className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-[#A58A60]" />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Actions & Professional Access */}
        <div className="hidden lg:flex items-center gap-4 shrink-0">
          {/* Quick utility: Compare & Wishlist */}
          {comparatorIds.length > 0 && (
            <button
              onClick={() => setCurrentView('portal-comparator')}
              className="flex items-center gap-1.5 text-xs text-[#77746F] hover:text-[#242424] px-2.5 py-1.5 rounded transition-colors"
              title="Comparador de Produtos"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Comparar ({comparatorIds.length})</span>
            </button>
          )}

          {favorites.length > 0 && (
            <button
              onClick={() => setCurrentView('portal-favorites')}
              className="flex items-center gap-1.5 text-xs text-[#77746F] hover:text-[#242424] px-2.5 py-1.5 rounded transition-colors"
              title="Favoritos Salvos"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Favoritos ({favorites.length})</span>
            </button>
          )}

          {/* User state or login button */}
          {currentUser ? (
            <div className="relative">
              <button
                onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                className="flex items-center gap-2.5 px-3 py-1.5 border border-[#D9D1C5] hover:border-[#A58A60] bg-white rounded text-xs text-[#242424] transition-colors cursor-pointer"
              >
                <div className="w-2 h-2 rounded-full bg-[#A58A60]" />
                <span className="font-medium max-w-[120px] truncate">{currentUser.name}</span>
                <span className="text-[10px] uppercase text-[#77746F] tracking-wider">
                  ({currentUser.role === 'architect' ? 'Arquiteto' : currentUser.role === 'sales' ? 'Vendedor' : 'Admin'})
                </span>
                <ChevronDown className="w-3 h-3 text-[#77746F]" />
              </button>

              {roleDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-[#D9D1C5] shadow-lg rounded p-2 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-[#F7F6F2]">
                    <p className="font-semibold text-[#242424]">{currentUser.name}</p>
                    <p className="text-[11px] text-[#77746F]">{currentUser.email}</p>
                    {currentUser.company && (
                      <p className="text-[10px] text-[#A58A60] mt-0.5">{currentUser.company}</p>
                    )}
                  </div>

                  <div className="py-1">
                    <button
                      onClick={() => {
                        setCurrentView('my-account');
                        setRoleDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#F7F6F2] rounded flex items-center gap-2 text-[#242424] font-medium"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#A58A60]" />
                      Minha Conta & Bibliotecas
                    </button>

                    {currentUser.role === 'admin' ? (
                      <>
                        <button
                          onClick={() => {
                            setCurrentView('admin-dashboard');
                            setRoleDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-1.5 hover:bg-[#F7F6F2] rounded flex items-center gap-2 text-[#242424]"
                        >
                          <Shield className="w-3.5 h-3.5 text-[#A58A60]" />
                          Painel Administrativo
                        </button>
                        <button
                          onClick={() => {
                            setCurrentView('admin-converter');
                            setRoleDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-1.5 hover:bg-[#F7F6F2] rounded flex items-center gap-2 text-[#242424]"
                        >
                          <Box className="w-3.5 h-3.5 text-[#A58A60]" />
                          Conversor SKP → GLB
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setCurrentView('portal-dashboard');
                            setRoleDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-1.5 hover:bg-[#F7F6F2] rounded flex items-center gap-2 text-[#242424]"
                        >
                          <User className="w-3.5 h-3.5 text-[#A58A60]" />
                          Meu Dashboard
                        </button>
                        <button
                          onClick={() => {
                            setCurrentView('portal-projects');
                            setRoleDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-1.5 hover:bg-[#F7F6F2] rounded flex items-center gap-2 text-[#242424]"
                        >
                          <FolderKanban className="w-3.5 h-3.5 text-[#A58A60]" />
                          Meus Projetos
                        </button>
                        <button
                          onClick={() => {
                            setCurrentView('portal-quotes');
                            setRoleDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-1.5 hover:bg-[#F7F6F2] rounded flex items-center gap-2 text-[#242424]"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#A58A60]" />
                          Meus Orçamentos
                        </button>
                      </>
                    )}
                  </div>

                  {/* Switch persona shortcut for easy evaluation */}
                  <div className="pt-2 border-t border-[#F7F6F2] text-[10px] text-[#77746F]">
                    <span className="block px-3 py-1 uppercase tracking-wider font-semibold">Alternar Perfil Demo:</span>
                    <button
                      onClick={() => handleRoleSelect('architect')}
                      className="w-full text-left px-3 py-1 hover:bg-[#F7F6F2] rounded"
                    >
                      Arquiteto (Camila Drummond)
                    </button>
                    <button
                      onClick={() => handleRoleSelect('sales')}
                      className="w-full text-left px-3 py-1 hover:bg-[#F7F6F2] rounded"
                    >
                      Vendedor (Lucas Santoro)
                    </button>
                    <button
                      onClick={() => handleRoleSelect('admin')}
                      className="w-full text-left px-3 py-1 hover:bg-[#F7F6F2] rounded"
                    >
                      Administrador (Henrique Valente)
                    </button>
                    <button
                      onClick={async () => {
                        await logout();
                        setRoleDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-1 hover:bg-[#F7F6F2] rounded text-red-600 flex items-center gap-1 mt-1 cursor-pointer"
                    >
                      <LogOut className="w-3 h-3" />
                      Sair da Conta (Modo Visitante)
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentView('login')}
                className="px-4 py-2 text-xs uppercase tracking-wider font-medium text-[#242424] hover:text-[#A58A60] transition-colors cursor-pointer"
              >
                Entrar
              </button>
              <button
                onClick={() => setCurrentView('login')}
                className="px-4 py-2 text-xs uppercase tracking-[0.15em] font-medium bg-[#242424] text-white hover:bg-[#A58A60] transition-colors rounded cursor-pointer"
              >
                Área Profissional
              </button>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="lg:hidden flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-[#242424] focus:outline-none cursor-pointer"
            aria-label="Abrir menu de navegação"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#F7F6F2] border-b border-[#D9D1C5] px-6 py-6 space-y-4">
          <nav className="flex flex-col gap-3 text-sm tracking-wider uppercase font-medium text-[#242424]">
            {navLinks.map((link) => (
              <button
                key={link.view}
                onClick={() => {
                  setCurrentView(link.view);
                  setMobileMenuOpen(false);
                }}
                className="text-left py-2 border-b border-[#D9D1C5]/30 hover:text-[#A58A60]"
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="pt-4 border-t border-[#D9D1C5]/50 flex flex-col gap-3">
            {currentUser ? (
              <div className="space-y-2">
                <div className="text-xs text-[#77746F]">
                  Conectado como: <strong className="text-[#242424]">{currentUser.name}</strong> ({currentUser.role})
                </div>
                <button
                  onClick={() => {
                    setCurrentView('my-account');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 text-xs tracking-wider uppercase border border-[#242424] text-[#242424] rounded text-center font-medium"
                >
                  Minha Conta & Bibliotecas
                </button>
                {currentUser.role === 'admin' ? (
                  <div className="space-y-2">
                    <button
                      onClick={() => {
                        setCurrentView('admin-dashboard');
                        setMobileMenuOpen(false);
                      }}
                      className="w-full py-2.5 text-xs tracking-wider uppercase bg-[#242424] text-white rounded text-center"
                    >
                      Painel Administrativo
                    </button>
                    <button
                      onClick={() => {
                        setCurrentView('admin-converter');
                        setMobileMenuOpen(false);
                      }}
                      className="w-full py-2.5 text-xs tracking-wider uppercase bg-[#A58A60] text-white rounded text-center font-medium"
                    >
                      Conversor SKP → GLB
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setCurrentView('portal-dashboard');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full py-2.5 text-xs tracking-wider uppercase bg-[#242424] text-white rounded text-center"
                  >
                    Meu Dashboard Profissional
                  </button>
                )}
                <button
                  onClick={async () => {
                    await logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2 text-xs tracking-wider uppercase text-red-600 text-center cursor-pointer"
                >
                  Sair da Conta (Modo Visitante)
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => {
                    setCurrentView('login');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 text-xs tracking-wider uppercase bg-[#242424] text-white rounded text-center"
                >
                  Acessar Área Profissional
                </button>
                <div className="text-center pt-2">
                  <span className="text-xs text-[#77746F]">Acesso Rápido de Teste: </span>
                  <div className="flex justify-center gap-3 mt-1 text-xs">
                    <button onClick={() => handleRoleSelect('architect')} className="underline text-[#A58A60]">Arquiteto</button>
                    <button onClick={() => handleRoleSelect('sales')} className="underline text-[#A58A60]">Vendedor</button>
                    <button onClick={() => handleRoleSelect('admin')} className="underline text-[#A58A60]">Admin</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
