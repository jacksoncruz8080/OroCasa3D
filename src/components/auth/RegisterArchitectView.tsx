import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowLeft, Check, ShieldCheck, Sparkles, Building2, User, Eye, EyeOff } from 'lucide-react';
import { OroCasaLogo } from '../common/OroCasaLogo.tsx';

export const RegisterArchitectView: React.FC = () => {
  const { registerArchitect, setCurrentView, setCurrentUser, showToast } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [caurcau, setCaurcau] = useState('');
  const [city, setCity] = useState('São Paulo');
  const [state, setState] = useState('SP');
  const [specialty, setSpecialty] = useState('Residencial de Alto Padrão');
  const [instagram, setInstagram] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const [submitted, setSubmitted] = useState(false);
  const [registeredUser, setRegisteredUser] = useState<any>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreeTerms) {
      showToast('Por favor, aceite os termos de credenciamento profissional.');
      return;
    }

    const newUser = {
      name,
      email,
      phone,
      company,
      caurcau: caurcau || 'CAU em Análise',
      city,
      state,
      specialty,
      instagram,
    };

    registerArchitect(newUser);
    setRegisteredUser({
      ...newUser,
      id: `usr-arq-${Date.now()}`,
      role: 'architect',
      status: 'pending_approval',
      createdAt: new Date().toISOString(),
    });
    setSubmitted(true);
  };

  const handleInstantApprovalTest = () => {
    if (!registeredUser) return;
    const activeUser = {
      ...registeredUser,
      status: 'active' as const,
    };
    setCurrentUser(activeUser);
    setCurrentView('portal-dashboard');
    showToast(`Credencial liberada para testes: Bem-vindo(a), ${activeUser.name}!`);
  };

  return (
    <div className="py-16 lg:py-24 bg-[#F7F6F2] min-h-screen px-6">
      <div className="max-w-2xl mx-auto bg-white p-8 lg:p-12 rounded border border-[#D9D1C5]/70 shadow-xs space-y-8">
        
        {/* Back Link */}
        <button
          onClick={() => setCurrentView('login')}
          className="flex items-center gap-1.5 text-sm text-[#5A5752] hover:text-[#242424] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar ao Login Profissional</span>
        </button>

        {/* Header */}
        <div className="space-y-3 border-b border-[#F7F6F2] pb-6">
          <OroCasaLogo variant="dark" size="md" />
          <div className="text-xs tracking-[0.25em] uppercase text-[#8C734B] font-semibold">
            Credenciamento Exclusivo
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal tracking-tight">
            Cadastro de Arquitetos & Especificadores
          </h1>
          <p className="text-sm text-[#5A5752] leading-relaxed">
            Tenha acesso aos modelos 3D (.SKP), tabela de preços de fábrica, condições comerciais para projetos e suporte direto dos nossos consultores.
          </p>
        </div>

        {submitted ? (
          <div className="text-center py-10 space-y-6">
            <div className="w-14 h-14 rounded-full bg-[#A58A60]/10 text-[#8C734B] flex items-center justify-center mx-auto">
              <Check className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <span className="text-xs uppercase tracking-wider text-[#8C734B] font-semibold">
                Protocolo: ORO-CAD-{Date.now().toString().slice(-5)}
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl text-[#242424]">Cadastro em Análise</h3>
              <p className="text-sm text-[#5A5752] max-w-md mx-auto leading-relaxed">
                Recebemos os dados do seu escritório ({company || name}). Conforme a política de exclusividade ORO CASA, novos cadastros passam por validação administrativa do registro CAU/CREA. O prazo de retorno é de até 24 horas úteis.
              </p>
            </div>

            {/* Instant Demo Unlock */}
            <div className="p-4 bg-[#F7F6F2] border border-[#D9D1C5] rounded max-w-md mx-auto space-y-3 text-left">
              <div className="flex items-center gap-1.5 text-sm text-[#242424] font-semibold">
                <Sparkles className="w-4 h-4 text-[#A58A60]" />
                <span>Atalho de Avaliação para Demonstração</span>
              </div>
              <p className="text-xs text-[#5A5752]">
                Deseja testar imediatamente as ferramentas profissionais com os dados recém-cadastrados sem aguardar a aprovação manual?
              </p>
              <button
                type="button"
                onClick={handleInstantApprovalTest}
                className="w-full py-2.5 px-3 bg-[#A58A60] hover:bg-[#8C734B] text-white rounded text-xs uppercase tracking-wider font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Aprovar Imediatamente & Entrar no Portal</span>
              </button>
            </div>

            <div className="pt-2 flex justify-center gap-3">
              <button
                onClick={() => setCurrentView('login')}
                className="px-6 py-2.5 bg-[#242424] text-white text-xs uppercase tracking-wider rounded font-medium cursor-pointer"
              >
                Voltar à Tela de Login
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 text-sm">
            {/* Section 1: Dados Pessoais e Contato */}
            <div className="space-y-4">
              <div className="text-xs uppercase tracking-wider text-[#242424] font-semibold flex items-center gap-1.5">
                <User className="w-4 h-4 text-[#A58A60]" />
                <span>1. Dados Pessoais & Contato</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Arq. Mariana Mendonça"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  />
                </div>

                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    E-mail Profissional *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="mariana@studio.arq.br"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Telefone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(11) 98765-4321"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  />
                </div>

                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Senha Desejada *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Crie uma senha"
                      className="w-full p-2.5 pr-11 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A5752] hover:text-[#242424] cursor-pointer"
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Dados do Escritório e Registro */}
            <div className="space-y-4 pt-4 border-t border-[#F7F6F2]">
              <div className="text-xs uppercase tracking-wider text-[#242424] font-semibold flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-[#A58A60]" />
                <span>2. Escritório & Registro Técnico</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Nome do Studio / Escritório *
                  </label>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Ex: Mendonça & Associados Arquitetura"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  />
                </div>

                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Registro Profissional (CAU / CREA / ABD)
                  </label>
                  <input
                    type="text"
                    value={caurcau}
                    onChange={(e) => setCaurcau(e.target.value)}
                    placeholder="Ex: CAU A123456-7"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Cidade
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="São Paulo"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  />
                </div>

                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Estado (UF)
                  </label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  >
                    <option value="SP">SP</option>
                    <option value="RJ">RJ</option>
                    <option value="MG">MG</option>
                    <option value="PR">PR</option>
                    <option value="RS">RS</option>
                    <option value="SC">SC</option>
                    <option value="DF">DF</option>
                    <option value="BA">BA</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                </div>

                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Segmento Principal
                  </label>
                  <select
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  >
                    <option value="Residencial de Alto Padrão">Residencial de Alto Padrão</option>
                    <option value="Hotelaria & Náutico">Hotelaria & Náutico</option>
                    <option value="Corporativo Boutique">Corporativo Boutique</option>
                    <option value="Mostras & Cenografia">Mostras & Cenografia</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Instagram Profissional ou Site
                </label>
                <input
                  type="text"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="@studio.arquitetura ou https://studio.arq.br"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                />
              </div>
            </div>

            {/* Section 3: Termos de Credenciamento */}
            <div className="p-4 bg-[#EFECE6]/60 rounded border border-[#D9D1C5]/50 space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#A58A60] shrink-0 mt-0.5" />
                <div className="text-xs text-[#5A5752] leading-relaxed">
                  O credenciamento na <strong>ORO CASA</strong> assegura acesso confidencial aos valores de tabela, política de Comissão de Especificação (RT 10%) e suporte da marcenaria sob medida.
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="rounded text-[#A58A60] focus:ring-[#A58A60]"
                />
                <span className="text-xs text-[#242424]">
                  Declaro que as informações são verídicas e concordo com os termos de confidencialidade comercial.
                </span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors cursor-pointer"
            >
              Enviar Solicitação de Credenciamento
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
