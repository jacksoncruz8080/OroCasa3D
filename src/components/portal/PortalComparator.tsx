import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { X, Plus, Download, ArrowLeft, Scale, Printer, Lock } from 'lucide-react';
import { formatBRL, formatDimensions } from '../../utils/calculations.ts';
import { downloadProductSkpFile } from '../3d/modelStore.ts';
import { getThumbnailUrl } from '../../lib/imageUtils.ts';

export const PortalComparator: React.FC = () => {
  const { 
    currentUser,
    comparatorIds, 
    removeFromComparator, 
    clearComparator, 
    products, 
    categories, 
    navigateToProduct, 
    setCurrentView,
    showToast 
  } = useApp();

  const comparedProducts = products.filter((p) => comparatorIds.includes(p.id));

  const handlePrintMatrix = () => {
    window.print();
  };

  return (
    <div className="py-10 lg:py-14 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D9D1C5]/50 pb-4 print:border-none print:pb-0">
          <div className="space-y-1">
            <button
              onClick={() => setCurrentView(currentUser ? 'portal-dashboard' : 'catalog')}
              className="print:hidden flex items-center gap-1.5 text-sm text-[#5A5752] hover:text-[#242424] transition-colors mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{currentUser ? 'Voltar à Área Inicial' : 'Voltar para a Coleção'}</span>
            </button>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal tracking-tight">
              Comparador de Móveis
            </h1>
            <p className="text-sm text-[#5A5752]">
              {currentUser
                ? 'Compare até 4 móveis lado a lado para ver diferenças de medidas, materiais, acabamentos e preços.'
                : 'Compare até 4 móveis lado a lado para ver diferenças de medidas, materiais, acabamentos e prazos de entrega.'}
            </p>
          </div>

          <div className="print:hidden flex flex-wrap items-center gap-3">
            {comparedProducts.length > 0 && (
              <>
                <button
                  onClick={handlePrintMatrix}
                  className="px-4 py-2.5 border border-[#D9D1C5] hover:bg-white text-xs text-[#242424] font-medium rounded transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Printer className="w-4 h-4 text-[#8C734B]" />
                  <span>Imprimir Comparação</span>
                </button>
                <button
                  onClick={clearComparator}
                  className="px-4 py-2.5 border border-[#D9D1C5] hover:bg-white text-xs text-[#5A5752] hover:text-red-600 font-medium rounded transition-colors cursor-pointer"
                >
                  Limpar Todos
                </button>
              </>
            )}
            <button
              onClick={() => setCurrentView('catalog')}
              className="px-4 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors cursor-pointer shadow-xs"
            >
              Adicionar Móveis
            </button>
          </div>
        </div>

        {comparedProducts.length === 0 ? (
          <div className="bg-white p-12 rounded border border-[#D9D1C5]/60 text-center space-y-4">
            <Scale className="w-10 h-10 text-[#A58A60] mx-auto opacity-80" />
            <h3 className="font-serif text-2xl text-[#242424]">Nenhum móvel selecionado para comparar</h3>
            <p className="text-sm text-[#5A5752] max-w-md mx-auto leading-relaxed">
              {currentUser
                ? 'Escolha até 4 móveis no catálogo para comparar medidas, tecidos, madeiras, prazos de entrega e preços lado a lado.'
                : 'Escolha até 4 móveis no catálogo para comparar medidas, tecidos, madeiras, acabamentos e prazos de entrega lado a lado.'}
            </p>
            <button
              onClick={() => setCurrentView('catalog')}
              className="px-6 py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium cursor-pointer transition-colors"
            >
              Explorar Coleção ORO CASA
            </button>
          </div>
        ) : (
          <div className="bg-white rounded border border-[#D9D1C5]/60 shadow-xs overflow-x-auto print:shadow-none print:border-none">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#D9D1C5]/40 bg-[#F7F6F2]/50">
                  <th className="p-4 text-left font-semibold uppercase text-[#5A5752] tracking-wider w-44 shrink-0 text-xs">
                    Informações
                  </th>
                  {comparedProducts.map((p) => (
                    <th key={p.id} className="p-4 text-left min-w-[240px] max-w-[280px]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-[#8C734B] uppercase tracking-wider font-mono">{p.code}</div>
                          <div className="font-serif text-lg text-[#242424] font-medium pt-0.5">{p.name}</div>
                        </div>
                        <button
                          onClick={() => removeFromComparator(p.id)}
                          className="print:hidden text-[#5A5752] hover:text-red-600 p-1 rounded cursor-pointer"
                          title="Remover da comparação"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                  {/* Empty slots placeholders if less than 4 */}
                  {Array.from({ length: 4 - comparedProducts.length }).map((_, idx) => (
                    <th key={idx} className="print:hidden p-4 min-w-[200px] text-center border-l border-[#F7F6F2]">
                      <button
                        onClick={() => setCurrentView('catalog')}
                        className="w-full h-24 border-2 border-dashed border-[#D9D1C5] rounded flex flex-col items-center justify-center text-[#5A5752] hover:border-[#A58A60] hover:text-[#242424] transition-colors p-3 cursor-pointer"
                      >
                        <Plus className="w-4 h-4 mb-1 text-[#8C734B]" />
                        <span className="text-xs font-medium">Adicionar Móvel</span>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F7F6F2]">
                {/* Row: Photography */}
                <tr>
                  <td className="p-4 font-semibold text-[#5A5752] bg-[#F7F6F2]/30 text-xs uppercase tracking-wider">Foto</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4">
                      <div
                        onClick={() => navigateToProduct(p.id)}
                        className="aspect-[4/3] rounded overflow-hidden bg-[#EFECE6] border border-[#D9D1C5]/40 cursor-pointer group"
                      >
                        <img
                          src={getThumbnailUrl(p.images[0], 'card')}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    </td>
                  ))}
                  {Array.from({ length: 4 - comparedProducts.length }).map((_, idx) => (
                    <td key={idx} className="print:hidden p-4 bg-[#F7F6F2]/10" />
                  ))}
                </tr>

                {/* Row: Preço Profissional */}
                <tr>
                  <td className="p-4 font-semibold text-[#5A5752] bg-[#F7F6F2]/30 text-xs uppercase tracking-wider">Valor Tabela</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 text-sm">
                      {currentUser ? (
                        <span className="font-mono font-semibold text-[#242424] tabular-nums">
                          {formatBRL(p.price)}
                        </span>
                      ) : (
                        <div className="space-y-1">
                          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold text-[#8C734B]">
                            <Lock className="w-3.5 h-3.5" />
                            <span>Sob Consulta</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setCurrentView('login')}
                            className="print:hidden block text-xs text-[#5A5752] hover:text-[#242424] underline cursor-pointer"
                          >
                            Entrar para ver valores
                          </button>
                        </div>
                      )}
                    </td>
                  ))}
                  {Array.from({ length: 4 - comparedProducts.length }).map((_, idx) => (
                    <td key={idx} className="print:hidden p-4 bg-[#F7F6F2]/10" />
                  ))}
                </tr>

                {/* Row: Categoria */}
                <tr>
                  <td className="p-4 font-semibold text-[#5A5752] bg-[#F7F6F2]/30 text-xs uppercase tracking-wider">Categoria</td>
                  {comparedProducts.map((p) => {
                    const cat = categories.find((c) => c.id === p.category);
                    return (
                      <td key={p.id} className="p-4 text-[#242424]">
                        {cat?.name}
                      </td>
                    );
                  })}
                  {Array.from({ length: 4 - comparedProducts.length }).map((_, idx) => (
                    <td key={idx} className="print:hidden p-4 bg-[#F7F6F2]/10" />
                  ))}
                </tr>

                {/* Row: Dimensões */}
                <tr>
                  <td className="p-4 font-semibold text-[#5A5752] bg-[#F7F6F2]/30 text-xs uppercase tracking-wider">Medidas (L × A × P)</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 font-mono text-[#242424] tabular-nums">
                      {formatDimensions(p.dimensions)}
                      {p.dimensions.seatHeightCm && (
                        <div className="text-xs text-[#5A5752] pt-0.5">
                          Altura do assento: {p.dimensions.seatHeightCm} cm
                        </div>
                      )}
                    </td>
                  ))}
                  {Array.from({ length: 4 - comparedProducts.length }).map((_, idx) => (
                    <td key={idx} className="print:hidden p-4 bg-[#F7F6F2]/10" />
                  ))}
                </tr>

                {/* Row: Materiais Nobres */}
                <tr>
                  <td className="p-4 font-semibold text-[#5A5752] bg-[#F7F6F2]/30 text-xs uppercase tracking-wider">Materiais</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 text-[#5A5752] space-y-1">
                      {p.materials.map((m, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#A58A60] shrink-0" />
                          <span>{m}</span>
                        </div>
                      ))}
                    </td>
                  ))}
                  {Array.from({ length: 4 - comparedProducts.length }).map((_, idx) => (
                    <td key={idx} className="print:hidden p-4 bg-[#F7F6F2]/10" />
                  ))}
                </tr>

                {/* Row: Acabamentos */}
                <tr>
                  <td className="p-4 font-semibold text-[#5A5752] bg-[#F7F6F2]/30 text-xs uppercase tracking-wider">Opções de Acabamento</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 text-[#242424]">
                      <div className="flex flex-wrap gap-1.5">
                        {p.finishes.map((f, i) => (
                          <span key={i} className="text-xs bg-[#F7F6F2] px-2.5 py-0.5 rounded border border-[#D9D1C5]/60">
                            {f}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                  {Array.from({ length: 4 - comparedProducts.length }).map((_, idx) => (
                    <td key={idx} className="print:hidden p-4 bg-[#F7F6F2]/10" />
                  ))}
                </tr>

                {/* Row: Prazo de Fabricação */}
                <tr>
                  <td className="p-4 font-semibold text-[#5A5752] bg-[#F7F6F2]/30 text-xs uppercase tracking-wider">Prazo de Entrega</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 text-[#242424]">
                      {p.inStock ? (
                        <span className="text-emerald-700 font-medium">Pronta Entrega Showroom</span>
                      ) : (
                        <span>{p.leadTimeWeeks} semanas para produção</span>
                      )}
                    </td>
                  ))}
                  {Array.from({ length: 4 - comparedProducts.length }).map((_, idx) => (
                    <td key={idx} className="print:hidden p-4 bg-[#F7F6F2]/10" />
                  ))}
                </tr>

                {/* Row: Ações */}
                <tr className="print:hidden">
                  <td className="p-4 font-semibold text-[#5A5752] bg-[#F7F6F2]/30 text-xs uppercase tracking-wider">Ações</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 space-y-2">
                      <button
                        onClick={() => navigateToProduct(p.id)}
                        className="w-full py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white rounded text-xs uppercase tracking-wider font-medium transition-colors cursor-pointer"
                      >
                        Ver Detalhes
                      </button>
                      {currentUser && (
                        <button
                          onClick={() => downloadProductSkpFile(p, showToast)}
                          className="w-full py-2 border border-[#D9D1C5] hover:border-[#242424] text-xs text-[#242424] rounded flex items-center justify-center gap-1.5 transition-colors cursor-pointer font-medium"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Baixar SketchUp</span>
                        </button>
                      )}
                    </td>
                  ))}
                  {Array.from({ length: 4 - comparedProducts.length }).map((_, idx) => (
                    <td key={idx} className="p-4 bg-[#F7F6F2]/10" />
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
