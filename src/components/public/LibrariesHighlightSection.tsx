import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowRight, BookOpen, Globe, Lock, Sparkles } from 'lucide-react';
import { LibraryCover } from '../libraries/LibraryCover.tsx';
import { OwnerAvatar } from '../common/OwnerAvatar.tsx';

export const LibrariesHighlightSection: React.FC = () => {
  const { publicLibraries, navigateToLibrary, setCurrentView, currentUser } = useApp();

  const previewLibraries = publicLibraries.slice(0, 3);

  const goToLibraries = () => {
    setCurrentView('libraries');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className="py-20 lg:py-24 bg-[#EFECE6] border-b border-[#D9D1C5]/40">
      <div className="max-w-7xl mx-auto px-6 space-y-10">
        {/* Top Row: Editorial Intro + Prominent CTA */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="text-xs uppercase tracking-[0.25em] text-[#8C734B] font-semibold flex items-center gap-2">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Bibliotecas de Móveis</span>
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal tracking-tight">
              Salve seus móveis favoritos e explore coleções prontas
            </h2>
            <p className="text-sm sm:text-base text-[#5A5752] leading-relaxed font-normal">
              Guarde móveis em pastas organizadas por ambiente ou cliente — e veja as seleções públicas feitas por arquitetos e consultores da ORO CASA.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={goToLibraries}
              className="px-6 py-3.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs sm:text-sm uppercase tracking-[0.14em] font-medium rounded flex items-center gap-2.5 transition-colors shadow-xs cursor-pointer"
            >
              <span>Ir para Bibliotecas</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setCurrentView(currentUser ? 'my-account' : 'login');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-5 py-3.5 bg-white hover:bg-[#F7F6F2] text-[#242424] border border-[#D9D1C5] hover:border-[#242424] text-xs sm:text-sm uppercase tracking-[0.12em] font-medium rounded transition-colors cursor-pointer"
            >
              {currentUser ? 'Minhas Bibliotecas' : 'Criar Minha Lista'}
            </button>
          </div>
        </div>

        {/* Bottom Content: 3 Featured Public Libraries or 3 Simple Feature Cards */}
        {previewLibraries.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {previewLibraries.map((lib) => {
              const ownerName = lib.owner?.name || 'Profissional ORO CASA';
              const profileLabel = lib.owner?.professionalType === 'seller' ? 'Vendedor' : 'Arquiteto';

              return (
                <article
                  key={lib.id}
                  onClick={() => navigateToLibrary(lib.id)}
                  className="group bg-white rounded border border-[#D9D1C5]/60 hover:border-[#A58A60] overflow-hidden shadow-xs flex flex-col justify-between transition-all duration-300 cursor-pointer"
                >
                  <div className="relative aspect-[16/10] bg-[#EFECE6] overflow-hidden">
                    <LibraryCover
                      coverImage={lib.coverImage}
                      previewImages={lib.previewImages}
                      ownerName={ownerName}
                      alt={lib.name}
                      hoverZoom
                    />
                    <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-xs text-xs uppercase tracking-wider font-medium text-[#242424] shadow-xs">
                      {lib.productCount} {lib.productCount === 1 ? 'móvel' : 'móveis'}
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <OwnerAvatar
                          name={ownerName}
                          photoUrl={lib.owner?.photoUrl}
                          photoPosition={lib.owner?.photoPosition}
                          size="xs"
                        />
                        <div className="text-xs uppercase tracking-wider text-[#8C734B] font-medium truncate">
                          {ownerName} · {profileLabel}
                        </div>
                      </div>
                      <h3 className="font-serif text-xl text-[#242424] font-normal group-hover:text-[#8C734B] transition-colors">
                        {lib.name}
                      </h3>
                      {lib.description && (
                        <p className="text-sm text-[#5A5752] line-clamp-2 leading-relaxed">
                          {lib.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#F7F6F2] flex items-center justify-between text-xs font-medium">
                      <span className="text-[#5A5752] flex items-center gap-1">
                        <Globe className="w-3.5 h-3.5 text-[#8C734B]" />
                        <span>Coleção Pública</span>
                      </span>
                      <span className="text-[#242424] group-hover:text-[#8C734B] flex items-center gap-1 transition-colors">
                        <span>Abrir Coleção</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded border border-[#D9D1C5]/60 p-6 space-y-2.5 shadow-xs">
              <Sparkles className="w-5 h-5 text-[#A58A60]" />
              <h3 className="font-serif text-xl text-[#242424]">1. Salve com 1 clique</h3>
              <p className="text-sm text-[#5A5752] leading-relaxed">
                Em qualquer móvel do catálogo, clique em <strong>Biblioteca</strong> para guardar a peça na sua pasta.
              </p>
            </div>

            <div className="bg-white rounded border border-[#D9D1C5]/60 p-6 space-y-2.5 shadow-xs">
              <Lock className="w-5 h-5 text-[#A58A60]" />
              <h3 className="font-serif text-xl text-[#242424]">2. Privada ou Pública</h3>
              <p className="text-sm text-[#5A5752] leading-relaxed">
                Deixe sua lista privada para organizar o projeto ou publique para inspirar outros visitantes.
              </p>
            </div>

            <div className="bg-white rounded border border-[#D9D1C5]/60 p-6 space-y-2.5 shadow-xs">
              <Globe className="w-5 h-5 text-[#A58A60]" />
              <h3 className="font-serif text-xl text-[#242424]">3. Curadoria de Parceiros</h3>
              <p className="text-sm text-[#5A5752] leading-relaxed">
                Consulte combinações prontas de salas, jantares e varandas feitas por arquitetos e consultores.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
