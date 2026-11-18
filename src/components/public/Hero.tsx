import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ORO_HERO_IMAGE } from '../../data/mockData.ts';
import { ArrowRight } from 'lucide-react';

export const Hero: React.FC = () => {
  const { setCurrentView } = useApp();

  return (
    <section className="relative w-full min-h-[82vh] lg:min-h-[88vh] flex items-end justify-start overflow-hidden bg-[#242424]">
      {/* Background Photography with subtle editorial zoom/fade */}
      <img
        src={ORO_HERO_IMAGE}
        alt="Ambiente arquitetônico ORO CASA com sofá curvo e mesa travertino"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center filter brightness-[0.88] contrast-[1.03]"
      />

      {/* Measured architectural scrim for pure legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />

      {/* Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 pb-16 lg:pb-24 w-full">
        <div className="max-w-2xl text-white space-y-6">
          <div className="space-y-2.5">
            <span className="text-xs uppercase tracking-[0.28em] text-[#E6DFD3] font-medium">
              Design Contemporâneo & Alta Marcenaria
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.1] tracking-tight text-white text-balance">
              Mobiliário que transforma espaços.
            </h1>
          </div>

          <p className="text-base sm:text-lg text-[#EAE4DA] font-normal leading-relaxed max-w-xl text-balance">
            Uma seleção de peças que traduzem elegância, autenticidade e personalidade.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              onClick={() => {
                setCurrentView('catalog');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-6 py-3.5 bg-white text-[#242424] hover:bg-[#A58A60] hover:text-white transition-all text-xs sm:text-sm uppercase tracking-[0.15em] font-medium rounded flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <span>Explorar Coleção</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setCurrentView('about');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-6 py-3.5 bg-transparent border border-white/70 text-white hover:border-white hover:bg-white/15 transition-all text-xs sm:text-sm uppercase tracking-[0.15em] font-medium rounded cursor-pointer backdrop-blur-xs"
            >
              Conheça a Oro Casa
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
