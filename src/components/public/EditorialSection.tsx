import React from 'react';
import { ORO_HERO_IMAGE, ORO_SIDEBOARD_SIENA } from '../../data/mockData.ts';

export const EditorialSection: React.FC = () => {
  return (
    <section className="py-20 lg:py-24 bg-[#EFECE6] border-b border-[#D9D1C5]/40 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Visual Showcase (7 cols) */}
          <div className="lg:col-span-7 relative">
            <div className="relative aspect-[16/10] overflow-hidden rounded shadow-sm">
              <img
                src={ORO_HERO_IMAGE}
                alt="Ambiente arquitetônico ORO CASA"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover filter brightness-[0.95]"
              />
            </div>
            {/* Architectural accent inset */}
            <div className="hidden sm:block absolute -bottom-8 -right-8 w-48 h-48 rounded overflow-hidden shadow-lg border-4 border-[#EFECE6]">
              <img
                src={ORO_SIDEBOARD_SIENA}
                alt="Detalhe de marcenaria ripada ORO CASA"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Editorial Message (5 cols) */}
          <div className="lg:col-span-5 space-y-6 lg:pl-6">
            <span className="text-[11px] uppercase tracking-[0.3em] text-[#A58A60] font-semibold">
              Curadoria de Mobiliário Solto
            </span>
            <blockquote className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#242424] font-normal leading-[1.3] text-balance">
              “Peças escolhidas para compor ambientes com identidade, equilíbrio e sofisticação.”
            </blockquote>
            <p className="text-xs sm:text-sm text-[#77746F] leading-relaxed font-light">
              Nossa produção une a alta precisão da engenharia com a sensibilidade da manufatura artesanal. Cada peça nasce da fusão de mármores nobres levigados, madeiras maciças de manejo responsável e couros de curtimento vegetal selecionados a dedo.
            </p>
            <div className="pt-2 text-[11px] tracking-[0.2em] text-[#242424] uppercase font-medium border-t border-[#D9D1C5]/60">
              Showroom ORO casa — Cuiabá, MT
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
