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
          <div className="text-[10px] tracking-[0.3em] uppercase text-[#A58A60] font-semibold">
            Sobre a Oro Casa
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#242424] font-normal leading-[1.1]">
            Onde a alta arquitetura encontra a sensibilidade artesanal.
          </h1>
          <p className="text-sm sm:text-base text-[#77746F] leading-relaxed font-light">
            Nascida do encontro entre a tradição de estofaria italiana e a riqueza mineral e botânica brasileira, a ORO CASA desenvolve mobiliário solto autoral concebido para valorizar projetos de interiores que exigem perenidade e personalidade.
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
            <span className="text-[10px] tracking-[0.25em] uppercase text-[#A58A60] font-medium">
              Filosofia Construtiva
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#242424] font-normal">
              Silêncio visual e força material.
            </h2>
            <p className="text-xs sm:text-sm text-[#77746F] leading-relaxed font-light">
              Rejeitamos excessos ornamentais e soluções descartáveis. Nossas peças são desenhadas a partir de linhas puras e proporções silenciosas que dialogam com a luz natural e envelhecem com nobreza através de pátinas naturais.
            </p>
            <div className="pt-2">
              <button
                onClick={() => {
                  setCurrentView('catalog');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-6 py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors inline-flex items-center gap-2"
              >
                <span>Conhecer Catálogo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* 3 Pillars of Craftsmanship */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-[#D9D1C5]/40">
          <div className="bg-white p-8 rounded border border-[#D9D1C5]/40 space-y-4">
            <TreePine className="w-6 h-6 text-[#A58A60]" />
            <h3 className="font-serif text-xl text-[#242424]">Madeiras Nobres Certificadas</h3>
            <p className="text-xs text-[#77746F] leading-relaxed font-light">
              Trabalhamos exclusivamente com nogueira americana, freijó e carvalho provenientes de planos de manejo florestal sustentável com certificação de cadeia de custódia FSC.
            </p>
          </div>

          <div className="bg-white p-8 rounded border border-[#D9D1C5]/40 space-y-4">
            <Compass className="w-6 h-6 text-[#A58A60]" />
            <h3 className="font-serif text-xl text-[#242424]">Mármores Exóticos Levigados</h3>
            <p className="text-xs text-[#77746F] leading-relaxed font-light">
              Blocos selecionados de Calacatta Vagli, Travertino Navona e Verde Guatemala usinados com tecnologia CNC de 5 eixos e acabados manualmente para textura aveludada.
            </p>
          </div>

          <div className="bg-white p-8 rounded border border-[#D9D1C5]/40 space-y-4">
            <ShieldCheck className="w-6 h-6 text-[#A58A60]" />
            <h3 className="font-serif text-xl text-[#242424]">Suporte a Especificadores</h3>
            <p className="text-xs text-[#77746F] leading-relaxed font-light">
              Biblioteca de blocos 3D em formato .SKP para modelagem rápida, envio de amostras físicas de couros e tecidos para escritórios parceiros e consultoria de medidas especiais.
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
