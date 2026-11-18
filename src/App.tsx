import React from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { Navbar } from './components/layout/Navbar.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { Hero } from './components/public/Hero.tsx';
import { CategoriesSection } from './components/public/CategoriesSection.tsx';
import { EditorialSection } from './components/public/EditorialSection.tsx';
import { FeaturedProducts } from './components/public/FeaturedProducts.tsx';
import { LibrariesHighlightSection } from './components/public/LibrariesHighlightSection.tsx';
import { ProfessionalCallout } from './components/public/ProfessionalCallout.tsx';
import { CatalogView } from './components/public/CatalogView.tsx';
import { ProductDetailView } from './components/public/ProductDetailView.tsx';
import { AboutView } from './components/public/AboutView.tsx';
import { ContactView } from './components/public/ContactView.tsx';
import { LoginView } from './components/auth/LoginView.tsx';
import { RegisterArchitectView } from './components/auth/RegisterArchitectView.tsx';
import { PortalDashboard } from './components/portal/PortalDashboard.tsx';
import { PortalComparator } from './components/portal/PortalComparator.tsx';
import { PortalFavorites } from './components/portal/PortalFavorites.tsx';
import { PortalProjects } from './components/portal/PortalProjects.tsx';
import { ProjectDetailView } from './components/portal/ProjectDetailView.tsx';
import { PortalQuotes } from './components/portal/PortalQuotes.tsx';
import { QuoteDetailView } from './components/portal/QuoteDetailView.tsx';
import { AdminPanel } from './components/admin/AdminPanel.tsx';
import { SkpConverterView } from './components/admin/SkpConverterView.tsx';
import { LibrariesExploreView } from './components/libraries/LibrariesExploreView.tsx';
import { LibraryDetailView } from './components/libraries/LibraryDetailView.tsx';
import { AddToLibraryModal } from './components/libraries/AddToLibraryModal.tsx';
import { MyAccountView } from './components/account/MyAccountView.tsx';
import { Check, Shield, UserCheck, X } from 'lucide-react';
import { UserRole } from './types/index.ts';

const AppContent: React.FC = () => {
  const { currentView, setCurrentView, currentUser, switchDemoRole, toastMessage, dismissToast } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#242424] selection:bg-[#D9D1C5]">
      {/* Top Navbar */}
      <Navbar />

      {/* Main Content Router */}
      <main className="flex-1">
        {currentView === 'home' && (
          <>
            <Hero />
            <CategoriesSection />
            <EditorialSection />
            <FeaturedProducts />
            <LibrariesHighlightSection />
            <ProfessionalCallout />
          </>
        )}

        {(currentView === 'catalog' || currentView === 'portal-catalog') && (
          <CatalogView />
        )}

        {currentView === 'product-detail' && (
          <ProductDetailView />
        )}

        {currentView === 'libraries' && (
          <LibrariesExploreView />
        )}

        {currentView === 'library-detail' && (
          <LibraryDetailView />
        )}

        {currentView === 'my-account' && (
          <MyAccountView />
        )}

        {currentView === 'about' && (
          <AboutView />
        )}

        {currentView === 'contact' && (
          <ContactView />
        )}

        {currentView === 'login' && (
          <LoginView />
        )}

        {currentView === 'register-architect' && (
          <RegisterArchitectView />
        )}

        {currentView === 'portal-dashboard' && (
          <PortalDashboard />
        )}

        {currentView === 'portal-comparator' && (
          <PortalComparator />
        )}

        {currentView === 'portal-favorites' && (
          <PortalFavorites />
        )}

        {currentView === 'portal-projects' && (
          <PortalProjects />
        )}

        {currentView === 'portal-project-detail' && (
          <ProjectDetailView />
        )}

        {currentView === 'portal-quotes' && (
          <PortalQuotes />
        )}

        {currentView === 'portal-quote-detail' && (
          <QuoteDetailView />
        )}

        {(currentView === 'admin-dashboard' || 
          currentView === 'admin-products' || 
          currentView === 'admin-users' || 
          currentView === 'admin-quotes') && (
          <AdminPanel />
        )}

        {currentView === 'admin-converter' && (
          <SkpConverterView />
        )}
      </main>

      {/* Footer (Hidden on formal quote printing) */}
      <div className="print:hidden">
        <Footer />
      </div>

      {/* Discrete Floating Role Switcher for Demonstration & Testing */}
      <div className="print:hidden fixed bottom-4 right-4 z-50 bg-[#242424]/95 text-white p-2.5 rounded-lg shadow-xl border border-[#383838] backdrop-blur-md text-xs flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#D9D1C5] font-light border-r border-white/20 pr-3">
          <span className="w-1.5 h-1.5 rounded-full bg-[#A58A60]" />
          <span>Perfil Ativo: <strong className="text-white font-medium capitalize">{currentUser ? currentUser.role : 'Visitante'}</strong></span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => switchDemoRole('guest')}
            className={`px-2.5 py-1 rounded text-[11px] transition-colors cursor-pointer ${
              !currentUser ? 'bg-[#A58A60] text-white font-medium' : 'hover:bg-white/10 text-white/80'
            }`}
            title="Navegar como Visitante Público (Sem preços)"
          >
            Visitante
          </button>

          <button
            onClick={() => switchDemoRole('architect')}
            className={`px-2.5 py-1 rounded text-[11px] transition-colors cursor-pointer ${
              currentUser?.role === 'architect' ? 'bg-[#A58A60] text-white font-medium' : 'hover:bg-white/10 text-white/80'
            }`}
            title="Navegar como Arquiteto (Preços, Projetos, 3D, Orçamentos)"
          >
            Arquiteto
          </button>

          <button
            onClick={() => switchDemoRole('sales')}
            className={`px-2.5 py-1 rounded text-[11px] transition-colors cursor-pointer ${
              currentUser?.role === 'sales' ? 'bg-[#A58A60] text-white font-medium' : 'hover:bg-white/10 text-white/80'
            }`}
            title="Navegar como Vendedor ORO CASA"
          >
            Vendedor
          </button>

          <button
            onClick={() => switchDemoRole('admin')}
            className={`px-2.5 py-1 rounded text-[11px] transition-colors cursor-pointer ${
              currentUser?.role === 'admin' ? 'bg-[#A58A60] text-white font-medium' : 'hover:bg-white/10 text-white/80'
            }`}
            title="Painel Administrativo Completo"
          >
            Admin
          </button>
        </div>
      </div>

      {/* Global Add To Library Modal */}
      <AddToLibraryModal />

      {/* Elegant Toast Notifications */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-24 right-4 sm:right-6 z-[80] max-w-sm bg-[#242424] text-white pl-4 pr-2.5 py-3 rounded shadow-2xl border border-[#A58A60] text-xs sm:text-sm flex items-center gap-2.5 animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <Check className="w-4 h-4 text-[#A58A60] shrink-0" />
          <span className="leading-snug flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Fechar aviso"
            title="Fechar aviso"
            className="p-1 text-white/75 hover:text-white hover:bg-white/10 rounded transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
