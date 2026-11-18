import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { 
  ArrowLeft, 
  Printer, 
  Plus, 
  Trash2, 
  Copy, 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  XCircle,
  FileText,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import { QuoteStatus, QuoteItem } from '../../types/index.ts';
import { formatBRL, calculateItemTotal, calculateQuoteAggregate } from '../../utils/calculations.ts';
import { OroCasaLogo } from '../common/OroCasaLogo.tsx';

export const QuoteDetailView: React.FC = () => {
  const { 
    selectedQuoteId, 
    quotes, 
    updateQuote, 
    updateQuoteStatus, 
    duplicateQuote, 
    navigateToQuote,
    setCurrentView, 
    products, 
    operationalSettings,
    showToast 
  } = useApp();

  const quote = quotes.find((q) => q.id === selectedQuoteId) || quotes[0];

  const [addItemModalOpen, setAddItemModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const [itemQty, setItemQty] = useState<number>(1);
  const [itemDiscount, setItemDiscount] = useState<number>(5);
  const [itemFinish, setItemFinish] = useState<string>('');
  const [itemRoom, setItemRoom] = useState<string>('');
  const [itemNotes, setItemNotes] = useState<string>('');

  if (!quote) {
    return (
      <div className="py-20 text-center">
        <p>Orçamento não encontrado.</p>
        <button onClick={() => setCurrentView('portal-quotes')} className="mt-4 underline">
          Voltar à lista
        </button>
      </div>
    );
  }

  const chosenProduct = products.find((p) => p.id === selectedProductId);

  const handlePrint = () => {
    window.print();
  };

  const handleStatusChange = (newStatus: QuoteStatus) => {
    updateQuoteStatus(quote.id, newStatus);
  };

  const handleRemoveItem = (itemId: string) => {
    const updatedItems = quote.items.filter((it) => it.id !== itemId);
    updateQuote(quote.id, { items: updatedItems });
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod) return;

    const newItem: QuoteItem = {
      id: `qi-${Date.now()}`,
      productId: prod.id,
      quantity: Number(itemQty),
      unitPrice: prod.price,
      discountPercentage: Number(itemDiscount),
      finishSelected: itemFinish || prod.finishes[0],
      roomName: itemRoom,
      notes: itemNotes,
    };

    const updatedItems = [...quote.items, newItem];
    updateQuote(quote.id, { items: updatedItems });
    setAddItemModalOpen(false);
    setItemNotes('');
  };

  return (
    <div className="py-8 lg:py-12 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-5xl mx-auto px-6 space-y-6">
        {/* Navigation & Controls Bar (Hidden during print) */}
        <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded border border-[#D9D1C5]/60 shadow-xs">
          <button
            onClick={() => setCurrentView('portal-quotes')}
            className="flex items-center gap-1.5 text-sm text-[#5A5752] hover:text-[#242424] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar aos Orçamentos</span>
          </button>

          {/* Status selector & Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-sm">
              <span className="text-[#5A5752] uppercase text-xs tracking-wider font-semibold">Status:</span>
              <select
                value={quote.status}
                onChange={(e) => handleStatusChange(e.target.value as QuoteStatus)}
                className="px-2.5 py-1.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] font-medium"
              >
                <option value="draft">Em Elaboração</option>
                <option value="sent">Enviado ao Cliente</option>
                <option value="negotiation">Em Negociação</option>
                <option value="approved">Aprovado pelo Cliente</option>
                <option value="rejected">Recusado / Cancelado</option>
              </select>
            </div>

            <button
              onClick={() => setAddItemModalOpen(true)}
              className="px-3.5 py-1.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar Peça</span>
            </button>

            <button
              onClick={() => {
                const dupe = duplicateQuote(quote.id);
                navigateToQuote(dupe.id);
              }}
              className="px-3.5 py-1.5 border border-[#D9D1C5] hover:bg-[#F7F6F2] text-xs text-[#242424] rounded transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Duplicar proposta"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Duplicar</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-4 py-1.5 bg-[#A58A60] hover:bg-[#8C734B] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir / Gerar PDF</span>
            </button>
          </div>
        </div>

        {/* Printable Formal Proposal Document Sheet with ORO CASA Visual Identity */}
        <div className="bg-white p-8 sm:p-12 lg:p-16 rounded border border-[#D9D1C5]/80 shadow-md space-y-10 print:border-none print:shadow-none print:p-0">
          {/* Document Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b-2 border-[#242424] pb-8">
            <div className="space-y-2">
              <OroCasaLogo variant="dark" size="lg" />
              <p className="text-xs tracking-[0.2em] uppercase text-[#5A5752]">
                Mobiliário Solto Contemporâneo & Alta Marcenaria
              </p>
              <div className="text-xs text-[#5A5752] pt-2 space-y-0.5 leading-relaxed">
                <p>{operationalSettings.companyAddress}</p>
                <p>CNPJ: {operationalSettings.companyCnpj} · Tel: {operationalSettings.showroomPhone}</p>
              </div>
            </div>

            <div className="text-left sm:text-right space-y-1">
              <span className="text-xs tracking-[0.2em] uppercase text-[#8C734B] font-semibold block">
                Proposta Comercial Oficial
              </span>
              <div className="font-mono text-xl sm:text-2xl font-bold text-[#242424]">
                {quote.code}
              </div>
              <div className="text-sm text-[#5A5752]">
                Emissão: {new Date(quote.createdAt).toLocaleDateString('pt-BR')}
              </div>
              <div className="text-sm text-[#5A5752]">
                Validade: <strong className="text-[#242424]">{quote.validUntil ? new Date(quote.validUntil).toLocaleDateString('pt-BR') : '30 dias'}</strong>
              </div>
            </div>
          </div>

          {/* Client & Project Data Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-sm bg-[#F7F6F2] p-6 rounded border border-[#D9D1C5]/50">
            <div className="space-y-1.5">
              <span className="text-xs uppercase tracking-wider text-[#8C734B] font-semibold block">
                Destinatário / Cliente
              </span>
              <div className="font-serif text-xl text-[#242424] font-medium">{quote.clientName}</div>
              {quote.clientEmail && <p className="text-[#5A5752]">E-mail: {quote.clientEmail}</p>}
              {quote.clientPhone && <p className="text-[#5A5752]">Telefone: {quote.clientPhone}</p>}
              {quote.projectName && (
                <p className="text-[#242424] font-medium pt-1">
                  Projeto Associado: <span className="text-[#8C734B]">{quote.projectName}</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <span className="text-xs uppercase tracking-wider text-[#8C734B] font-semibold block">
                Atendimento & Especificação
              </span>
              <p className="text-[#242424] font-medium">
                Arquiteto Responsável: <span className="font-normal">{quote.architectName}</span>
              </p>
              <p className="text-[#242424] font-medium">
                Consultor ORO CASA: <span className="font-normal">{quote.salesPersonName || 'Lucas Santoro'}</span>
              </p>
              <div className="pt-2 text-xs text-[#5A5752]">
                Condição: Tabela de Fábrica com Comissão de Especificação CAU/CREA
              </div>
            </div>
          </div>

          {/* Table of Items */}
          <div className="space-y-4">
            <div className="text-xs uppercase tracking-wider font-semibold text-[#242424]">
              Relação de Mobiliário Solto Especificado
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b-2 border-[#242424] text-[#5A5752] text-xs uppercase tracking-wider">
                    <th className="py-3 text-left w-16">Item</th>
                    <th className="py-3 text-left">Descrição do Móvel & Acabamento</th>
                    <th className="py-3 text-center">Ambiente</th>
                    <th className="py-3 text-center w-16">Qtd</th>
                    <th className="py-3 text-right">Valor Unit.</th>
                    <th className="py-3 text-right">Desc.</th>
                    <th className="py-3 text-right">Total Líquido</th>
                    <th className="py-3 text-center print:hidden w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9D1C5]/40">
                  {quote.items.map((item, index) => {
                    const product = products.find((p) => p.id === item.productId);
                    const calc = calculateItemTotal(item.quantity, item.unitPrice, item.discountPercentage);

                    return (
                      <tr key={item.id} className="py-3">
                        <td className="py-3 text-[#5A5752] font-mono">{String(index + 1).padStart(2, '0')}</td>
                        <td className="py-3 space-y-1">
                          <div className="flex items-center gap-3">
                            {product?.images[0] && (
                              <img
                                src={product.images[0]}
                                alt={product.name}
                                referrerPolicy="no-referrer"
                                className="w-12 h-12 rounded object-cover bg-[#EFECE6] shrink-0"
                              />
                            )}
                            <div>
                              <div className="font-semibold text-[#242424] text-sm">
                                {product?.name || 'Móvel ORO CASA'}
                              </div>
                              <div className="text-xs text-[#5A5752] font-mono">
                                Código: {product?.code}
                              </div>
                              {item.finishSelected && (
                                <div className="text-xs text-[#8C734B] font-medium">
                                  Acabamento: {item.finishSelected}
                                </div>
                              )}
                              {item.notes && (
                                <div className="text-xs text-[#5A5752] italic">
                                  Obs: {item.notes}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3 text-center text-[#5A5752]">
                          {item.roomName || 'Área Social'}
                        </td>

                        <td className="py-3 text-center font-mono font-medium text-[#242424]">
                          {item.quantity}
                        </td>

                        <td className="py-3 text-right font-mono text-[#5A5752] tabular-nums">
                          {formatBRL(item.unitPrice)}
                        </td>

                        <td className="py-3 text-right font-mono text-[#5A5752] tabular-nums">
                          {item.discountPercentage > 0 ? `${item.discountPercentage}%` : '—'}
                        </td>

                        <td className="py-3 text-right font-mono font-semibold text-[#242424] tabular-nums">
                          {formatBRL(calc.netTotal)}
                        </td>

                        <td className="py-3 text-center print:hidden">
                          <button
                            onClick={() => handleRemoveItem(item.id)}
                            className="text-[#5A5752] hover:text-red-600 p-1 cursor-pointer"
                            title="Remover item da proposta"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Financial Totals Summary */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-8 pt-6 border-t border-[#D9D1C5]/60">
            {/* Payment terms & Notes */}
            <div className="max-w-md space-y-3 text-sm text-[#5A5752]">
              <span className="text-xs uppercase tracking-wider text-[#242424] font-semibold block">
                Condições de Pagamento & Entrega
              </span>
              <p className="leading-relaxed">
                {quote.notes || 'Pagamento padrão: 40% de sinal na confirmação do pedido e saldo em 3 parcelas mensais sem juros ou desconto de 5% à vista. Frete especializado com seguro incluso para a Grande São Paulo.'}
              </p>
              <div className="pt-2 text-xs space-y-1">
                <p>· Garantia estrutural de 5 anos para estruturas e estofados.</p>
                <p>· Certificado de autenticidade numerado e acompanhamento de entrega por equipe própria.</p>
              </div>
            </div>

            {/* Totals Table */}
            <div className="w-full sm:w-80 bg-[#F7F6F2] p-5 rounded border border-[#D9D1C5]/50 space-y-2.5 text-sm">
              <div className="flex justify-between text-[#5A5752]">
                <span>Subtotal Bruto:</span>
                <span className="font-mono tabular-nums">{formatBRL(quote.subtotal)}</span>
              </div>

              {quote.totalDiscount > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>Descontos Concedidos:</span>
                  <span className="font-mono tabular-nums">- {formatBRL(quote.totalDiscount)}</span>
                </div>
              )}

              <div className="pt-2 border-t border-[#D9D1C5]/60 flex justify-between text-sm font-semibold text-[#242424]">
                <span>Valor Total Líquido:</span>
                <span className="font-mono tabular-nums text-base text-[#8C734B]">
                  {formatBRL(quote.grandTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Formal Signature Area */}
          <div className="pt-12 grid grid-cols-1 sm:grid-cols-2 gap-12 text-center text-sm text-[#5A5752]">
            <div className="space-y-2">
              <div className="border-b border-[#D9D1C5] pb-6" />
              <p className="font-medium text-[#242424]">ORO CASA — Consultoria Comercial</p>
              <p className="text-xs">Departamento Técnico de Atendimento</p>
            </div>

            <div className="space-y-2">
              <div className="border-b border-[#D9D1C5] pb-6" />
              <p className="font-medium text-[#242424]">{quote.clientName}</p>
              <p className="text-xs">De acordo com a proposta e acabamentos</p>
            </div>
          </div>
        </div>
      </div>

      {/* Add Item to Quote Modal */}
      {addItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded max-w-md w-full p-6 space-y-4 border border-[#D9D1C5] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <h3 className="font-serif text-xl text-[#242424]">Adicionar Peça à Proposta</h3>
              <button onClick={() => setAddItemModalOpen(false)} className="text-gray-400 hover:text-black">
                ✕
              </button>
            </div>

            <form onSubmit={handleAddItem} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs uppercase text-[#5A5752] mb-1 font-medium">Móvel:</label>
                <select
                  value={selectedProductId}
                  onChange={(e) => {
                    setSelectedProductId(e.target.value);
                    const prod = products.find((p) => p.id === e.target.value);
                    if (prod) {
                      setItemFinish(prod.finishes[0] || '');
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
                  <label className="block text-xs uppercase text-[#5A5752] mb-1 font-medium">Acabamento:</label>
                  <select
                    value={itemFinish}
                    onChange={(e) => setItemFinish(e.target.value)}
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase text-[#5A5752] mb-1 font-medium">Quantidade:</label>
                  <input
                    type="number"
                    min={1}
                    value={itemQty}
                    onChange={(e) => setItemQty(Number(e.target.value))}
                    className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase text-[#5A5752] mb-1 font-medium">Desconto (%):</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={itemDiscount}
                    onChange={(e) => setItemDiscount(Number(e.target.value))}
                    className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase text-[#5A5752] mb-1 font-medium">Ambiente de Aplicação:</label>
                <input
                  type="text"
                  value={itemRoom}
                  onChange={(e) => setItemRoom(e.target.value)}
                  placeholder="Ex: Living Principal"
                  className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase text-[#5A5752] mb-1 font-medium">Observações:</label>
                <textarea
                  rows={2}
                  value={itemNotes}
                  onChange={(e) => setItemNotes(e.target.value)}
                  placeholder="Notas adicionais..."
                  className="w-full p-2 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F7F6F2]">
                <button
                  type="button"
                  onClick={() => setAddItemModalOpen(false)}
                  className="px-4 py-2 text-sm text-[#5A5752] hover:text-[#242424] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors cursor-pointer"
                >
                  Incluir na Proposta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
