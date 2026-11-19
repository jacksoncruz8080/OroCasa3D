import React, { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { Check, FolderPlus, Globe, Lock, Plus, X, Loader2, Trash2 } from 'lucide-react';
import { LibraryVisibility } from '../../types/index.ts';
import { LibraryCover } from './LibraryCover.tsx';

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
    currentUser,
  } = useApp();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newLibName, setNewLibName] = useState('');
  const [newLibDesc, setNewLibDesc] = useState('');
  const [newLibVisibility, setNewLibVisibility] = useState<LibraryVisibility>('private');
  const [busyLibId, setBusyLibId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const backdropMouseDownRef = useRef(false);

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
        coverImage: '',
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
      onMouseDown={(e) => {
        backdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropMouseDownRef.current && e.target === e.currentTarget) {
          closeAddToLibraryModal();
        }
        backdropMouseDownRef.current = false;
      }}
    >
      <div
        className="bg-white rounded max-w-lg w-full max-h-[90vh] overflow-y-auto border border-[#D9D1C5] shadow-2xl p-6 sm:p-8 space-y-6 my-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#D9D1C5]/40 pb-4">
          <div className="space-y-1">
            <div className="text-xs uppercase tracking-[0.22em] text-[#8C734B] font-semibold">
              Sua Lista Pessoal
            </div>
            <h3 className="font-serif text-2xl text-[#242424] font-normal">
              Salvar em Biblioteca
            </h3>
          </div>
          <button
            type="button"
            onClick={closeAddToLibraryModal}
            className="p-1.5 text-[#5A5752] hover:text-[#242424] transition-colors cursor-pointer"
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
            <div className="text-xs font-mono uppercase tracking-wider text-[#5A5752]">
              {product.code}
            </div>
            <div className="font-serif text-base text-[#242424] truncate">{product.name}</div>
            <div className="text-xs text-[#5A5752]">
              Móvel do catálogo oficial
            </div>
          </div>
        </div>

        {/* My Libraries List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[#5A5752] font-semibold">
              Suas Bibliotecas ({myLibraries.length})
            </span>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="text-xs text-[#8C734B] hover:underline flex items-center gap-1 font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showCreateForm ? 'Cancelar nova' : 'Nova biblioteca'}</span>
            </button>
          </div>

          {myLibraries.length === 0 && !showCreateForm ? (
            <div className="p-6 bg-[#F7F6F2]/70 rounded border border-dashed border-[#D9D1C5] text-center space-y-3">
              <FolderPlus className="w-6 h-6 text-[#A58A60] mx-auto" />
              <p className="text-sm text-[#5A5752]">
                Você ainda não criou nenhuma biblioteca para salvar seus móveis favoritos.
              </p>
              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="px-4 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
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
                        <LibraryCover
                          coverImage={lib.coverImage}
                          previewImages={lib.previewImages}
                          ownerName={lib.owner?.name || currentUser?.name}
                          alt={lib.name}
                          size="sm"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-sm text-[#242424] truncate">{lib.name}</div>
                        <div className="flex items-center gap-1.5 text-xs text-[#5A5752]">
                          {lib.visibility === 'public' ? (
                            <Globe className="w-3.5 h-3.5 text-[#8C734B]" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-[#5A5752]" />
                          )}
                          <span>{lib.visibility === 'public' ? 'Pública' : 'Privada'}</span>
                          <span>·</span>
                          <span>{lib.productCount} {lib.productCount === 1 ? 'móvel' : 'móveis'}</span>
                        </div>
                      </div>
                    </div>

                    {isAdded ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-medium text-[#8C734B] flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>Salvo</span>
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleLibrary(lib.id, true)}
                          className="px-2.5 py-2 rounded border border-red-200 bg-red-50/70 text-red-700 hover:bg-red-600 hover:text-white hover:border-red-600 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                          title="Remover móvel desta biblioteca"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          <span>Remover</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleLibrary(lib.id, false)}
                        className="px-3 py-2 rounded text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer border border-[#D9D1C5] text-[#242424] hover:border-[#A58A60] hover:bg-[#F7F6F2] disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                        <span>Adicionar</span>
                      </button>
                    )}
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
            className="p-4 bg-[#F7F6F2] rounded border border-[#D9D1C5] space-y-3 text-sm"
          >
            <div className="font-semibold text-[#242424] uppercase tracking-wider text-xs">
              Criar Nova Biblioteca
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#5A5752] mb-1 font-medium">
                Nome da Biblioteca *
              </label>
              <input
                type="text"
                required
                value={newLibName}
                onChange={(e) => setNewLibName(e.target.value)}
                placeholder="Ex: Residência Pantanal — Sala"
                className="w-full p-2.5 bg-white border border-[#D9D1C5] rounded text-[#242424] text-sm focus:outline-none focus:border-[#A58A60]"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#5A5752] mb-1 font-medium">
                Descrição (opcional)
              </label>
              <textarea
                rows={2}
                value={newLibDesc}
                onChange={(e) => setNewLibDesc(e.target.value)}
                placeholder="Breve descrição desta lista de móveis..."
                className="w-full p-2.5 bg-white border border-[#D9D1C5] rounded text-[#242424] text-sm focus:outline-none focus:border-[#A58A60]"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#5A5752] mb-1 font-medium">
                Privacidade
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewLibVisibility('private')}
                  className={`p-2.5 rounded border text-left transition-colors cursor-pointer ${
                    newLibVisibility === 'private'
                      ? 'border-[#242424] bg-[#242424] text-white'
                      : 'border-[#D9D1C5] bg-white text-[#242424]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-medium text-sm">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Privada</span>
                  </div>
                  <div className="text-xs opacity-85 mt-0.5">Somente você vê</div>
                </button>
                <button
                  type="button"
                  onClick={() => setNewLibVisibility('public')}
                  className={`p-2.5 rounded border text-left transition-colors cursor-pointer ${
                    newLibVisibility === 'public'
                      ? 'border-[#A58A60] bg-[#A58A60] text-white'
                      : 'border-[#D9D1C5] bg-white text-[#242424]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-medium text-sm">
                    <Globe className="w-3.5 h-3.5" />
                    <span>Pública</span>
                  </div>
                  <div className="text-xs opacity-85 mt-0.5">Aberta em Bibliotecas</div>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={isCreating}
                className="px-4 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isCreating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Criar e Salvar Móvel</span>
              </button>
            </div>
          </form>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-[#D9D1C5]/40 text-sm">
          <button
            type="button"
            onClick={() => {
              closeAddToLibraryModal();
              setCurrentView('my-account');
            }}
            className="text-[#5A5752] hover:text-[#242424] underline cursor-pointer"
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
