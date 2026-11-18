import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  FileText, 
  Box, 
  FolderKanban, 
  ChevronRight,
  Sparkles,
  X,
  Layers,
  Edit2
} from 'lucide-react';
import { formatBRL } from '../../utils/calculations.ts';
import { ConfirmDialog } from '../common/ConfirmDialog.tsx';

export const ProjectDetailView: React.FC = () => {
  const { 
    selectedProjectId, 
    projects, 
    products, 
    setCurrentView, 
    navigateToProduct, 
    addProductToProjectRoom, 
    removeProductFromProjectRoom, 
    addRoomToProject,
    deleteRoomFromProject,
    generateQuoteFromProject,
    navigateToQuote,
    showToast 
  } = useApp();

  const project = projects.find((p) => p.id === selectedProjectId) || projects[0];

  const [activeRoomId, setActiveRoomId] = useState<string>(project?.rooms[0]?.id || '');
  const [addItemModalOpen, setAddItemModalOpen] = useState(false);
  const [addRoomModalOpen, setAddRoomModalOpen] = useState(false);
  const [newRoomTitle, setNewRoomTitle] = useState('');
  const [roomToDelete, setRoomToDelete] = useState<{ id: string; name: string } | null>(null);

  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const [itemQuantity, setItemQuantity] = useState<number>(1);
  const [finishSelected, setFinishSelected] = useState<string>('');
  const [itemNotes, setItemNotes] = useState<string>('');

  if (!project) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-sm text-[#5A5752]">Projeto não localizado.</p>
        <button 
          onClick={() => setCurrentView('portal-projects')} 
          className="px-4 py-2 bg-[#242424] text-white text-xs uppercase tracking-wider rounded cursor-pointer"
        >
          Voltar aos Projetos
        </button>
      </div>
    );
  }

  const activeRoom = project.rooms.find((r) => r.id === activeRoomId) || project.rooms[0];
  const chosenProduct = products.find((p) => p.id === selectedProductId);

  const handleOpenAddItem = (roomId: string) => {
    setActiveRoomId(roomId);
    if (chosenProduct) {
      setFinishSelected(chosenProduct.finishes[0] || '');
    }
    setAddItemModalOpen(true);
  };

  const handleConfirmAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    addProductToProjectRoom(
      project.id, 
      activeRoomId, 
      selectedProductId, 
      finishSelected, 
      itemNotes
    );
    setAddItemModalOpen(false);
    setItemNotes('');
    setItemQuantity(1);
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomTitle.trim()) return;
    addRoomToProject(project.id, newRoomTitle.trim());
    setNewRoomTitle('');
    setAddRoomModalOpen(false);
  };

  const handleGenerateQuote = () => {
    try {
      const newQuote = generateQuoteFromProject(project.id);
      navigateToQuote(newQuote.id);
    } catch (err: any) {
      showToast(err.message || 'Erro ao gerar orçamento.');
    }
  };

  // Calculate totals for project
  let projectTotalValue = 0;
  let totalItemsCount = 0;
  project.rooms.forEach((r) => {
    r.items.forEach((it) => {
      const p = products.find((prod) => prod.id === it.productId);
      if (p) {
        projectTotalValue += p.price * it.quantity;
        totalItemsCount += it.quantity;
      }
    });
  });

  return (
    <div className="py-10 lg:py-14 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-8">
        
        {/* Top Header & Breadcrumb */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-[#D9D1C5]/50 pb-5">
          <div className="space-y-1.5">
            <button
              onClick={() => setCurrentView('portal-projects')}
              className="flex items-center gap-1.5 text-sm text-[#5A5752] hover:text-[#242424] transition-colors mb-1 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar aos Projetos</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs uppercase tracking-wider text-[#8C734B] font-semibold">
                Cliente: {project.clientName}
              </span>
              <span className="text-[#D9D1C5]">·</span>
              <span className="text-xs text-[#5A5752]">
                Arquiteto: {project.architectName}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal tracking-tight">
              {project.name}
            </h1>

            <p className="text-sm text-[#5A5752] max-w-xl leading-relaxed">
              {project.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 self-start md:self-auto">
            <div className="text-left md:text-right bg-white p-3 px-4 rounded border border-[#D9D1C5]/60 shadow-xs">
              <span className="text-xs uppercase tracking-wider text-[#5A5752] block">
                Total Estimado ({totalItemsCount} peças)
              </span>
              <span className="font-mono text-xl font-semibold text-[#242424] tabular-nums">
                {formatBRL(projectTotalValue)}
              </span>
            </div>

            <button
              onClick={handleGenerateQuote}
              className="px-5 py-3 bg-[#A58A60] hover:bg-[#8C734B] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <FileText className="w-4 h-4" />
              <span>Gerar Orçamento</span>
            </button>
          </div>
        </div>

        {/* Room Tabs & Add Room Action */}
        <div className="flex items-center justify-between gap-3 overflow-x-auto border-b border-[#D9D1C5]/40 pb-2">
          <div className="flex items-center gap-2">
            {project.rooms.map((room) => (
              <button
                key={room.id}
                onClick={() => setActiveRoomId(room.id)}
                className={`px-4 py-2.5 text-xs uppercase tracking-wider rounded font-medium transition-colors whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                  activeRoom?.id === room.id
                    ? 'bg-[#242424] text-white shadow-xs'
                    : 'bg-white text-[#5A5752] hover:text-[#242424] border border-[#D9D1C5]/50'
                }`}
              >
                <span>{room.name}</span>
                <span className={`text-xs font-mono px-1.5 py-0.2 rounded ${
                  activeRoom?.id === room.id ? 'bg-white/20 text-white' : 'bg-[#F7F6F2] text-[#8C734B]'
                }`}>
                  {room.items.length}
                </span>
              </button>
            ))}
          </div>

          <button
            onClick={() => setAddRoomModalOpen(true)}
            className="px-3.5 py-2 border border-dashed border-[#D9D1C5] hover:border-[#242424] bg-white text-xs text-[#5A5752] hover:text-[#242424] rounded font-medium whitespace-nowrap flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-[#8C734B]" />
            <span>Novo Ambiente</span>
          </button>
        </div>

        {/* Room Items Grid */}
        {activeRoom ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-2xl text-[#242424]">{activeRoom.name}</h3>
                <p className="text-sm text-[#5A5752]">
                  Móveis escolhidos para compor este ambiente.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {project.rooms.length > 1 && (
                  <button
                    onClick={() => setRoomToDelete({ id: activeRoom.id, name: activeRoom.name })}
                    className="px-3 py-2 text-xs text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer font-medium"
                  >
                    Excluir Ambiente
                  </button>
                )}

                <button
                  onClick={() => handleOpenAddItem(activeRoom.id)}
                  className="px-4 py-2 border border-[#242424] hover:bg-[#242424] hover:text-white text-[#242424] text-xs uppercase tracking-wider rounded font-medium transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar Peça a {activeRoom.name}</span>
                </button>
              </div>
            </div>

            {activeRoom.items.length === 0 ? (
              <div className="bg-white p-12 rounded border border-[#D9D1C5]/60 text-center space-y-4">
                <Box className="w-10 h-10 text-[#A58A60] mx-auto opacity-80" />
                <h4 className="font-serif text-2xl text-[#242424]">Nenhum móvel em {activeRoom.name}</h4>
                <p className="text-sm text-[#5A5752] max-w-sm mx-auto leading-relaxed">
                  Adicione sofás, mesas, cadeiras ou complementos para começar a montar este cômodo.
                </p>
                <button
                  onClick={() => handleOpenAddItem(activeRoom.id)}
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium cursor-pointer transition-colors"
                >
                  Adicionar Primeiro Móvel
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeRoom.items.map((item) => {
                  const product = products.find((p) => p.id === item.productId);
                  if (!product) return null;

                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded border border-[#D9D1C5]/60 overflow-hidden shadow-xs p-5 flex flex-col justify-between space-y-4 hover:border-[#A58A60] transition-colors"
                    >
                      <div className="space-y-3">
                        <div className="flex gap-4">
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            className="w-20 h-20 rounded object-cover bg-[#EFECE6] shrink-0 border border-[#D9D1C5]/40"
                          />
                          <div className="space-y-1">
                            <span className="text-xs text-[#8C734B] uppercase tracking-wider font-mono">
                              {product.code}
                            </span>
                            <h4
                              onClick={() => navigateToProduct(product.id)}
                              className="font-serif text-lg text-[#242424] font-medium hover:text-[#8C734B] cursor-pointer"
                            >
                              {product.name}
                            </h4>
                            <div className="font-mono text-sm font-semibold text-[#242424] tabular-nums">
                              {formatBRL(product.price * item.quantity)}
                            </div>
                          </div>
                        </div>

                        <div className="text-sm space-y-1.5 pt-3 border-t border-[#F7F6F2]">
                          <div className="flex items-center justify-between text-[#5A5752]">
                            <span>Quantidade:</span>
                            <strong className="text-[#242424]">{item.quantity} un.</strong>
                          </div>

                          {item.finishSelected && (
                            <div className="flex items-center justify-between text-[#5A5752]">
                              <span>Acabamento:</span>
                              <strong className="text-[#242424]">{item.finishSelected}</strong>
                            </div>
                          )}

                          {item.notes && (
                            <div className="text-xs text-[#5A5752] italic bg-[#F7F6F2] p-2 rounded">
                              "{item.notes}"
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#F7F6F2] flex items-center justify-between text-sm">
                        <button
                          onClick={() => navigateToProduct(product.id)}
                          className="text-[#242424] hover:text-[#8C734B] flex items-center gap-1 font-medium cursor-pointer"
                        >
                          <span>Ver Detalhes</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => removeProductFromProjectRoom(project.id, activeRoom.id, item.id)}
                          className="text-[#5A5752] hover:text-red-600 flex items-center gap-1 text-xs cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remover</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* Modal: Adicionar Peça */}
      {addItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 border border-[#D9D1C5] shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <h3 className="font-serif text-xl text-[#242424]">Adicionar Peça a {activeRoom?.name}</h3>
              <button onClick={() => setAddItemModalOpen(false)} className="text-gray-400 hover:text-black">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmAddItem} className="space-y-4 text-sm">
              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Móvel ORO CASA:
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => {
                    setSelectedProductId(e.target.value);
                    const prod = products.find((p) => p.id === e.target.value);
                    if (prod) {
                      setFinishSelected(prod.finishes[0] || '');
                    }
                  }}
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.code}) — {formatBRL(p.price)}
                    </option>
                  ))}
                </select>
              </div>

              {chosenProduct && (
                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Acabamento:
                  </label>
                  <select
                    value={finishSelected}
                    onChange={(e) => setFinishSelected(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                  >
                    {chosenProduct.finishes.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Observações (opcional):
                </label>
                <textarea
                  rows={2}
                  value={itemNotes}
                  onChange={(e) => setItemNotes(e.target.value)}
                  placeholder="Ex: Centralizado no painel de TV; almofadas soltas em bouclé..."
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F7F6F2]">
                <button
                  type="button"
                  onClick={() => setAddItemModalOpen(false)}
                  className="px-4 py-2 border border-[#D9D1C5] rounded text-sm text-[#5A5752] hover:text-[#242424] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors cursor-pointer"
                >
                  Inserir no Ambiente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Adicionar Novo Ambiente ao Projeto */}
      {addRoomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 border border-[#D9D1C5] shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-2">
              <h3 className="font-serif text-lg text-[#242424]">Novo Ambiente</h3>
              <button onClick={() => setAddRoomModalOpen(false)} className="text-[#5A5752] hover:text-black cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRoom} className="space-y-4 text-sm">
              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Nome do Ambiente:
                </label>
                <input
                  type="text"
                  required
                  value={newRoomTitle}
                  onChange={(e) => setNewRoomTitle(e.target.value)}
                  placeholder="Ex: Home Theater, Adega, Hall Social"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddRoomModalOpen(false)}
                  className="px-3.5 py-2 border border-[#D9D1C5] rounded text-sm text-[#5A5752] hover:text-[#242424] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#242424] hover:bg-[#A58A60] text-white rounded font-medium uppercase tracking-wider text-xs cursor-pointer"
                >
                  Adicionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(roomToDelete)}
        title="Excluir ambiente"
        message={roomToDelete ? `Remover o ambiente "${roomToDelete.name}" e todas as suas peças especificadas?` : ''}
        confirmLabel="Excluir Ambiente"
        variant="danger"
        onConfirm={() => {
          if (roomToDelete) {
            deleteRoomFromProject(project.id, roomToDelete.id);
            setRoomToDelete(null);
          }
        }}
        onCancel={() => setRoomToDelete(null)}
      />
    </div>
  );
};
