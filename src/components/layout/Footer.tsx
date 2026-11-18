import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowUpRight } from 'lucide-react';
import { OroCasaLogo } from '../common/OroCasaLogo.tsx';

export const Footer: React.FC = () => {
  const { setCurrentView } = useApp();

  return (
    <footer className="bg-[#242424] text-[#F7F6F2] pt-16 pb-12 border-t border-[#383838]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 pb-16 border-b border-[#383838]">
          {/* Brand Column */}
          <div className="space-y-4">
            <div>
              <OroCasaLogo variant="light" size="lg" />
            </div>
            <p className="text-sm text-[#D9D1C5] leading-relaxed max-w-xs font-normal">
              Mobiliário solto contemporâneo que transforma espaços com equilíbrio, autenticidade e design atemporal.
            </p>
            <div className="pt-2 text-xs text-[#D9B982] tracking-wider uppercase font-medium">
              Cuiabá · Mato Grosso
            </div>
          </div>

          {/* Showroom & Contact */}
          <div className="space-y-3">
            <h3 className="text-xs tracking-[0.2em] uppercase text-white font-semibold">
              Showroom & Contato
            </h3>
            <p className="text-sm text-[#D9D1C5] leading-relaxed">
              Av. São Sebastião, 2271 — Popular<br />
              Cuiabá — MT, 78045-400<br />
              Tel: <a href="tel:+5565999116685" className="text-white hover:text-[#D9B982] transition-colors font-medium">(65) 99911-6685</a>
            </p>
            <div className="pt-1 text-xs sm:text-sm text-[#D9D1C5] space-y-1">
              <p>Segunda a Sexta: 09:00–18:00</p>
              <p>Sábado: 09:00–13:00</p>
              <p>Domingo: Fechado</p>
            </div>
          </div>

          {/* Institutional Navigation */}
          <div className="space-y-3">
            <h3 className="text-xs tracking-[0.2em] uppercase text-white font-semibold">
              Navegação
            </h3>
            <ul className="space-y-2.5 text-sm text-[#D9D1C5]">
              <li>
                <button
                  onClick={() => {
                    setCurrentView('catalog');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Catálogo de Coleções
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setCurrentView('about');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Sobre a Oro Casa
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setCurrentView('login');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#D9B982] transition-colors flex items-center gap-1 cursor-pointer"
                >
                  Área de Arquitetos e Vendedores
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setCurrentView('contact');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Agendar Visita ao Showroom
                </button>
              </li>
            </ul>
          </div>

          {/* Social & WhatsApp */}
          <div className="space-y-3">
            <h3 className="text-xs tracking-[0.2em] uppercase text-white font-semibold">
              Atendimento Dedicado
            </h3>
            <p className="text-sm text-[#D9D1C5]">
              Consultores disponíveis para tirar dúvidas e ajudar na escolha dos móveis.
            </p>
            <div className="space-y-2.5 pt-1">
              <a
                href="https://wa.me/5565999116685?text=Olá,%20gostaria%20de%20informações%20sobre%20as%20peças%20da%20ORO%20casa."
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#333333] hover:bg-[#A58A60] text-white text-xs sm:text-sm rounded transition-colors"
              >
                <span>Falar no WhatsApp</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
              <div className="text-xs sm:text-sm text-[#D9D1C5]">
                Instagram: <span className="text-white font-medium">@lojaorocasa</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom row: Clean minimal copyright */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#B8B4AC]">
          <div>
            © {new Date().getFullYear()} ORO CASA Indústria & Comércio de Móveis Ltda. Todos os direitos reservados.
          </div>
          <div className="flex items-center gap-6">
            <span>Madeiras Nativas com Manejo Sustentável Certificado</span>
            <span>·</span>
            <span>Privacidade & Termos</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
