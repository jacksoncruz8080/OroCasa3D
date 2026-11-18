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
            <span className="text-[11px] uppercase tracking-[0.35em] text-[#A58A60] font-semibold">
              Arquitetura & Especificação
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-white">
              Você é arquiteto ou profissional do setor?
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#D9D1C5] font-light leading-relaxed max-w-2xl mx-auto">
            Conheça nosso ambiente exclusivo para especificação de produtos, download de arquivos SketchUp e desenvolvimento de projetos.
          </p>

          {/* Clean 3-point feature strip with zero pills */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 pb-2 border-y border-[#383838]">
            <div className="flex flex-col items-center gap-2 p-3">
              <Box className="w-5 h-5 text-[#A58A60]" />
              <span className="text-xs uppercase tracking-wider text-white font-medium">Modelos 3D (.SKP)</span>
              <span className="text-[11px] text-[#A8A5A0] font-light">Blocos leves para SketchUp e Revit</span>
            </div>

            <div className="flex flex-col items-center gap-2 p-3">
              <FileSpreadsheet className="w-5 h-5 text-[#A58A60]" />
              <span className="text-xs uppercase tracking-wider text-white font-medium">Orçamentos com Identidade</span>
              <span className="text-[11px] text-[#A8A5A0] font-light">Propostas personalizadas em PDF</span>
            </div>

            <div className="flex flex-col items-center gap-2 p-3">
              <Lock className="w-5 h-5 text-[#A58A60]" />
              <span className="text-xs uppercase tracking-wider text-white font-medium">Tabela & Condições CAU</span>
              <span className="text-[11px] text-[#A8A5A0] font-light">Valores e prazos dedicados a escritórios</span>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => {
                setCurrentView('login');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-8 py-3.5 bg-[#A58A60] hover:bg-[#8C734B] text-white text-xs uppercase tracking-[0.2em] font-medium rounded flex items-center gap-2.5 transition-all shadow-sm cursor-pointer"
            >
              <span>Acessar Área Profissional</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => {
                setCurrentView('register-architect');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-6 py-3.5 bg-transparent border border-white/30 hover:border-white text-white text-xs uppercase tracking-[0.15em] font-medium rounded transition-all cursor-pointer"
            >
              Cadastrar Meu Escritório
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
