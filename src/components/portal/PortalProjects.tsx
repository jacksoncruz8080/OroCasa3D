import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { 
  FolderKanban, 
  Plus, 
  ArrowLeft, 
  FileText, 
  Trash2, 
  ChevronRight, 
  Box, 
  X,
  ExternalLink 
} from 'lucide-react';
import { formatBRL } from '../../utils/calculations.ts';

export const PortalProjects: React.FC = () => {
  const { 
    projects, 
    addProject, 
    deleteProject, 
    navigateToProject, 
    setCurrentView,
    generateQuoteFromProject,
    products
  } = useApp();

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [description, setDescription] = useState('');
  const [roomInputs, setRoomInputs] = useState<string[]>([
    'Sala de Estar',
    'Sala de Jantar',
    'Suíte Master',
    'Varanda Gourmet',
  ]);
  const [newRoomName, setNewRoomName] = useState('');

  const handleAddRoomTag = () => {
    if (newRoomName.trim() && !roomInputs.includes(newRoomName.trim())) {
      setRoomInputs([...roomInputs, newRoomName.trim()]);
      setNewRoomName('');
    }
  };

  const handleRemoveRoomTag = (room: string) => {
    setRoomInputs(roomInputs.filter((r) => r !== room));
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (roomInputs.length === 0) {
      alert('Adicione pelo menos um ambiente ao projeto.');
      return;
    }
    const created = addProject({
      name,
      clientName,
      description,
      rooms: roomInputs,
    });
    setCreateModalOpen(false);
    setName('');
    setClientName('');
    setDescription('');
    navigateToProject(created.id);
  };

  return (
    <div className="py-10 lg:py-14 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D9D1C5]/50 pb-4">
          <div className="space-y-1">
            <button
              onClick={() => setCurrentView('portal-dashboard')}
              className="flex items-center gap-1.5 text-xs text-[#77746F] hover:text-[#242424] transition-colors mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar ao Dashboard</span>
            </button>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal">
              Projetos de Arquitetura & Interiores
            </h1>
            <p className="text-xs text-[#77746F] font-light">
              Organize especificações por cliente e ambiente, adicione notas técnicas e gere orçamentos consolidados.
            </p>
          </div>

          <button
            onClick={() => setCreateModalOpen(true)}
            className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors flex items-center gap-2 cursor-pointer shadow-xs self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Criar Novo Projeto</span>
          </button>
        </div>

        {/* Projects List Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {projects.map((project) => {
            const totalPieces = project.rooms.reduce((acc, r) => acc + r.items.length, 0);

            // Compute total estimated project value
            let estimatedTotal = 0;
            project.rooms.forEach((r) => {
              r.items.forEach((it) => {
                const prod = products.find((p) => p.id === it.productId);
                if (prod) {
                  estimatedTotal += prod.price * it.quantity;
                }
              });
            });

            return (
              <div
                key={project.id}
                className="bg-white rounded border border-[#D9D1C5]/60 p-6 lg:p-8 shadow-xs flex flex-col justify-between space-y-6 hover:border-[#A58A60] transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-[10px] text-[#A58A60] uppercase tracking-wider font-semibold">
                        Cliente: {project.clientName}
                      </div>
                      <h3
                        onClick={() => navigateToProject(project.id)}
                        className="font-serif text-2xl text-[#242424] font-medium hover:text-[#A58A60] transition-colors cursor-pointer"
                      >
                        {project.name}
                      </h3>
                    </div>
                    <button
                      onClick={() => {
                        if (confirm(`Deseja excluir o projeto "${project.name}"?`)) {
                          deleteProject(project.id);
                        }
                      }}
                      className="text-gray-400 hover:text-red-600 p-1"
                      title="Excluir projeto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-[#77746F] leading-relaxed font-light">
                    {project.description}
                  </p>

                  {/* Ambientes Badges */}
                  <div className="space-y-2 pt-2">
                    <span className="text-[10px] uppercase tracking-wider text-[#77746F] font-semibold">
                      Ambientes Planejados ({project.rooms.length}):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {project.rooms.map((room) => (
                        <span
                          key={room.id}
                          className="px-2.5 py-1 bg-[#F7F6F2] border border-[#D9D1C5]/50 rounded text-xs text-[#242424]"
                        >
                          {room.name} <strong className="text-[#A58A60]">({room.items.length})</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F7F6F2] space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[#77746F]">Total de Móveis: </span>
                      <strong className="text-[#242424]">{totalPieces} unidades</strong>
                    </div>
                    <div>
                      <span className="text-[#77746F]">Estimativa: </span>
                      <strong className="font-mono text-[#242424] font-semibold tabular-nums">
                        {formatBRL(estimatedTotal)}
                      </strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => navigateToProject(project.id)}
                      className="py-2.5 px-3 border border-[#242424] hover:bg-[#242424] hover:text-white text-[#242424] text-xs uppercase tracking-wider rounded font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>Abrir Ambientes</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => {
                        const newQ = generateQuoteFromProject(project.id);
                        setCurrentView('portal-quotes');
                      }}
                      className="py-2.5 px-3 bg-[#A58A60] hover:bg-[#8C734B] text-white text-xs uppercase tracking-wider rounded font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Gerar Orçamento</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create Project Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded max-w-lg w-full p-6 lg:p-8 space-y-5 border border-[#D9D1C5] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <h3 className="font-serif text-2xl text-[#242424]">Novo Projeto de Arquitetura</h3>
              <button onClick={() => setCreateModalOpen(false)} className="text-gray-400 hover:text-black">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Nome do Projeto *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Cobertura Vista Panorâmica"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60]"
                />
              </div>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Nome do Cliente *</label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Ex: Família Carvalho"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60]"
                />
              </div>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Descrição ou Conceito</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex: Projeto residencial com foco em integração espacial e materiais naturais..."
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60]"
                />
              </div>

              <div>
                <label className="block uppercase text-[#77746F] mb-1 font-medium">Ambientes do Projeto</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="Adicionar ambiente (ex: Suíte Hóspedes)"
                    className="flex-1 p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddRoomTag();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddRoomTag}
                    className="px-3 py-2 bg-[#242424] text-white rounded text-xs"
                  >
                    Adicionar
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {roomInputs.map((room) => (
                    <span
                      key={room}
                      className="px-2.5 py-1 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-xs flex items-center gap-1.5 text-[#242424]"
                    >
                      <span>{room}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveRoomTag(room)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#F7F6F2]">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#77746F]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors"
                >
                  Salvar Projeto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
