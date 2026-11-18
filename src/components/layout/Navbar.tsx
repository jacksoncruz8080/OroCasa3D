import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import {
  Menu,
  X,
  Star,
  Scale,
  User,
  Shield,
  LogOut,
  FolderKanban,
  FileText,
  ChevronDown,
  Box,
  BookOpen,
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
    comparatorIds,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [showDemoSwitcher, setShowDemoSwitcher] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setRoleDropdownOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRoleDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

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
    setShowDemoSwitcher(false);
    setMobileMenuOpen(false);
  };

  const navigateAndClose = (view: Parameters<typeof setCurrentView>[0]) => {
    setCurrentView(view);
    setRoleDropdownOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const roleLabel =
    currentUser?.role === 'architect'
      ? 'Arquiteto'
      : currentUser?.role === 'sales'
        ? 'Vendedor'
        : 'Admin';

  return (
    <header className="sticky top-0 z-40 bg-[#F7F6F2]/95 backdrop-blur-md border-b border-[#D9D1C5]/40 transition-all duration-200">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Logo */}
        <button
          onClick={() => navigateAndClose('home')}
          className="text-left group cursor-pointer focus:outline-none flex items-center gap-3 shrink-0"
          aria-label="ORO casa Início"
        >
          <OroCasaLogo
            variant="dark"
            size="md"
            className="transition-opacity group-hover:opacity-80"
          />
        </button>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm tracking-[0.06em] uppercase font-medium text-[#5A5752] shrink-0">
          {navLinks.map((link) => (
            <button
              key={link.view}
              onClick={() => navigateAndClose(link.view)}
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

        {/* Zone 3: Actions & Account Access */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {currentUser && comparatorIds.length > 0 && (
            <button
              onClick={() => navigateAndClose('portal-comparator')}
              className="flex items-center gap-1.5 text-sm font-medium text-[#5A5752] hover:text-[#242424] px-2.5 py-1.5 rounded transition-colors cursor-pointer"
              title="Comparador de Produtos"
            >
              <Scale className="w-4 h-4 text-[#A58A60]" />
              <span>Comparar ({comparatorIds.length})</span>
            </button>
          )}

          {currentUser && favorites.length > 0 && (
            <button
              onClick={() => navigateAndClose('portal-favorites')}
              className="flex items-center gap-1.5 text-sm font-medium text-[#5A5752] hover:text-[#242424] px-2.5 py-1.5 rounded transition-colors cursor-pointer"
              title="Favoritos Salvos"
            >
              <Star className="w-4 h-4 fill-[#A58A60] text-[#A58A60]" />
              <span>Favoritos ({favorites.length})</span>
            </button>
          )}

          {currentUser ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setRoleDropdownOpen((prev) => !prev)}
                aria-expanded={roleDropdownOpen}
                className="flex items-center gap-2.5 px-3.5 py-2 border border-[#D9D1C5] hover:border-[#A58A60] bg-white rounded text-sm text-[#242424] transition-colors cursor-pointer"
              >
                <div className="w-2 h-2 rounded-full bg-[#A58A60]" />
                <span className="font-medium max-w-[130px] truncate">{currentUser.name}</span>
                <span className="text-xs uppercase text-[#5A5752] tracking-wider">
                  ({roleLabel})
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#5A5752] transition-transform ${
                    roleDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {roleDropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-[#D9D1C5] shadow-lg rounded p-2 z-50 text-sm">
                  <div className="px-3 py-2.5 border-b border-[#F7F6F2]">
                    <p className="font-semibold text-[#242424]">{currentUser.name}</p>
                    <p className="text-xs text-[#5A5752] truncate">{currentUser.email}</p>
                    {currentUser.company && (
                      <p className="text-xs text-[#8C734B] mt-0.5">{currentUser.company}</p>
                    )}
                  </div>

                  <div className="py-1.5 space-y-0.5">
                    {currentUser.role === 'admin' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => navigateAndClose('admin-dashboard')}
                          className="w-full text-left px-3 py-2 hover:bg-[#F7F6F2] rounded flex items-center gap-2.5 text-[#242424] font-medium cursor-pointer"
                        >
                          <Shield className="w-4 h-4 text-[#A58A60]" />
                          <span>Painel Administrativo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateAndClose('admin-converter')}
                          className="w-full text-left px-3 py-2 hover:bg-[#F7F6F2] rounded flex items-center gap-2.5 text-[#242424] cursor-pointer"
                        >
                          <Box className="w-4 h-4 text-[#A58A60]" />
                          <span>Conversor SKP → GLB</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => navigateAndClose('portal-dashboard')}
                          className="w-full text-left px-3 py-2 hover:bg-[#F7F6F2] rounded flex items-center gap-2.5 text-[#242424] font-medium cursor-pointer"
                        >
                          <User className="w-4 h-4 text-[#A58A60]" />
                          <span>Minha Área Inicial</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateAndClose('portal-projects')}
                          className="w-full text-left px-3 py-2 hover:bg-[#F7F6F2] rounded flex items-center gap-2.5 text-[#242424] cursor-pointer"
                        >
                          <FolderKanban className="w-4 h-4 text-[#A58A60]" />
                          <span>Meus Projetos</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateAndClose('portal-quotes')}
                          className="w-full text-left px-3 py-2 hover:bg-[#F7F6F2] rounded flex items-center gap-2.5 text-[#242424] cursor-pointer"
                        >
                          <FileText className="w-4 h-4 text-[#A58A60]" />
                          <span>Meus Orçamentos</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => navigateAndClose('my-account')}
                      className="w-full text-left px-3 py-2 hover:bg-[#F7F6F2] rounded flex items-center gap-2.5 text-[#242424] cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4 text-[#A58A60]" />
                      <span>Minha Conta & Bibliotecas</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateAndClose('portal-favorites')}
                      className="w-full text-left px-3 py-2 hover:bg-[#F7F6F2] rounded flex items-center justify-between text-[#242424] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Star className="w-4 h-4 text-[#A58A60]" />
                        <span>Meus Favoritos</span>
                      </span>
                      {favorites.length > 0 && (
                        <span className="text-xs font-mono text-[#8C734B] font-semibold">
                          {favorites.length}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateAndClose('portal-comparator')}
                      className="w-full text-left px-3 py-2 hover:bg-[#F7F6F2] rounded flex items-center justify-between text-[#242424] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Scale className="w-4 h-4 text-[#A58A60]" />
                        <span>Comparar Móveis</span>
                      </span>
                      {comparatorIds.length > 0 && (
                        <span className="text-xs font-mono text-[#8C734B] font-semibold">
                          {comparatorIds.length}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Collapsible Demo Switcher + Logout */}
                  <div className="pt-2 border-t border-[#F7F6F2] space-y-1">
                    <button
                      type="button"
                      onClick={() => setShowDemoSwitcher((prev) => !prev)}
                      className="w-full text-left px-3 py-1.5 text-xs text-[#5A5752] hover:text-[#242424] hover:bg-[#F7F6F2] rounded flex items-center justify-between cursor-pointer"
                    >
                      <span>Trocar perfil de teste (Demo)</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          showDemoSwitcher ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {showDemoSwitcher && (
                      <div className="bg-[#F7F6F2]/80 rounded p-1.5 space-y-1 text-xs">
                        <button
                          type="button"
                          onClick={() => handleRoleSelect('architect')}
                          className="w-full text-left px-2.5 py-1.5 hover:bg-white rounded text-[#242424] cursor-pointer"
                        >
                          Arquiteto (Camila Drummond)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRoleSelect('sales')}
                          className="w-full text-left px-2.5 py-1.5 hover:bg-white rounded text-[#242424] cursor-pointer"
                        >
                          Vendedor (Lucas Santoro)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRoleSelect('admin')}
                          className="w-full text-left px-2.5 py-1.5 hover:bg-white rounded text-[#242424] cursor-pointer"
                        >
                          Administrador (Henrique Valente)
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={async () => {
                        await logout();
                        setRoleDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-red-50 rounded text-red-700 font-medium flex items-center gap-2 text-sm cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sair da Conta</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigateAndClose('login')}
              className="px-5 py-2.5 text-xs uppercase tracking-[0.14em] font-medium bg-[#242424] text-white hover:bg-[#A58A60] transition-colors rounded flex items-center gap-2 cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>Entrar na Conta</span>
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="lg:hidden flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="px-3 py-2 border border-[#D9D1C5] bg-white rounded text-[#242424] focus:outline-none cursor-pointer flex items-center gap-1.5 text-xs uppercase tracking-wider font-medium"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu de navegação'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            <span>{mobileMenuOpen ? 'Fechar' : 'Menu'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#F7F6F2] border-b border-[#D9D1C5] px-6 py-6 space-y-5 max-h-[85vh] overflow-y-auto">
          <nav className="flex flex-col gap-1 text-sm tracking-wider uppercase font-medium text-[#242424]">
            {navLinks.map((link) => (
              <button
                key={link.view}
                onClick={() => navigateAndClose(link.view)}
                className={`text-left py-2.5 px-2 rounded border-b border-[#D9D1C5]/30 hover:text-[#A58A60] cursor-pointer ${
                  currentView === link.view ? 'text-[#8C734B] font-semibold' : ''
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="pt-3 border-t border-[#D9D1C5]/50 flex flex-col gap-3">
            {currentUser ? (
              <div className="space-y-3">
                <div className="px-3 py-2.5 bg-white rounded border border-[#D9D1C5]/60 text-sm">
                  <div className="text-xs text-[#5A5752]">Conectado como ({roleLabel}):</div>
                  <strong className="text-[#242424] font-medium">{currentUser.name}</strong>
                </div>

                {currentUser.role === 'admin' ? (
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => navigateAndClose('admin-dashboard')}
                      className="w-full py-2.5 px-4 text-xs tracking-wider uppercase bg-[#242424] text-white rounded font-medium flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Shield className="w-4 h-4" />
                      <span>Painel Administrativo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateAndClose('admin-converter')}
                      className="w-full py-2.5 px-4 text-xs tracking-wider uppercase bg-[#A58A60] text-white rounded font-medium flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Box className="w-4 h-4" />
                      <span>Conversor SKP → GLB</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => navigateAndClose('portal-dashboard')}
                      className="w-full py-2.5 px-4 text-xs tracking-wider uppercase bg-[#242424] text-white rounded font-medium flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <User className="w-4 h-4" />
                      <span>Minha Área Inicial</span>
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => navigateAndClose('portal-projects')}
                        className="py-2.5 px-3 bg-white border border-[#D9D1C5] text-[#242424] rounded text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <FolderKanban className="w-4 h-4 text-[#A58A60]" />
                        <span>Meus Projetos</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateAndClose('portal-quotes')}
                        className="py-2.5 px-3 bg-white border border-[#D9D1C5] text-[#242424] rounded text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-4 h-4 text-[#A58A60]" />
                        <span>Orçamentos</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => navigateAndClose('portal-favorites')}
                    className="py-2.5 px-3 bg-white border border-[#D9D1C5] text-[#242424] rounded text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Star className="w-4 h-4 fill-[#A58A60] text-[#A58A60]" />
                    <span>Favoritos ({favorites.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateAndClose('portal-comparator')}
                    className="py-2.5 px-3 bg-white border border-[#D9D1C5] text-[#242424] rounded text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Scale className="w-4 h-4 text-[#A58A60]" />
                    <span>Comparar ({comparatorIds.length})</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => navigateAndClose('my-account')}
                  className="w-full py-2.5 px-4 text-xs tracking-wider uppercase border border-[#242424] bg-white text-[#242424] rounded font-medium flex items-center justify-center gap-2 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#A58A60]" />
                  <span>Minha Conta & Bibliotecas</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 text-xs tracking-wider uppercase text-red-700 font-medium text-center cursor-pointer hover:bg-red-50 rounded"
                >
                  Sair da Conta
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => navigateAndClose('login')}
                  className="w-full py-3 text-xs tracking-wider uppercase bg-[#242424] hover:bg-[#A58A60] text-white rounded font-medium flex items-center justify-center gap-2 cursor-pointer"
                >
                  <User className="w-4 h-4" />
                  <span>Entrar na Conta</span>
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setShowDemoSwitcher((prev) => !prev)}
                    className="text-xs text-[#5A5752] hover:text-[#242424] underline cursor-pointer"
                  >
                    {showDemoSwitcher ? 'Ocultar contas de teste' : 'Testar sem criar conta (Demo)'}
                  </button>
                  {showDemoSwitcher && (
                    <div className="flex justify-center gap-3 mt-2 text-xs font-medium">
                      <button onClick={() => handleRoleSelect('architect')} className="underline text-[#8C734B] cursor-pointer">
                        Arquiteto
                      </button>
                      <button onClick={() => handleRoleSelect('sales')} className="underline text-[#8C734B] cursor-pointer">
                        Vendedor
                      </button>
                      <button onClick={() => handleRoleSelect('admin')} className="underline text-[#8C734B] cursor-pointer">
                        Admin
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
