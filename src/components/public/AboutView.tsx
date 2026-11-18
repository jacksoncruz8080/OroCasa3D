import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ORO_HERO_IMAGE, ORO_DINING_FIRENZE, ORO_SIDEBOARD_SIENA } from '../../data/mockData.ts';
import { ArrowRight, Compass, ShieldCheck, TreePine, Sparkles } from 'lucide-react';

export const AboutView: React.FC = () => {
  const { setCurrentView } = useApp();

  return (
    <div className="py-12 lg:py-20 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-20">
        {/* Header Hero */}
        <div className="max-w-3xl space-y-4">
          <div className="text-xs tracking-[0.25em] uppercase text-[#8C734B] font-semibold">
            Sobre a Oro Casa
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#242424] font-normal leading-[1.1]">
            Onde a alta arquitetura encontra o cuidado artesanal.
          </h1>
          <p className="text-base sm:text-lg text-[#5A5752] leading-relaxed font-normal">
            Unindo a tradição do estofado italiano e a riqueza dos materiais brasileiros, a ORO CASA cria móveis soltos pensados para durar e valorizar cada ambiente.
          </p>
        </div>

        {/* Photography Showcase */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 aspect-[16/10] rounded overflow-hidden shadow-xs">
            <img
              src={ORO_HERO_IMAGE}
              alt="Atelier ORO CASA"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover filter brightness-[0.95]"
            />
          </div>
          <div className="md:col-span-5 space-y-6">
            <span className="text-xs tracking-[0.2em] uppercase text-[#8C734B] font-semibold">
              Nossa Filosofia
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#242424] font-normal">
              Beleza atemporal e materiais verdadeiros.
            </h2>
            <p className="text-sm sm:text-base text-[#5A5752] leading-relaxed font-normal">
              Evitamos excessos e soluções descartáveis. Nossas peças são desenhadas com linhas limpas e proporções equilibradas para combinar com a luz natural e atravessar gerações.
            </p>
            <div className="pt-2">
              <button
                onClick={() => {
                  setCurrentView('catalog');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-6 py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs sm:text-sm uppercase tracking-wider font-medium rounded transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Conhecer Catálogo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 3 Pillars of Craftsmanship */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-[#D9D1C5]/40">
          <div className="bg-white p-8 rounded border border-[#D9D1C5]/40 space-y-4">
            <TreePine className="w-6 h-6 text-[#A58A60]" />
            <h3 className="font-serif text-xl sm:text-2xl text-[#242424]">Madeiras Nobres Certificadas</h3>
            <p className="text-sm text-[#5A5752] leading-relaxed font-normal">
              Trabalhamos com nogueira americana, freijó e carvalho provenientes de manejo florestal responsável com certificação ambiental.
            </p>
          </div>

          <div className="bg-white p-8 rounded border border-[#D9D1C5]/40 space-y-4">
            <Compass className="w-6 h-6 text-[#A58A60]" />
            <h3 className="font-serif text-xl sm:text-2xl text-[#242424]">Mármores Selecionados</h3>
            <p className="text-sm text-[#5A5752] leading-relaxed font-normal">
              Pedras naturais como Calacatta, Travertino e Verde Guatemala cortadas com precisão e acabadas manualmente para toque suave.
            </p>
          </div>

          <div className="bg-white p-8 rounded border border-[#D9D1C5]/40 space-y-4">
            <ShieldCheck className="w-6 h-6 text-[#A58A60]" />
            <h3 className="font-serif text-xl sm:text-2xl text-[#242424]">Apoio a Arquitetos</h3>
            <p className="text-sm text-[#5A5752] leading-relaxed font-normal">
              Modelos 3D prontos para SketchUp, envio de amostras físicas de tecidos e couros, e consultoria para medidas especiais.
            </p>
          </div>
        </div>

        {/* Dual Image & Quote Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          <div className="aspect-[4/3] rounded overflow-hidden shadow-xs">
            <img
              src={ORO_DINING_FIRENZE}
              alt="Mesa de jantar ORO CASA"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="aspect-[4/3] rounded overflow-hidden shadow-xs">
            <img
              src={ORO_SIDEBOARD_SIENA}
              alt="Aparador ORO CASA"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
