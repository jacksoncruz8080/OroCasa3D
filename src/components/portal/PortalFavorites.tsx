import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { 
  Star, 
  ArrowLeft, 
  Scale, 
  FolderPlus, 
  Check, 
  X
} from 'lucide-react';
import { formatBRL } from '../../utils/calculations.ts';

export const PortalFavorites: React.FC = () => {
  const { 
    favorites, 
    toggleFavorite, 
    products, 
    categories, 
    projects,
    addProductToProjectRoom,
    navigateToProduct, 
    setCurrentView,
    comparatorIds,
    toggleComparator,
    showToast 
  } = useApp();

  const favoriteProducts = products.filter((p) => favorites.includes(p.id));

  // Modal to add favorite directly to a project room
  const [targetProduct, setTargetProduct] = useState<any>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || '');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [selectedFinish, setSelectedFinish] = useState<string>('');
  const [projectItemNotes, setProjectItemNotes] = useState<string>('');

  const currentProject = projects.find((p) => p.id === selectedProjectId) || projects[0];

  const handleOpenAddToProject = (product: any) => {
    setTargetProduct(product);
    setSelectedFinish(product.finishes[0] || '');
    if (currentProject && currentProject.rooms.length > 0) {
      setSelectedRoomId(currentProject.rooms[0].id);
    }
  };

  const handleConfirmAddToProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetProduct || !selectedProjectId || !selectedRoomId) {
      showToast('Selecione um projeto e um ambiente.');
      return;
    }
    addProductToProjectRoom(
      selectedProjectId,
      selectedRoomId,
      targetProduct.id,
      selectedFinish,
      projectItemNotes
    );
    setTargetProduct(null);
    setProjectItemNotes('');
  };

  return (
    <div className="py-10 lg:py-14 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D9D1C5]/50 pb-4">
          <div className="space-y-1">
            <button
              onClick={() => setCurrentView('portal-dashboard')}
              className="flex items-center gap-1.5 text-sm text-[#5A5752] hover:text-[#242424] transition-colors mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar à Área Inicial</span>
            </button>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal">
              Meus Favoritos
            </h1>
            <p className="text-sm text-[#5A5752]">
              Móveis que você marcou como favoritos para consultar rápido ou incluir em um projeto.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentView('portal-comparator')}
              className="px-4 py-2.5 border border-[#D9D1C5] hover:bg-white text-xs text-[#242424] font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Scale className="w-4 h-4 text-[#8C734B]" />
              <span>Abrir Comparador</span>
            </button>
            <button
              onClick={() => setCurrentView('catalog')}
              className="px-4 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors cursor-pointer shadow-xs"
            >
              Explorar Catálogo
            </button>
          </div>
        </div>

        {favoriteProducts.length === 0 ? (
          <div className="bg-white p-12 rounded border border-[#D9D1C5]/60 text-center space-y-4">
            <Star className="w-10 h-10 text-[#A58A60] mx-auto fill-[#A58A60]/15" />
            <h3 className="font-serif text-2xl text-[#242424]">Nenhum móvel salvo nos favoritos</h3>
            <p className="text-sm text-[#5A5752] max-w-md mx-auto leading-relaxed">
              Ao navegar pelo catálogo ou abrir um móvel, clique na estrela (★) no canto do cartão para guardá-lo aqui.
            </p>
            <button
              onClick={() => setCurrentView('catalog')}
              className="px-6 py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors cursor-pointer"
            >
              Explorar Catálogo ORO CASA
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {favoriteProducts.map((product) => {
              const category = categories.find((c) => c.id === product.category);
              const inCompare = comparatorIds.includes(product.id);
              return (
                <div
                  key={product.id}
                  className={`bg-white rounded border overflow-hidden shadow-xs transition-colors flex flex-col justify-between group ${
                    inCompare ? 'border-[#A58A60] ring-1 ring-[#A58A60]/25' : 'border-[#D9D1C5]/60 hover:border-[#A58A60]'
                  }`}
                >
                  <div
                    onClick={() => navigateToProduct(product.id)}
                    className="relative aspect-[4/3] bg-[#EFECE6] overflow-hidden cursor-pointer"
                  >
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(product.id);
                      }}
                      className="absolute top-3 right-3 px-2.5 py-1.5 bg-white/95 hover:bg-red-50 text-[#242424] hover:text-red-700 border border-[#D9D1C5]/70 rounded shadow-xs flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors"
                      title="Remover dos favoritos"
                      aria-label="Remover dos favoritos"
                    >
                      <Star className="w-3.5 h-3.5 fill-[#A58A60] text-[#A58A60]" />
                      <span>Remover</span>
                    </button>
                    <span className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-0.5 rounded font-mono">
                      .SKP Disponível
                    </span>
                    {inCompare && (
                      <span className="absolute bottom-2 right-2 bg-[#A58A60] text-white text-xs uppercase tracking-wider px-2 py-0.5 rounded-xs font-medium flex items-center gap-1 shadow-xs">
                        <Check className="w-3.5 h-3.5" />
                        <span>Na comparação</span>
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-xs text-[#8C734B] uppercase tracking-wider font-mono">
                        {category?.name} · {product.code}
                      </div>
                      <h3
                        onClick={() => navigateToProduct(product.id)}
                        className="font-serif text-lg text-[#242424] font-medium hover:text-[#8C734B] cursor-pointer pt-0.5"
                      >
                        {product.name}
                      </h3>
                      <div className="font-mono text-sm font-semibold text-[#242424] tabular-nums pt-1">
                        {formatBRL(product.price)}
                      </div>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-[#F7F6F2]">
                      <button
                        onClick={() => handleOpenAddToProject(product)}
                        className="w-full py-2.5 bg-[#F7F6F2] hover:bg-[#EFECE6] border border-[#D9D1C5]/70 text-[#242424] rounded text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <FolderPlus className="w-4 h-4 text-[#8C734B]" />
                        <span>Adicionar a um Projeto</span>
                      </button>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <button
                          onClick={() => toggleComparator(product.id)}
                          className={`py-2 px-2 border rounded text-center truncate transition-colors cursor-pointer flex items-center justify-center gap-1 font-medium ${
                            inCompare
                              ? 'border-[#A58A60] bg-[#A58A60] text-white hover:bg-[#242424] hover:border-[#242424]'
                              : 'border-[#D9D1C5] hover:border-[#A58A60] text-[#5A5752] hover:text-[#242424]'
                          }`}
                          title={inCompare ? 'Já faz parte da comparação · Clique para remover' : 'Selecionar para comparar'}
                        >
                          <Scale className="w-3.5 h-3.5 shrink-0" />
                          <span>{inCompare ? 'Na Comparação' : 'Comparar'}</span>
                        </button>
                        <button
                          onClick={() => navigateToProduct(product.id)}
                          className="py-2 px-2 bg-[#242424] hover:bg-[#A58A60] text-white rounded text-center uppercase tracking-wider font-medium text-xs transition-colors cursor-pointer"
                        >
                          Ver Detalhes
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Adicionar Peça a um Projeto & Ambiente */}
      {targetProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded max-w-md w-full p-6 space-y-5 border border-[#D9D1C5] shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <div className="space-y-0.5">
                <span className="text-xs tracking-wider uppercase text-[#8C734B] font-semibold">
                  Inclusão em Projeto
                </span>
                <h3 className="font-serif text-xl text-[#242424]">
                  Incluir {targetProduct.name}
                </h3>
              </div>
              <button onClick={() => setTargetProduct(null)} className="text-[#5A5752] hover:text-[#242424] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmAddToProject} className="space-y-4 text-sm">
              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Selecione o Projeto:
                </label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => {
                    setSelectedProjectId(e.target.value);
                    const p = projects.find((proj) => proj.id === e.target.value);
                    if (p && p.rooms.length > 0) {
                      setSelectedRoomId(p.rooms[0].id);
                    }
                  }}
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                >
                  {projects.map((proj) => (
                    <option key={proj.id} value={proj.id}>
                      {proj.name} ({proj.clientName})
                    </option>
                  ))}
                </select>
              </div>

              {currentProject && currentProject.rooms.length > 0 && (
                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Ambiente de Aplicação:
                  </label>
                  <select
                    value={selectedRoomId}
                    onChange={(e) => setSelectedRoomId(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                  >
                    {currentProject.rooms.map((room) => (
                      <option key={room.id} value={room.id}>
                        {room.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Acabamento Escolhido:
                </label>
                <select
                  value={selectedFinish}
                  onChange={(e) => setSelectedFinish(e.target.value)}
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                >
                  {targetProduct.finishes.map((f: string) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Observações de Layout / Planta:
                </label>
                <textarea
                  rows={2}
                  value={projectItemNotes}
                  onChange={(e) => setProjectItemNotes(e.target.value)}
                  placeholder="Ex: Centralizado na parede principal..."
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F7F6F2]">
                <button
                  type="button"
                  onClick={() => setTargetProduct(null)}
                  className="px-4 py-2 border border-[#D9D1C5] rounded text-sm text-[#5A5752] hover:text-[#242424] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors cursor-pointer"
                >
                  Confirmar Inclusão
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
