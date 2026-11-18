import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { Check, FolderPlus, Globe, Lock, Plus, X, Loader2 } from 'lucide-react';
import { LibraryVisibility } from '../../types/index.ts';

export const AddToLibraryModal: React.FC = () => {
  const {
    addToLibraryModalProductId,
    closeAddToLibraryModal,
    products,
    myLibraries,
    addProductToLibrary,
    removeProductFromLibrary,
    createLibrary,
    setCurrentView,
  } = useApp();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newLibName, setNewLibName] = useState('');
  const [newLibDesc, setNewLibDesc] = useState('');
  const [newLibVisibility, setNewLibVisibility] = useState<LibraryVisibility>('private');
  const [busyLibId, setBusyLibId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  if (!addToLibraryModalProductId) return null;

  const product = products.find((p) => p.id === addToLibraryModalProductId);
  if (!product) return null;

  const handleToggleLibrary = async (libraryId: string, alreadyAdded: boolean) => {
    setBusyLibId(libraryId);
    try {
      if (alreadyAdded) {
        await removeProductFromLibrary(libraryId, product.id);
      } else {
        await addProductToLibrary(libraryId, product.id);
      }
    } finally {
      setBusyLibId(null);
    }
  };

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLibName.trim()) return;
    setIsCreating(true);
    try {
      const created = await createLibrary({
        name: newLibName.trim(),
        description: newLibDesc.trim(),
        coverImage: product.images[0] || '/src/assets/images/oro_hero_living_1794251818175.jpg',
        visibility: newLibVisibility,
      });
      if (created) {
        await addProductToLibrary(created.id, product.id);
        setNewLibName('');
        setNewLibDesc('');
        setNewLibVisibility('private');
        setShowCreateForm(false);
      }
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
      onClick={closeAddToLibraryModal}
    >
      <div
        className="bg-white rounded max-w-lg w-full max-h-[90vh] overflow-y-auto border border-[#D9D1C5] shadow-2xl p-6 sm:p-8 space-y-6 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#D9D1C5]/40 pb-4">
          <div className="space-y-1">
            <div className="text-[10px] uppercase tracking-[0.25em] text-[#A58A60] font-semibold">
              Curadoria Pessoal
            </div>
            <h3 className="font-serif text-2xl text-[#242424] font-normal">
              Adicionar à Biblioteca
            </h3>
          </div>
          <button
            type="button"
            onClick={closeAddToLibraryModal}
            className="p-1.5 text-[#77746F] hover:text-[#242424] transition-colors cursor-pointer"
            aria-label="Fechar janela"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selected Product Preview */}
        <div className="flex items-center gap-4 p-3 bg-[#F7F6F2] rounded border border-[#D9D1C5]/60">
          <div className="w-16 h-14 rounded overflow-hidden bg-[#EFECE6] shrink-0">
            <img
              src={product.images[0]}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#77746F]">
              {product.code}
            </div>
            <div className="font-serif text-base text-[#242424] truncate">{product.name}</div>
            <div className="text-[11px] text-[#77746F]">
              Peça do catálogo oficial · Dados originais preservados
            </div>
          </div>
        </div>

        {/* My Libraries List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-[#77746F] font-semibold">
              Suas Bibliotecas ({myLibraries.length})
            </span>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="text-xs text-[#A58A60] hover:underline flex items-center gap-1 font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showCreateForm ? 'Cancelar nova' : 'Nova biblioteca'}</span>
            </button>
          </div>

          {myLibraries.length === 0 && !showCreateForm ? (
            <div className="p-6 bg-[#F7F6F2]/70 rounded border border-dashed border-[#D9D1C5] text-center space-y-3">
              <FolderPlus className="w-6 h-6 text-[#A58A60] mx-auto" />
              <p className="text-xs text-[#77746F] font-light">
                Você ainda não criou nenhuma biblioteca pessoal de especificações.
              </p>
              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="px-4 py-2 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
              >
                Criar Primeira Biblioteca
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {myLibraries.map((lib) => {
                const isAdded = Boolean(lib.items?.some((item) => item.productId === product.id));
                const isBusy = busyLibId === lib.id;
                return (
                  <div
                    key={lib.id}
                    className="flex items-center justify-between gap-3 p-3 rounded border border-[#D9D1C5]/60 hover:border-[#A58A60] bg-white transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded overflow-hidden bg-[#EFECE6] shrink-0">
                        <img
                          src={lib.coverImage}
                          alt={lib.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-xs text-[#242424] truncate">{lib.name}</div>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#77746F]">
                          {lib.visibility === 'public' ? (
                            <Globe className="w-3 h-3 text-[#A58A60]" />
                          ) : (
                            <Lock className="w-3 h-3 text-[#77746F]" />
                          )}
                          <span>{lib.visibility === 'public' ? 'Pública' : 'Privada'}</span>
                          <span>·</span>
                          <span>{lib.productCount} {lib.productCount === 1 ? 'peça' : 'peças'}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleLibrary(lib.id, isAdded)}
                      className={`px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                        isAdded
                          ? 'bg-[#242424] text-white hover:bg-red-700'
                          : 'border border-[#D9D1C5] text-[#242424] hover:border-[#A58A60] hover:bg-[#F7F6F2]'
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#A58A60]" />
                          <span>Adicionado</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Adicionar</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Inline Create New Library Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateAndAdd}
            className="p-4 bg-[#F7F6F2] rounded border border-[#D9D1C5] space-y-3 text-xs"
          >
            <div className="font-medium text-[#242424] uppercase tracking-wider text-[11px]">
              Criar Nova Biblioteca
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#77746F] mb-1">
                Nome da Biblioteca *
              </label>
              <input
                type="text"
                required
                value={newLibName}
                onChange={(e) => setNewLibName(e.target.value)}
                placeholder="Ex: Residência Pantanal — Living"
                className="w-full p-2.5 bg-white border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60]"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#77746F] mb-1">
                Descrição (opcional)
              </label>
              <textarea
                rows={2}
                value={newLibDesc}
                onChange={(e) => setNewLibDesc(e.target.value)}
                placeholder="Breve conceito da curadoria de peças..."
                className="w-full p-2.5 bg-white border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60]"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-wider text-[#77746F] mb-1">
                Privacidade
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewLibVisibility('private')}
                  className={`p-2 rounded border text-left transition-colors cursor-pointer ${
                    newLibVisibility === 'private'
                      ? 'border-[#242424] bg-[#242424] text-white'
                      : 'border-[#D9D1C5] bg-white text-[#242424]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-medium">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Privada</span>
                  </div>
                  <div className="text-[10px] opacity-75 mt-0.5">Somente você visualiza</div>
                </button>
                <button
                  type="button"
                  onClick={() => setNewLibVisibility('public')}
                  className={`p-2 rounded border text-left transition-colors cursor-pointer ${
                    newLibVisibility === 'public'
                      ? 'border-[#A58A60] bg-[#A58A60] text-white'
                      : 'border-[#D9D1C5] bg-white text-[#242424]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-medium">
                    <Globe className="w-3.5 h-3.5" />
                    <span>Pública</span>
                  </div>
                  <div className="text-[10px] opacity-75 mt-0.5">Visível em Bibliotecas</div>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={isCreating}
                className="px-4 py-2 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isCreating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Criar e Adicionar Peça</span>
              </button>
            </div>
          </form>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-[#D9D1C5]/40 text-xs">
          <button
            type="button"
            onClick={() => {
              closeAddToLibraryModal();
              setCurrentView('my-account');
            }}
            className="text-[#77746F] hover:text-[#242424] underline cursor-pointer"
          >
            Gerenciar em Minha Conta
          </button>
          <button
            type="button"
            onClick={closeAddToLibraryModal}
            className="px-4 py-2 bg-[#F7F6F2] hover:bg-[#D9D1C5]/40 text-[#242424] rounded font-medium cursor-pointer"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
