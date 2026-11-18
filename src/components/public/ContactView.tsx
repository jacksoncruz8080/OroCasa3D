import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { MapPin, Phone, Mail, Clock, Calendar, MessageSquare, ArrowRight, Check } from 'lucide-react';

export const ContactView: React.FC = () => {
  const { showToast } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [interest, setInterest] = useState('especificacao-projeto');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    showToast('Agendamento recebido! Nossa equipe entrará em contato para confirmar o horário.');
  };

  return (
    <div className="py-12 lg:py-20 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-2xl mb-12 space-y-3">
          <div className="text-xs tracking-[0.25em] uppercase text-[#8C734B] font-semibold">
            Atendimento Exclusivo
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#242424] font-normal tracking-tight">
            Showroom & Agendamentos
          </h1>
          <p className="text-sm sm:text-base text-[#5A5752] font-normal leading-relaxed">
            Recebemos arquitetos, designers de interiores e clientes com atendimento individual, mostruário físico de tecidos e madeiras e café especial.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Contact details & Map (5 cols) */}
          <div className="lg:col-span-5 space-y-8">
            <div className="bg-white p-8 rounded border border-[#D9D1C5]/60 shadow-xs space-y-6">
              <h3 className="font-serif text-2xl text-[#242424]">Showroom Cuiabá</h3>

              <div className="space-y-4 text-sm text-[#5A5752]">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#A58A60] shrink-0 mt-1" />
                  <div>
                    <strong className="text-[#242424] block">Endereço</strong>
                    Av. São Sebastião, 2271 - Popular<br />
                    Cuiabá - MT, 78045-400
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#A58A60] shrink-0 mt-1" />
                  <div className="w-full">
                    <strong className="text-[#242424] block mb-1">Horário de Funcionamento</strong>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 max-w-[260px]">
                      <span>Segunda a Sexta:</span>
                      <span className="text-[#242424] font-medium">09:00–18:00</span>
                      <span>Sábado:</span>
                      <span className="text-[#242424] font-medium">09:00–13:00</span>
                      <span>Domingo:</span>
                      <span className="text-[#5A5752]">Fechado</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#A58A60] shrink-0 mt-1" />
                  <div>
                    <strong className="text-[#242424] block">Telefone / WhatsApp</strong>
                    <a href="tel:+5565999116685" className="hover:text-[#A58A60] transition-colors">
                      (65) 99911-6685
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#A58A60] shrink-0 mt-1" />
                  <div>
                    <strong className="text-[#242424] block">E-mail Comercial</strong>
                    atendimento@orocasa.com.br
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#F7F6F2]">
                <a
                  href="https://wa.me/5565999116685?text=Olá,%20gostaria%20de%20agendar%20uma%20visita%20ao%20Showroom%20da%20ORO%20casa."
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs sm:text-sm uppercase tracking-wider font-medium rounded flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Falar Direto no WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Architectural Sample Request note */}
            <div className="bg-[#EFECE6] p-6 rounded border border-[#D9D1C5]/60 text-sm text-[#5A5752] space-y-2">
              <h4 className="font-semibold text-[#242424] uppercase tracking-wider text-xs">
                Mala de Amostras para Escritórios
              </h4>
              <p className="font-normal leading-relaxed">
                Escritórios de arquitetura com cadastro ativo podem solicitar amostras físicas de mármores, lâminas de madeira e couros para apresentar aos clientes.
              </p>
            </div>
          </div>

          {/* Right Column: Appointment Form (7 cols) */}
          <div className="lg:col-span-7 bg-white p-8 lg:p-10 rounded border border-[#D9D1C5]/60 shadow-xs">
            {submitted ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#A58A60]/10 text-[#A58A60] flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-2xl text-[#242424]">Solicitação Recebida</h3>
                <p className="text-sm text-[#5A5752] max-w-md mx-auto leading-relaxed">
                  Agradecemos seu contato. Um de nossos consultores entrará em contato em até 2 horas úteis para confirmar seu horário.
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="mt-4 px-6 py-2.5 border border-[#242424] text-xs sm:text-sm uppercase tracking-wider rounded hover:bg-[#242424] hover:text-white transition-colors cursor-pointer"
                >
                  Novo Agendamento
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-1">
                  <h3 className="font-serif text-2xl text-[#242424]">Agende uma Visita com Consultor</h3>
                  <p className="text-sm text-[#5A5752] font-normal">
                    Preencha o formulário abaixo para reservar horário com atendimento exclusivo.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#5A5752] mb-1.5 font-semibold">Nome Completo *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Mariana Mendes"
                      className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#5A5752] mb-1.5 font-semibold">E-mail *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="mariana@escritorio.arq.br"
                      className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#5A5752] mb-1.5 font-semibold">Telefone / WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(65) 99911-6685"
                      className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#5A5752] mb-1.5 font-semibold">Data Sugerida</label>
                    <input
                      type="date"
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60]"
                    />
                  </div>
                </div>

                <div className="text-sm">
                  <label className="block text-xs uppercase tracking-wider text-[#5A5752] mb-1.5 font-semibold">Objetivo do Atendimento</label>
                  <select
                    value={interest}
                    onChange={(e) => setInterest(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  >
                    <option value="especificacao-projeto">Escolha de móveis para projeto residencial ou comercial</option>
                    <option value="conhecer-showroom">Visita guiada ao Showroom</option>
                    <option value="solicitacao-amostras">Retirada de caixa de amostras de tecidos e pedras</option>
                    <option value="orcamento-direto">Alinhamento de orçamento em aberto</option>
                  </select>
                </div>

                <div className="text-sm">
                  <label className="block text-xs uppercase tracking-wider text-[#5A5752] mb-1.5 font-semibold">Detalhes ou Preferências</label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Conte brevemente sobre o ambiente, prazos ou móveis que mais gostou..."
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs sm:text-sm uppercase tracking-[0.15em] font-medium rounded transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <span>Confirmar Solicitação de Visita</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
