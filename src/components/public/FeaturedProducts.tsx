import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowRight, Bookmark, Scale, Box } from 'lucide-react';

export const FeaturedProducts: React.FC = () => {
  const { 
    products, 
    navigateToProduct, 
    categories, 
    toggleFavorite, 
    isFavorite, 
    addToComparator,
    comparatorIds,
    currentUser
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
            <span className="text-[11px] uppercase tracking-[0.3em] text-[#A58A60] font-semibold">
              Seleção Especial
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal tracking-tight">
              Peças em Destaque
            </h2>
          </div>
          <button
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'smooth' });
              // view all
            }}
            className="text-xs text-[#77746F] hover:text-[#242424] uppercase tracking-wider flex items-center gap-1.5 transition-colors self-start md:self-end"
          >
            Apenas 4 Ícones Selecionados
          </button>
        </div>

        {/* 4 Large Product Cards without public prices */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {featured.map((product) => {
            const favorite = isFavorite(product.id);
            const inCompare = comparatorIds.includes(product.id);

            return (
              <div
                key={product.id}
                className="group flex flex-col justify-between bg-white rounded border border-[#D9D1C5]/40 overflow-hidden hover:border-[#A58A60]/60 transition-all duration-300 hover:shadow-sm"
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
                  
                  {/* Subtle hover quick utilities */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(product.id);
                      }}
                      className={`p-2 rounded-full backdrop-blur-xs transition-colors shadow-xs ${
                        favorite 
                          ? 'bg-[#242424] text-white' 
                          : 'bg-white/90 text-[#242424] hover:bg-[#242424] hover:text-white'
                      }`}
                      aria-label="Salvar nos Favoritos"
                      title="Salvar nos Favoritos"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addToComparator(product.id);
                      }}
                      className={`p-2 rounded-full backdrop-blur-xs transition-colors shadow-xs ${
                        inCompare
                          ? 'bg-[#A58A60] text-white'
                          : 'bg-white/90 text-[#242424] hover:bg-[#A58A60] hover:text-white'
                      }`}
                      aria-label="Adicionar ao Comparador"
                      title="Comparar Produto"
                    >
                      <Scale className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* 3D badge indicator */}
                  {(product.model_3d_status === 'ready' || Boolean(product.model_3d_url)) && (
                    <div className="absolute bottom-2.5 left-2.5">
                      <span className="text-[10px] tracking-wider uppercase bg-[#242424]/85 text-white px-2 py-0.5 rounded-xs backdrop-blur-xs font-medium flex items-center gap-1 border border-white/10 shadow-xs">
                        <Box className="w-3 h-3 text-[#A58A60]" />
                        <span>3D 360°</span>
                      </span>
                    </div>
                  )}
                </div>

                {/* Information Block - Zero pill discipline, clean metadata */}
                <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-[10px] tracking-[0.2em] uppercase text-[#77746F]">
                      {getCategoryName(product.category)}
                    </div>
                    <h3 
                      onClick={() => navigateToProduct(product.id)}
                      className="font-serif text-lg text-[#242424] font-medium hover:text-[#A58A60] transition-colors cursor-pointer"
                    >
                      {product.name}
                    </h3>
                    <p className="text-xs text-[#77746F] line-clamp-2 leading-relaxed font-light">
                      {product.shortDescription}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#F7F6F2] flex items-center justify-between text-xs">
                    {/* Authenticated price or public badge */}
                    {currentUser ? (
                      <span className="font-mono text-xs font-semibold text-[#242424] tabular-nums">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.price)}
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#A58A60] tracking-wider uppercase font-medium">
                        Sob Consulta
                      </span>
                    )}

                    <button
                      onClick={() => navigateToProduct(product.id)}
                      className="text-[#242424] hover:text-[#A58A60] flex items-center gap-1 text-[11px] uppercase tracking-wider font-medium group-hover:translate-x-0.5 transition-transform cursor-pointer"
                    >
                      <span>Ver Detalhes</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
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
