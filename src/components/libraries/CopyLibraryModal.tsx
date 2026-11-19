import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { Library, LibraryVisibility } from '../../types/index.ts';
import { BookOpen, Check, Copy, FolderPlus, Globe, Loader2, Lock, Plus, X } from 'lucide-react';

interface CopyLibraryModalProps {
  sourceLibrary: Library | null;
  onClose: () => void;
}

export const CopyLibraryModal: React.FC<CopyLibraryModalProps> = ({ sourceLibrary, onClose }) => {
  const { myLibraries, copyLibrary, navigateToLibrary, refreshMyLibraries } = useApp();

  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newVisibility, setNewVisibility] = useState<LibraryVisibility>('private');
  const [targetLibraryId, setTargetLibraryId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const backdropDownRef = useRef(false);

  useEffect(() => {
    if (!sourceLibrary) return;
    setMode('new');
    setNewName(sourceLibrary.name);
    setNewDescription(sourceLibrary.description || '');
    setNewVisibility('private');
    setTargetLibraryId(myLibraries[0]?.id || '');
    refreshMyLibraries();
  }, [sourceLibrary?.id]);

  useEffect(() => {
    if (!targetLibraryId && myLibraries.length > 0) {
      setTargetLibraryId(myLibraries[0].id);
    }
  }, [myLibraries, targetLibraryId]);

  useEffect(() => {
    if (!sourceLibrary) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [sourceLibrary, isSubmitting, onClose]);

  if (!sourceLibrary) return null;

  const ownerName = sourceLibrary.owner?.name || 'Profissional ORO CASA';
  const itemCount = sourceLibrary.items ? sourceLibrary.items.length : sourceLibrary.productCount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'new' && !newName.trim()) return;
    if (mode === 'existing' && !targetLibraryId) return;

    setIsSubmitting(true);
    try {
      const result = await copyLibrary(sourceLibrary.id, {
        mode,
        ...(mode === 'new'
          ? {
              name: newName.trim(),
              description: newDescription.trim(),
              visibility: newVisibility,
            }
          : {
              targetLibraryId,
            }),
      });

      if (result) {
        onClose();
        navigateToLibrary(result.library.id);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto"
      onMouseDown={(e) => {
        backdropDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropDownRef.current && e.target === e.currentTarget && !isSubmitting) {
          onClose();
        }
        backdropDownRef.current = false;
      }}
    >
      <div className="bg-white rounded max-w-lg w-full max-h-[90vh] overflow-y-auto border border-[#D9D1C5] shadow-2xl p-6 sm:p-8 space-y-5 my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#D9D1C5]/40 pb-4">
          <div className="space-y-1">
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#8C734B] font-semibold flex items-center gap-1.5">
              <Copy className="w-3.5 h-3.5" />
              <span>Copiar Biblioteca</span>
            </div>
            <h3 className="font-serif text-2xl text-[#242424] font-normal">
              Salvar para Minhas Bibliotecas
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-[#5A5752] hover:text-[#242424] cursor-pointer p-1"
            aria-label="Fechar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Source Library Summary */}
        <div className="p-3.5 bg-[#F7F6F2] rounded border border-[#D9D1C5]/60 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-serif text-base text-[#242424] font-medium truncate">
              {sourceLibrary.name}
            </div>
            <div className="text-xs text-[#5A5752] truncate">
              Curadoria de {ownerName} · {itemCount} {itemCount === 1 ? 'móvel' : 'móveis'}
            </div>
          </div>
          <BookOpen className="w-5 h-5 text-[#A58A60] shrink-0" />
        </div>

        {/* Destination Mode Selector (when user already has libraries) */}
        {myLibraries.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMode('new')}
              className={`p-3 rounded border text-left transition-colors cursor-pointer ${
                mode === 'new'
                  ? 'border-[#242424] bg-[#242424] text-white'
                  : 'border-[#D9D1C5] bg-[#F7F6F2] text-[#242424] hover:border-[#A58A60]'
              }`}
            >
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold">
                <Plus className="w-3.5 h-3.5" />
                <span>Nova Biblioteca</span>
              </div>
              <p
                className={`text-xs mt-1 ${
                  mode === 'new' ? 'text-white/80' : 'text-[#5A5752]'
                }`}
              >
                Cria uma cópia completa na sua conta.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('existing')}
              className={`p-3 rounded border text-left transition-colors cursor-pointer ${
                mode === 'existing'
                  ? 'border-[#242424] bg-[#242424] text-white'
                  : 'border-[#D9D1C5] bg-[#F7F6F2] text-[#242424] hover:border-[#A58A60]'
              }`}
            >
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold">
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Biblioteca Existente</span>
              </div>
              <p
                className={`text-xs mt-1 ${
                  mode === 'existing' ? 'text-white/80' : 'text-[#5A5752]'
                }`}
              >
                Adiciona todos os móveis a uma pasta sua.
              </p>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          {mode === 'new' ? (
            <>
              <div>
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                  Nome da Sua Cópia *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex: Living Orgânico — Meu Projeto"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm focus:outline-none focus:border-[#A58A60]"
                />
              </div>

              <div>
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1 font-medium">
                  Descrição (opcional)
                </label>
                <textarea
                  rows={2}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Notas sobre esta seleção de móveis..."
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] text-sm focus:outline-none focus:border-[#A58A60]"
                />
              </div>

              <div>
                <label className="block uppercase text-xs tracking-wider text-[#5A5752] mb-1.5 font-medium">
                  Visibilidade da Cópia
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewVisibility('private')}
                    className={`p-3 rounded border text-left cursor-pointer text-sm transition-colors ${
                      newVisibility === 'private'
                        ? 'border-[#242424] bg-[#242424] text-white'
                        : 'border-[#D9D1C5] bg-[#F7F6F2] text-[#242424]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-medium">
                      <Lock className="w-4 h-4" />
                      <span>Privada</span>
                    </div>
                    <p className={`text-[11px] mt-0.5 ${newVisibility === 'private' ? 'text-white/75' : 'text-[#5A5752]'}`}>
                      Visível apenas para você
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewVisibility('public')}
                    className={`p-3 rounded border text-left cursor-pointer text-sm transition-colors ${
                      newVisibility === 'public'
                        ? 'border-[#A58A60] bg-[#A58A60] text-white'
                        : 'border-[#D9D1C5] bg-[#F7F6F2] text-[#242424]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-medium">
                      <Globe className="w-4 h-4" />
                      <span>Pública</span>
                    </div>
                    <p className={`text-[11px] mt-0.5 ${newVisibility === 'public' ? 'text-white/85' : 'text-[#5A5752]'}`}>
                      Aparece nas Bibliotecas Públicas
                    </p>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-2">
              <label className="block uppercase text-xs tracking-wider text-[#5A5752] font-medium">
                Escolha a Biblioteca de Destino *
              </label>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {myLibraries.map((lib) => {
                  const selected = targetLibraryId === lib.id;
                  return (
                    <button
                      key={lib.id}
                      type="button"
                      onClick={() => setTargetLibraryId(lib.id)}
                      className={`w-full p-3 rounded border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#A58A60] bg-[#F7F6F2] ring-1 ring-[#A58A60]'
                          : 'border-[#D9D1C5] bg-white hover:border-[#242424]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-[#242424] truncate">{lib.name}</div>
                        <div className="text-xs text-[#5A5752] flex items-center gap-2 mt-0.5">
                          <span>
                            {lib.productCount} {lib.productCount === 1 ? 'móvel' : 'móveis'}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            {lib.visibility === 'public' ? (
                              <>
                                <Globe className="w-3 h-3 text-[#8C734B]" />
                                Pública
                              </>
                            ) : (
                              <>
                                <Lock className="w-3 h-3 text-[#5A5752]" />
                                Privada
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-[#A58A60] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#5A5752]">
                Móveis que já estiverem nesta biblioteca não serão duplicados.
              </p>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#F7F6F2]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm text-[#5A5752] hover:text-[#242424] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={
                isSubmitting ||
                (mode === 'new' && !newName.trim()) ||
                (mode === 'existing' && !targetLibraryId)
              }
              className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] disabled:opacity-60 text-white text-xs uppercase tracking-wider font-medium rounded flex items-center gap-2 transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>
                {isSubmitting
                  ? 'Copiando...'
                  : mode === 'new'
                    ? 'Criar Cópia na Minha Conta'
                    : 'Copiar Móveis para Biblioteca'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
