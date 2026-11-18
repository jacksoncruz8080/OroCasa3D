import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { X, Plus, Download, FolderPlus, ArrowLeft, Scale, Printer } from 'lucide-react';
import { formatBRL, formatDimensions } from '../../utils/calculations.ts';
import { downloadProductSkpFile } from '../3d/modelStore.ts';

export const PortalComparator: React.FC = () => {
  const { 
    comparatorIds, 
    removeFromComparator, 
    clearComparator, 
    products, 
    categories, 
    manufacturers, 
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
              onClick={() => setCurrentView('portal-dashboard')}
              className="print:hidden flex items-center gap-1.5 text-xs text-[#77746F] hover:text-[#242424] transition-colors mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar ao Dashboard</span>
            </button>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal tracking-tight">
              Matriz Comparativa de Mobiliário
            </h1>
            <p className="text-xs text-[#77746F] font-light">
              Análise comparativa de proporções, matérias-primas, acabamentos e valores comerciais.
            </p>
          </div>

          <div className="print:hidden flex flex-wrap items-center gap-3">
            {comparedProducts.length > 0 && (
              <>
                <button
                  onClick={handlePrintMatrix}
                  className="px-3.5 py-2 border border-[#D9D1C5] hover:bg-white text-xs text-[#242424] rounded transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5 text-[#A58A60]" />
                  <span>Imprimir Matriz</span>
                </button>
                <button
                  onClick={clearComparator}
                  className="px-3.5 py-2 border border-[#D9D1C5] hover:bg-white text-xs text-[#77746F] hover:text-red-600 rounded transition-colors cursor-pointer"
                >
                  Limpar Todos
                </button>
              </>
            )}
            <button
              onClick={() => setCurrentView('catalog')}
              className="px-4 py-2 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium transition-colors cursor-pointer shadow-xs"
            >
              Adicionar Peças
            </button>
          </div>
        </div>

        {comparedProducts.length === 0 ? (
          <div className="bg-white p-12 rounded border border-[#D9D1C5]/60 text-center space-y-4">
            <Scale className="w-10 h-10 text-[#A58A60] mx-auto opacity-70" />
            <h3 className="font-serif text-2xl text-[#242424]">Nenhuma peça na matriz</h3>
            <p className="text-xs text-[#77746F] max-w-md mx-auto leading-relaxed">
              Adicione até 4 móveis para confrontar dimensões técnicas, tecidos, pedras nobres e prazos de fabricação.
            </p>
            <button
              onClick={() => setCurrentView('catalog')}
              className="px-6 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider rounded font-medium cursor-pointer transition-colors"
            >
              Explorar Coleção ORO CASA
            </button>
          </div>
        ) : (
          <div className="bg-white rounded border border-[#D9D1C5]/60 shadow-xs overflow-x-auto print:shadow-none print:border-none">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#D9D1C5]/40 bg-[#F7F6F2]/50">
                  <th className="p-4 text-left font-semibold uppercase text-[#77746F] tracking-wider w-44 shrink-0 text-[10px]">
                    Especificação Técnica
                  </th>
                  {comparedProducts.map((p) => (
                    <th key={p.id} className="p-4 text-left min-w-[240px] max-w-[280px]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] text-[#A58A60] uppercase tracking-wider font-mono">{p.code}</div>
                          <div className="font-serif text-lg text-[#242424] font-medium pt-0.5">{p.name}</div>
                        </div>
                        <button
                          onClick={() => removeFromComparator(p.id)}
                          className="print:hidden text-[#77746F] hover:text-red-600 p-1 rounded cursor-pointer"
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
                        className="w-full h-24 border-2 border-dashed border-[#D9D1C5] rounded flex flex-col items-center justify-center text-[#77746F] hover:border-[#A58A60] hover:text-[#242424] transition-colors p-3 cursor-pointer"
                      >
                        <Plus className="w-4 h-4 mb-1 text-[#A58A60]" />
                        <span className="text-[11px]">Adicionar Peça</span>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F7F6F2]">
                {/* Row: Photography */}
                <tr>
                  <td className="p-4 font-semibold text-[#77746F] bg-[#F7F6F2]/30">Fotografia</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4">
                      <div
                        onClick={() => navigateToProduct(p.id)}
                        className="aspect-[4/3] rounded overflow-hidden bg-[#EFECE6] border border-[#D9D1C5]/40 cursor-pointer group"
                      >
                        <img
                          src={p.images[0]}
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
                  <td className="p-4 font-semibold text-[#77746F] bg-[#F7F6F2]/30">Valor Tabela Fábrica</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 font-mono font-semibold text-[#242424] text-sm tabular-nums">
                      {formatBRL(p.price)}
                    </td>
                  ))}
                  {Array.from({ length: 4 - comparedProducts.length }).map((_, idx) => (
                    <td key={idx} className="print:hidden p-4 bg-[#F7F6F2]/10" />
                  ))}
                </tr>

                {/* Row: Categoria */}
                <tr>
                  <td className="p-4 font-semibold text-[#77746F] bg-[#F7F6F2]/30">Linha / Categoria</td>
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
                  <td className="p-4 font-semibold text-[#77746F] bg-[#F7F6F2]/30">Dimensões (L × A × P)</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 font-mono text-[#242424] tabular-nums">
                      {formatDimensions(p.dimensions)}
                      {p.dimensions.seatHeightCm && (
                        <div className="text-[10px] text-[#77746F] pt-0.5">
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
                  <td className="p-4 font-semibold text-[#77746F] bg-[#F7F6F2]/30">Composição Material</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 text-[#77746F] space-y-1">
                      {p.materials.map((m, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-[#A58A60]" />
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
                  <td className="p-4 font-semibold text-[#77746F] bg-[#F7F6F2]/30">Opções de Acabamento</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 text-[#77746F]">
                      <div className="flex flex-wrap gap-1">
                        {p.finishes.map((f, i) => (
                          <span key={i} className="text-[10px] bg-[#F7F6F2] px-2 py-0.5 rounded border border-[#D9D1C5]/50">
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
                  <td className="p-4 font-semibold text-[#77746F] bg-[#F7F6F2]/30">Prazo de Produção</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 text-[#242424]">
                      {p.inStock ? (
                        <span className="text-emerald-700 font-medium">Pronta Entrega Showroom</span>
                      ) : (
                        <span>{p.leadTimeWeeks} semanas artesanais</span>
                      )}
                    </td>
                  ))}
                  {Array.from({ length: 4 - comparedProducts.length }).map((_, idx) => (
                    <td key={idx} className="print:hidden p-4 bg-[#F7F6F2]/10" />
                  ))}
                </tr>

                {/* Row: Ações */}
                <tr className="print:hidden">
                  <td className="p-4 font-semibold text-[#77746F] bg-[#F7F6F2]/30">Ações de Projeto</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="p-4 space-y-2">
                      <button
                        onClick={() => navigateToProduct(p.id)}
                        className="w-full py-2 bg-[#242424] hover:bg-[#A58A60] text-white rounded text-xs uppercase tracking-wider font-medium transition-colors cursor-pointer"
                      >
                        Ver Detalhes
                      </button>
                      <button
                        onClick={() => downloadProductSkpFile(p, showToast)}
                        className="w-full py-1.5 border border-[#D9D1C5] hover:border-[#242424] text-xs text-[#242424] rounded flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>Baixar SketchUp</span>
                      </button>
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
