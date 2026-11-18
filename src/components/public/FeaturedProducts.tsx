import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowRight, Star, Scale, Box, Check, BookOpen } from 'lucide-react';

export const FeaturedProducts: React.FC = () => {
  const { 
    products, 
    navigateToProduct, 
    categories, 
    toggleFavorite, 
    isFavorite, 
    toggleComparator,
    comparatorIds,
    currentUser,
    openAddToLibraryModal,
    setCurrentView
  } = useApp();

  // Exactly 4 featured products
  const featured = products.filter((p) => p.featured && p.published).slice(0, 4);

  const getCategoryName = (catId: string) => {
    return categories.find((c) => c.id === catId)?.name || 'Mobiliário';
  };

  return (
    <section className="py-20 lg:py-28 bg-[#F7F6F2] border-b border-[#D9D1C5]/30">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-[0.25em] text-[#8C734B] font-semibold">
              Seleção Especial
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal tracking-tight">
              Peças em Destaque
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setCurrentView('catalog');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="px-4 py-2.5 bg-white hover:bg-[#242424] text-[#242424] hover:text-white border border-[#D9D1C5] hover:border-[#242424] rounded text-xs sm:text-sm uppercase tracking-wider font-medium flex items-center gap-2 transition-colors self-start md:self-end cursor-pointer"
          >
            <span>Ver Catálogo Completo</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* 4 Large Product Cards without public prices */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {featured.map((product) => {
            const favorite = isFavorite(product.id);
            const inCompare = Boolean(currentUser) && comparatorIds.includes(product.id);

            return (
              <div
                key={product.id}
                className={`group flex flex-col justify-between bg-white rounded border overflow-hidden transition-all duration-300 hover:shadow-sm ${
                  inCompare
                    ? 'border-[#A58A60] ring-1 ring-[#A58A60]/25'
                    : 'border-[#D9D1C5]/40 hover:border-[#A58A60]/60'
                }`}
              >
                {/* Image Container with generous height */}
                <div 
                  onClick={() => navigateToProduct(product.id)}
                  className="relative aspect-[4/3] bg-[#EFECE6] overflow-hidden cursor-pointer"
                >
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  
                  {/* Always-visible Favorite Star Action */}
                  <div className="absolute top-3 right-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(product.id);
                      }}
                      className={`p-2 rounded-full backdrop-blur-xs transition-colors shadow-xs flex items-center justify-center cursor-pointer ${
                        favorite 
                          ? 'bg-[#242424] text-white' 
                          : 'bg-white/95 text-[#242424] hover:bg-[#242424] hover:text-white border border-[#D9D1C5]/70'
                      }`}
                      aria-label={favorite ? 'Remover dos Favoritos' : 'Salvar nos Favoritos'}
                      title={favorite ? 'Remover dos Favoritos' : 'Salvar nos Favoritos'}
                      aria-pressed={favorite}
                    >
                      <Star className={`w-4 h-4 ${favorite ? 'fill-[#D9B982] text-[#D9B982]' : ''}`} />
                    </button>
                  </div>

                  {/* 3D badge indicator */}
                  {(product.model_3d_status === 'ready' || Boolean(product.model_3d_url)) && (
                    <div className="absolute bottom-2.5 left-2.5">
                      <span className="text-xs tracking-wider uppercase bg-[#242424]/85 text-white px-2 py-0.5 rounded-xs backdrop-blur-xs font-medium flex items-center gap-1 border border-white/10 shadow-xs">
                        <Box className="w-3.5 h-3.5 text-[#D9B982]" />
                        <span>3D 360°</span>
                      </span>
                    </div>
                  )}

                  {/* Selected for Comparison Badge */}
                  {inCompare && (
                    <div className="absolute bottom-2.5 right-2.5">
                      <span className="text-xs tracking-wider uppercase bg-[#8C734B] text-white px-2 py-0.5 rounded-xs font-medium flex items-center gap-1 shadow-xs">
                        <Check className="w-3.5 h-3.5" />
                        <span>Na comparação</span>
                      </span>
                    </div>
                  )}
                </div>

                {/* Information Block - Zero pill discipline, clean metadata */}
                <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs tracking-[0.14em] uppercase text-[#5A5752] font-medium">
                      {getCategoryName(product.category)}
                    </div>
                    <h3 
                      onClick={() => navigateToProduct(product.id)}
                      className="font-serif text-xl text-[#242424] font-medium hover:text-[#A58A60] transition-colors cursor-pointer"
                    >
                      {product.name}
                    </h3>
                    <p className="text-sm text-[#5A5752] line-clamp-2 leading-relaxed font-normal">
                      {product.shortDescription}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#F7F6F2] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      {/* Authenticated price or public badge */}
                      {currentUser ? (
                        <span className="font-mono text-sm font-semibold text-[#242424] tabular-nums truncate">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.price)}
                        </span>
                      ) : (
                        <span className="text-xs text-[#8C734B] tracking-wider uppercase font-semibold">
                          Sob Consulta
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => navigateToProduct(product.id)}
                        className="px-3 py-1.5 bg-[#242424] hover:bg-[#A58A60] text-white rounded flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer shrink-0"
                      >
                        <span>Ver Detalhes</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openAddToLibraryModal(product.id);
                        }}
                        className="px-2.5 py-2 rounded border border-[#D9D1C5]/90 bg-[#F7F6F2] hover:border-[#A58A60] hover:bg-[#EFECE6] text-[#242424] transition-colors cursor-pointer flex items-center justify-center gap-1.5 text-xs font-medium"
                        title="Salvar móvel em uma Biblioteca"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-[#8C734B] shrink-0" />
                        <span>Biblioteca</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleComparator(product.id);
                        }}
                        className={`px-2.5 py-2 rounded border transition-colors cursor-pointer flex items-center justify-center gap-1.5 text-xs font-medium ${
                          inCompare
                            ? 'bg-[#A58A60] border-[#A58A60] text-white hover:bg-[#242424] hover:border-[#242424]'
                            : 'bg-[#F7F6F2] border-[#D9D1C5]/90 text-[#242424] hover:border-[#A58A60] hover:bg-[#EFECE6]'
                        }`}
                        aria-label={inCompare ? 'Remover da comparação' : 'Selecionar para comparar'}
                        title={inCompare ? 'Já faz parte da comparação · Clique para remover' : 'Selecionar para comparar'}
                        aria-pressed={inCompare}
                      >
                        <Scale className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{inCompare ? 'Comparando' : 'Comparar'}</span>
                        {inCompare && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
