import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowRight, Box, FileSpreadsheet, Lock } from 'lucide-react';

export const ProfessionalCallout: React.FC = () => {
  const { setCurrentView } = useApp();

  return (
    <section className="py-20 lg:py-24 bg-[#242424] text-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-3xl mx-auto text-center space-y-8">
          <div className="space-y-3">
            <span className="text-xs uppercase tracking-[0.28em] text-[#D9B982] font-semibold">
              Para Arquitetos & Consultores
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-white">
              Você é arquiteto ou profissional do setor?
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#EAE4DA] font-normal leading-relaxed max-w-2xl mx-auto">
            Acesse nossa área exclusiva para consultar valores, montar bibliotecas de móveis, baixar arquivos 3D para SketchUp e preparar orçamentos para clientes.
          </p>

          {/* Clean 3-point feature strip with zero pills */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5 pb-3 border-y border-[#383838]">
            <div className="flex flex-col items-center gap-2 p-3">
              <Box className="w-5 h-5 text-[#D9B982]" />
              <span className="text-xs sm:text-sm uppercase tracking-wider text-white font-medium">Modelos 3D (SketchUp)</span>
              <span className="text-xs text-[#D9D1C5] font-normal">Blocos leves prontos para seus projetos</span>
            </div>

            <div className="flex flex-col items-center gap-2 p-3">
              <FileSpreadsheet className="w-5 h-5 text-[#D9B982]" />
              <span className="text-xs sm:text-sm uppercase tracking-wider text-white font-medium">Orçamentos em PDF</span>
              <span className="text-xs text-[#D9D1C5] font-normal">Propostas personalizadas para seus clientes</span>
            </div>

            <div className="flex flex-col items-center gap-2 p-3">
              <Lock className="w-5 h-5 text-[#D9B982]" />
              <span className="text-xs sm:text-sm uppercase tracking-wider text-white font-medium">Tabela & Condições CAU</span>
              <span className="text-xs text-[#D9D1C5] font-normal">Valores e prazos exclusivos para profissionais</span>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => {
                setCurrentView('login');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-8 py-3.5 bg-[#A58A60] hover:bg-[#8C734B] text-white text-xs sm:text-sm uppercase tracking-[0.15em] font-medium rounded flex items-center gap-2.5 transition-all shadow-sm cursor-pointer"
            >
              <span>Acessar Área Profissional</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setCurrentView('register-architect');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-6 py-3.5 bg-transparent border border-white/40 hover:border-white text-white text-xs sm:text-sm uppercase tracking-[0.12em] font-medium rounded transition-all cursor-pointer"
            >
              Cadastrar Meu Escritório
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
