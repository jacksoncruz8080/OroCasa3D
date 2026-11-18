import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { 
  FileText, 
  Plus, 
  ArrowLeft, 
  Copy, 
  Trash2, 
  Printer, 
  Eye, 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  XCircle, 
  ChevronRight,
  Sparkles 
} from 'lucide-react';
import { QuoteStatus } from '../../types/index.ts';
import { formatBRL } from '../../utils/calculations.ts';
import { ConfirmDialog } from '../common/ConfirmDialog.tsx';

export const PortalQuotes: React.FC = () => {
  const { 
    quotes, 
    duplicateQuote, 
    deleteQuote, 
    updateQuoteStatus, 
    navigateToQuote, 
    setCurrentView,
    createQuote,
    currentUser,
    projects,
    products 
  } = useApp();

  const [filterStatus, setFilterStatus] = useState<QuoteStatus | 'all'>('all');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [quoteToDelete, setQuoteToDelete] = useState<{ id: string; code: string } | null>(null);

  // New quote modal form states
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState(1);
  const [discountPercent, setDiscountPercent] = useState(5);
  const [notes, setNotes] = useState('Condição comercial válida para pagamento em 4x sem juros.');
  const [validUntil, setValidUntil] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  const filteredQuotes = filterStatus === 'all' 
    ? quotes 
    : quotes.filter((q) => q.status === filterStatus);

  const getStatusBadge = (status: QuoteStatus) => {
    switch (status) {
      case 'approved':
        return <span className="text-xs uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded font-medium flex items-center gap-1 w-fit"><CheckCircle className="w-3.5 h-3.5" /> Aprovado</span>;
      case 'sent':
        return <span className="text-xs uppercase tracking-wider text-blue-800 bg-blue-50 px-2.5 py-1 rounded font-medium flex items-center gap-1 w-fit"><Clock className="w-3.5 h-3.5" /> Enviado</span>;
      case 'negotiation':
        return <span className="text-xs uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-1 rounded font-medium flex items-center gap-1 w-fit"><AlertCircle className="w-3.5 h-3.5" /> Em Negociação</span>;
      case 'rejected':
        return <span className="text-xs uppercase tracking-wider text-red-800 bg-red-50 px-2.5 py-1 rounded font-medium flex items-center gap-1 w-fit"><XCircle className="w-3.5 h-3.5" /> Recusado</span>;
      default:
        return <span className="text-xs uppercase tracking-wider text-stone-700 bg-stone-100 px-2.5 py-1 rounded font-medium inline-block">Em Elaboração</span>;
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const product = products.find((p) => p.id === selectedProductId);
    if (!product) return;

    const proj = projects.find((p) => p.id === selectedProjectId);

    const newQuote = createQuote({
      clientName,
      clientEmail,
      clientPhone,
      projectId: proj?.id,
      projectName: proj?.name,
      architectId: currentUser?.id || 'usr-arq-01',
      architectName: currentUser?.name || 'Arquiteto',
      salesPersonName: 'Lucas Santoro (Consultoria ORO CASA)',
      items: [
        {
          id: `qi-${Date.now()}`,
          productId: product.id,
          quantity: Number(quantity),
          unitPrice: product.price,
          discountPercentage: Number(discountPercent),
          finishSelected: product.finishes[0],
          notes: 'Item inicial da proposta comercial.',
        },
      ],
      notes,
      validUntil,
      status: 'draft',
    });

    setCreateModalOpen(false);
    navigateToQuote(newQuote.id);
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
              Orçamentos & Propostas
            </h1>
            <p className="text-sm text-[#5A5752]">
              Crie, acompanhe e imprima orçamentos em PDF com a marca ORO CASA para enviar aos clientes.
            </p>
          </div>

          <button
            onClick={() => setCreateModalOpen(true)}
            className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors flex items-center gap-2 cursor-pointer shadow-xs self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Orçamento</span>
          </button>
        </div>

        {/* Filter bar by status */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 text-sm">
          <span className="text-xs text-[#5A5752] uppercase tracking-wider font-semibold mr-2">Filtrar:</span>
          {(['all', 'draft', 'sent', 'negotiation', 'approved', 'rejected'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3.5 py-1.5 rounded text-sm transition-colors whitespace-nowrap cursor-pointer ${
                filterStatus === status
                  ? 'bg-[#242424] text-white font-medium'
                  : 'bg-white text-[#5A5752] hover:text-[#242424] border border-[#D9D1C5]/50'
              }`}
            >
              {status === 'all' && 'Todos os Orçamentos'}
              {status === 'draft' && 'Em Elaboração'}
              {status === 'sent' && 'Enviados'}
              {status === 'negotiation' && 'Em Negociação'}
              {status === 'approved' && 'Aprovados'}
              {status === 'rejected' && 'Recusados'}
            </button>
          ))}
        </div>

        {/* Quotes List Table / Cards */}
        <div className="bg-white rounded border border-[#D9D1C5]/60 shadow-xs overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#D9D1C5]/50 bg-[#F7F6F2]/60 text-[#5A5752] uppercase tracking-wider text-xs">
                <th className="p-4 text-left">Código / Proposta</th>
                <th className="p-4 text-left">Cliente & Projeto</th>
                <th className="p-4 text-left">Status</th>
                <th className="p-4 text-left">Itens</th>
                <th className="p-4 text-left">Validade</th>
                <th className="p-4 text-right">Valor Total</th>
                <th className="p-4 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F7F6F2]">
              {filteredQuotes.map((q) => (
                <tr key={q.id} className="hover:bg-[#F7F6F2]/30 transition-colors">
                  <td className="p-4">
                    <div 
                      onClick={() => navigateToQuote(q.id)}
                      className="font-mono text-sm font-semibold text-[#242424] hover:text-[#8C734B] cursor-pointer"
                    >
                      {q.code}
                    </div>
                    <div className="text-xs text-[#5A5752]">
                      Emitido em: {new Date(q.createdAt).toLocaleDateString('pt-BR')}
                    </div>
                  </td>

                  <td className="p-4">
                    <div className="font-medium text-[#242424]">{q.clientName}</div>
                    {q.projectName && (
                      <div className="text-xs text-[#8C734B]">{q.projectName}</div>
                    )}
                  </td>

                  <td className="p-4">
                    {getStatusBadge(q.status)}
                  </td>

                  <td className="p-4 text-[#5A5752]">
                    {q.items.length} {q.items.length === 1 ? 'peça' : 'peças'}
                  </td>

                  <td className="p-4 text-[#5A5752]">
                    {q.validUntil ? new Date(q.validUntil).toLocaleDateString('pt-BR') : '30 dias'}
                  </td>

                  <td className="p-4 text-right font-mono text-sm font-semibold text-[#242424] tabular-nums">
                    {formatBRL(q.grandTotal)}
                  </td>

                  <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => navigateToQuote(q.id)}
                        className="p-1.5 hover:bg-[#F7F6F2] rounded text-[#242424] hover:text-[#8C734B] cursor-pointer"
                        title="Visualizar Proposta / Imprimir PDF"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => duplicateQuote(q.id)}
                        className="p-1.5 hover:bg-[#F7F6F2] rounded text-[#242424] hover:text-[#8C734B] cursor-pointer"
                        title="Duplicar Orçamento"
                      >
                        <Copy className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => setQuoteToDelete({ id: q.id, code: q.code })}
                        className="p-1.5 hover:bg-[#F7F6F2] rounded text-[#5A5752] hover:text-red-600 cursor-pointer"
                        title="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Quote Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 lg:p-8 space-y-5 border border-[#D9D1C5] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <h3 className="font-serif text-2xl text-[#242424]">Novo Orçamento Comercial</h3>
              <button onClick={() => setCreateModalOpen(false)} className="text-gray-400 hover:text-black">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase text-[#5A5752] mb-1 font-medium">Nome do Cliente *</label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: Dra. Juliana Brandão"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase text-[#5A5752] mb-1 font-medium">Projeto Relacionado</label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                  >
                    <option value="">Nenhum (Proposta Avulsa)</option>
                    {projects.map((proj) => (
                      <option key={proj.id} value={proj.id}>
                        {proj.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase text-[#5A5752] mb-1 font-medium">E-mail do Cliente</label>
                  <input
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="cliente@email.com"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase text-[#5A5752] mb-1 font-medium">Validade da Proposta</label>
                  <input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                  />
                </div>
              </div>

              {/* Initial Product Item Selection */}
              <div className="p-3.5 bg-[#F7F6F2] rounded border border-[#D9D1C5]/50 space-y-3">
                <span className="block text-xs uppercase tracking-wider font-semibold text-[#242424]">
                  Peça Inicial da Proposta:
                </span>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full p-2.5 bg-white border border-[#D9D1C5] rounded text-sm text-[#242424]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.code}) — {formatBRL(p.price)}
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#5A5752] mb-1 font-medium">Quantidade:</label>
                    <input
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      className="w-full p-2 bg-white border border-[#D9D1C5] rounded text-sm text-[#242424]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#5A5752] mb-1 font-medium">Desconto Comercial (%):</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(Number(e.target.value))}
                      className="w-full p-2 bg-white border border-[#D9D1C5] rounded text-sm text-[#242424]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase text-[#5A5752] mb-1 font-medium">Condições e Observações</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F7F6F2]">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 text-sm text-[#5A5752] hover:text-[#242424] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors cursor-pointer"
                >
                  Criar Orçamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(quoteToDelete)}
        title="Excluir orçamento"
        message={quoteToDelete ? `Deseja realmente excluir o orçamento ${quoteToDelete.code}?` : ''}
        confirmLabel="Excluir Orçamento"
        variant="danger"
        onConfirm={() => {
          if (quoteToDelete) {
            deleteQuote(quoteToDelete.id);
            setQuoteToDelete(null);
          }
        }}
        onCancel={() => setQuoteToDelete(null)}
      />
    </div>
  );
};
