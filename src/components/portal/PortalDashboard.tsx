import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { 
  FolderKanban, 
  FileText, 
  Bookmark, 
  Scale, 
  ArrowRight, 
  Plus, 
  Download, 
  Box, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  Building2,
  Phone,
  Mail,
  User,
  ShieldCheck,
  TrendingUp,
  DollarSign,
  Users,
  Calendar,
  Sparkles,
  ExternalLink,
  Edit3,
  X,
  CreditCard,
  MapPin
} from 'lucide-react';
import { formatBRL } from '../../utils/calculations.ts';

export const PortalDashboard: React.FC = () => {
  const { 
    currentUser, 
    setCurrentView, 
    projects, 
    quotes, 
    favorites, 
    products, 
    navigateToProduct, 
    navigateToProject, 
    navigateToQuote,
    updateCurrentUser,
    showToast 
  } = useApp();

  const isSalesPerson = currentUser?.role === 'sales';
  const isAdmin = currentUser?.role === 'admin';

  // Modal de edição cadastral
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState(currentUser?.name || '');
  const [profilePhone, setProfilePhone] = useState(currentUser?.phone || '');
  const [profileCompany, setProfileCompany] = useState(currentUser?.company || '');
  const [profileCau, setProfileCau] = useState(currentUser?.caurcau || '');
  const [profileCity, setProfileCity] = useState(currentUser?.city || 'São Paulo');
  const [profileState, setProfileState] = useState(currentUser?.state || 'SP');
  const [profileRtBank, setProfileRtBank] = useState(currentUser?.rtBankDetails || 'Chave PIX: contato@studio.arq.br');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUser({
      name: profileName,
      phone: profilePhone,
      company: profileCompany,
      caurcau: profileCau,
      city: profileCity,
      state: profileState,
      rtBankDetails: profileRtBank,
    });
    setIsEditProfileOpen(false);
  };

  const userProjects = projects;
  const userQuotes = quotes;
  const favoriteProducts = products.filter((p) => favorites.includes(p.id));

  // Cálculos dinâmicos
  const totalRooms = userProjects.reduce((acc, p) => acc + p.rooms.length, 0);
  const totalFurnitureSpecified = userProjects.reduce(
    (acc, p) => acc + p.rooms.reduce((rAcc, r) => rAcc + r.items.length, 0),
    0
  );

  const totalQuotesVolume = userQuotes.reduce((acc, q) => acc + q.grandTotal, 0);
  const approvedQuotesVolume = userQuotes
    .filter((q) => q.status === 'approved')
    .reduce((acc, q) => acc + q.grandTotal, 0);
  
  // Reserva Técnica (RT) estimada de 10%
  const estimatedRT = approvedQuotesVolume * 0.10;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="text-[10px] uppercase tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded font-medium flex items-center gap-1">
            <CheckCircle className="w-3 h-3" /> Aprovado
          </span>
        );
      case 'sent':
        return (
          <span className="text-[10px] uppercase tracking-wider text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded font-medium flex items-center gap-1">
            <Clock className="w-3 h-3" /> Enviado
          </span>
        );
      case 'negotiation':
        return (
          <span className="text-[10px] uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded font-medium flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> Em Negociação
          </span>
        );
      default:
        return (
          <span className="text-[10px] uppercase tracking-wider text-stone-700 bg-stone-100 border border-stone-200 px-2.5 py-0.5 rounded font-medium">
            Em Elaboração
          </span>
        );
    }
  };

  return (
    <div className="py-10 lg:py-14 bg-[#F7F6F2] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-10">
        
        {/* Welcome Top Banner */}
        <div className="bg-white p-8 rounded border border-[#D9D1C5]/70 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] tracking-[0.25em] uppercase text-[#A58A60] font-semibold">
                {isSalesPerson ? 'Portal Comercial ORO CASA' : 'Ambiente do Arquiteto & Especificador'}
              </span>
              <span className="text-[#D9D1C5]">·</span>
              <span className="text-[10px] uppercase tracking-wider text-[#77746F] bg-[#F7F6F2] px-2 py-0.5 rounded border border-[#D9D1C5]/50 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-[#A58A60]" />
                {isSalesPerson ? 'Consultor Showroom Cuiabá' : currentUser?.caurcau || 'CAU Credenciado'}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl text-[#242424] font-normal tracking-tight">
              Olá, {currentUser?.name || 'Profissional'}
            </h1>

            <p className="text-xs text-[#77746F] font-light max-w-2xl leading-relaxed">
              {currentUser?.company ? `${currentUser.company} · ` : ''}
              {isSalesPerson 
                ? 'Acompanhe a carteira de arquitetos parceiros, gerencie propostas comerciais e agende atendimentos no Showroom ORO casa em Cuiabá.'
                : 'Acesso liberado com valores de tabela de fábrica, arquivos SketchUp (.SKP), comissionamento de especificação e suporte técnico.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setCurrentView('portal-catalog')}
              className="px-4 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <span>Abrir Catálogo com Preços</span>
              <ArrowRight className="w-3 h-3" />
            </button>

            {!isSalesPerson ? (
              <button
                onClick={() => setCurrentView('portal-projects')}
                className="px-4 py-2.5 border border-[#D9D1C5] hover:border-[#242424] bg-white text-[#242424] text-xs uppercase tracking-wider font-medium rounded transition-colors cursor-pointer"
              >
                Novo Projeto
              </button>
            ) : (
              <button
                onClick={() => setCurrentView('portal-quotes')}
                className="px-4 py-2.5 border border-[#D9D1C5] hover:border-[#242424] bg-white text-[#242424] text-xs uppercase tracking-wider font-medium rounded transition-colors cursor-pointer"
              >
                Emitir Proposta
              </button>
            )}

            <button
              onClick={() => setIsEditProfileOpen(true)}
              className="p-2.5 border border-[#D9D1C5] hover:border-[#A58A60] bg-white text-[#77746F] hover:text-[#242424] rounded transition-colors cursor-pointer"
              title="Editar dados cadastrais e conta de RT"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Summary Cards (Discrete and tailored to Persona) */}
        {!isSalesPerson ? (
          // Visão Arquiteto
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div 
              onClick={() => setCurrentView('portal-projects')}
              className="bg-white p-6 rounded border border-[#D9D1C5]/60 hover:border-[#A58A60] transition-colors cursor-pointer shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F] font-medium">Projetos Ativos</span>
                <FolderKanban className="w-4 h-4 text-[#A58A60]" />
              </div>
              <div className="text-3xl font-serif text-[#242424] font-normal tabular-nums">
                {userProjects.length}
              </div>
              <div className="text-[11px] text-[#77746F] flex items-center justify-between pt-1 border-t border-[#F7F6F2]">
                <span>{totalRooms} ambientes cadastrados</span>
                <ArrowRight className="w-3 h-3 text-[#A58A60]" />
              </div>
            </div>

            <div 
              onClick={() => setCurrentView('portal-quotes')}
              className="bg-white p-6 rounded border border-[#D9D1C5]/60 hover:border-[#A58A60] transition-colors cursor-pointer shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F] font-medium">Orçamentos Emitidos</span>
                <FileText className="w-4 h-4 text-[#A58A60]" />
              </div>
              <div className="text-3xl font-serif text-[#242424] font-normal tabular-nums">
                {userQuotes.length}
              </div>
              <div className="text-[11px] text-[#77746F] flex items-center justify-between pt-1 border-t border-[#F7F6F2]">
                <span>Volume: <strong className="text-[#242424]">{formatBRL(totalQuotesVolume)}</strong></span>
                <ArrowRight className="w-3 h-3 text-[#A58A60]" />
              </div>
            </div>

            <div 
              onClick={() => showToast('A Reserva Técnica (RT) de 10% é repassada aos arquitetos credenciados após faturamento do pedido.')}
              className="bg-white p-6 rounded border border-[#D9D1C5]/60 hover:border-[#A58A60] transition-colors cursor-pointer shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F] font-medium">Reserva Técnica (RT)</span>
                <DollarSign className="w-4 h-4 text-[#A58A60]" />
              </div>
              <div className="text-3xl font-serif text-[#242424] font-normal tabular-nums">
                {formatBRL(estimatedRT)}
              </div>
              <div className="text-[11px] text-[#77746F] flex items-center justify-between pt-1 border-t border-[#F7F6F2]">
                <span>10% s/ propostas aprovadas</span>
                <span className="text-[#A58A60] font-medium">Ver Política</span>
              </div>
            </div>

            <div 
              onClick={() => setCurrentView('portal-favorites')}
              className="bg-white p-6 rounded border border-[#D9D1C5]/60 hover:border-[#A58A60] transition-colors cursor-pointer shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F] font-medium">Peças Salvas</span>
                <Bookmark className="w-4 h-4 text-[#A58A60]" />
              </div>
              <div className="text-3xl font-serif text-[#242424] font-normal tabular-nums">
                {favorites.length}
              </div>
              <div className="text-[11px] text-[#77746F] flex items-center justify-between pt-1 border-t border-[#F7F6F2]">
                <span>Favoritos para projetos</span>
                <ArrowRight className="w-3 h-3 text-[#A58A60]" />
              </div>
            </div>
          </div>
        ) : (
          // Visão Vendedor ORO CASA
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded border border-[#D9D1C5]/60 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F] font-medium">Volume em Negociação</span>
                <TrendingUp className="w-4 h-4 text-[#A58A60]" />
              </div>
              <div className="text-2xl sm:text-3xl font-serif text-[#242424] font-normal tabular-nums">
                {formatBRL(totalQuotesVolume - approvedQuotesVolume)}
              </div>
              <div className="text-[11px] text-[#77746F] pt-1 border-t border-[#F7F6F2]">
                Propostas em fase de fechamento
              </div>
            </div>

            <div className="bg-white p-6 rounded border border-[#D9D1C5]/60 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F] font-medium">Vendas Aprovadas (Mês)</span>
                <CheckCircle className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl sm:text-3xl font-serif text-[#242424] font-normal tabular-nums">
                {formatBRL(approvedQuotesVolume)}
              </div>
              <div className="text-[11px] text-[#77746F] pt-1 border-t border-[#F7F6F2]">
                Meta mensal atingida em 82%
              </div>
            </div>

            <div className="bg-white p-6 rounded border border-[#D9D1C5]/60 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F] font-medium">Arquitetos na Carteira</span>
                <Users className="w-4 h-4 text-[#A58A60]" />
              </div>
              <div className="text-3xl font-serif text-[#242424] font-normal tabular-nums">
                14
              </div>
              <div className="text-[11px] text-[#77746F] pt-1 border-t border-[#F7F6F2]">
                Escritórios ativos sob sua gestão
              </div>
            </div>

            <div className="bg-white p-6 rounded border border-[#D9D1C5]/60 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-[#77746F] font-medium">Ticket Médio</span>
                <DollarSign className="w-4 h-4 text-[#A58A60]" />
              </div>
              <div className="text-2xl sm:text-3xl font-serif text-[#242424] font-normal tabular-nums">
                {formatBRL(totalQuotesVolume / (userQuotes.length || 1))}
              </div>
              <div className="text-[11px] text-[#77746F] pt-1 border-t border-[#F7F6F2]">
                Por proposta gerada
              </div>
            </div>
          </div>
        )}

        {/* 2-Column Section: Projects & Quotes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Projects Column */}
          <div className="bg-white p-6 rounded border border-[#D9D1C5]/60 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <div className="space-y-0.5">
                <h3 className="font-serif text-xl text-[#242424]">Projetos Arquitetônicos Ativos</h3>
                <p className="text-[11px] text-[#77746F]">Ambientes especificados e peças selecionadas</p>
              </div>
              <button
                onClick={() => setCurrentView('portal-projects')}
                className="text-xs text-[#A58A60] hover:underline font-medium cursor-pointer"
              >
                Ver Todos ({userProjects.length})
              </button>
            </div>

            <div className="space-y-3">
              {userProjects.slice(0, 3).map((proj) => {
                const totalPieces = proj.rooms.reduce((acc, r) => acc + r.items.length, 0);
                return (
                  <div
                    key={proj.id}
                    onClick={() => navigateToProject(proj.id)}
                    className="p-4 rounded border border-[#D9D1C5]/50 hover:border-[#A58A60] hover:bg-[#F7F6F2]/40 transition-colors cursor-pointer space-y-2 group"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold text-[#242424] group-hover:text-[#A58A60] transition-colors">
                        {proj.name}
                      </h4>
                      <span className="text-[10px] text-[#77746F] uppercase tracking-wider font-mono">
                        {proj.rooms.length} Ambientes
                      </span>
                    </div>

                    <p className="text-[11px] text-[#77746F] line-clamp-1">{proj.description}</p>

                    <div className="flex items-center justify-between text-[11px] pt-1 text-[#77746F]">
                      <span>Cliente: <strong className="text-[#242424] font-medium">{proj.clientName}</strong></span>
                      <span className="text-[#A58A60] font-medium">{totalPieces} peças incluídas</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              <button
                onClick={() => setCurrentView('portal-projects')}
                className="w-full py-2.5 px-3 border border-dashed border-[#D9D1C5] hover:border-[#242424] text-[#77746F] hover:text-[#242424] rounded text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar Novo Projeto ou Cliente</span>
              </button>
            </div>
          </div>

          {/* Quotes Column */}
          <div className="bg-white p-6 rounded border border-[#D9D1C5]/60 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <div className="space-y-0.5">
                <h3 className="font-serif text-xl text-[#242424]">Propostas Comerciais Recentes</h3>
                <p className="text-[11px] text-[#77746F]">Condições de fábrica e prazos de produção</p>
              </div>
              <button
                onClick={() => setCurrentView('portal-quotes')}
                className="text-xs text-[#A58A60] hover:underline font-medium cursor-pointer"
              >
                Ver Todas ({userQuotes.length})
              </button>
            </div>

            <div className="space-y-3">
              {userQuotes.slice(0, 3).map((q) => (
                <div
                  key={q.id}
                  onClick={() => navigateToQuote(q.id)}
                  className="p-4 rounded border border-[#D9D1C5]/50 hover:border-[#A58A60] hover:bg-[#F7F6F2]/40 transition-colors cursor-pointer space-y-2 group"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#242424] group-hover:text-[#A58A60] transition-colors">
                        {q.code}
                      </span>
                      <span className="text-[11px] text-[#77746F]">· {q.clientName}</span>
                    </div>
                    {getStatusBadge(q.status)}
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-[#77746F] text-[11px]">
                      {q.items.length} itens · Válido até {q.validUntil}
                    </span>
                    <span className="font-mono font-semibold text-[#242424] tabular-nums">
                      {formatBRL(q.grandTotal)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <button
                onClick={() => setCurrentView('portal-quotes')}
                className="w-full py-2.5 px-3 border border-dashed border-[#D9D1C5] hover:border-[#242424] text-[#77746F] hover:text-[#242424] rounded text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Gerar Nova Proposta Direta</span>
              </button>
            </div>
          </div>
        </div>

        {/* Technical Downloads & Resources Bar (Crucial for Architects) */}
        <div className="bg-white p-6 sm:p-8 rounded border border-[#D9D1C5]/60 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F7F6F2] pb-4">
            <div>
              <div className="text-[10px] tracking-[0.25em] uppercase text-[#A58A60] font-semibold">
                Central de Downloads Técnicos
              </div>
              <h3 className="font-serif text-2xl text-[#242424]">Biblioteca 3D & Materiais Técnicos</h3>
            </div>
            <p className="text-xs text-[#77746F]">Arquivos otimizados para SketchUp, V-Ray, Corona e Revit.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-4 rounded border border-[#D9D1C5]/50 bg-[#F7F6F2]/50 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-[#A58A60]/10 text-[#A58A60] flex items-center justify-center shrink-0">
                  <Box className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-[#242424]">Pacote SketchUp 2026</h4>
                  <span className="text-[10px] text-[#77746F]">Todos os 12 modelos .SKP (.ZIP · 142 MB)</span>
                </div>
              </div>
              <p className="text-[11px] text-[#77746F] leading-relaxed">
                Geometrias limpas em escala real com texturas mapeadas e pontos de inserção precisos.
              </p>
              <button
                onClick={() => showToast('Iniciando download do pacote ORO_CASA_SKP_2026.zip...')}
                className="w-full py-2 px-3 bg-white hover:bg-[#242424] hover:text-white border border-[#D9D1C5] rounded text-xs font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar Todos os Blocos (.SKP)</span>
              </button>
            </div>

            <div className="p-4 rounded border border-[#D9D1C5]/50 bg-[#F7F6F2]/50 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-[#A58A60]/10 text-[#A58A60] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-[#242424]">Catálogo Geral Editorial</h4>
                  <span className="text-[10px] text-[#77746F]">PDF Alta Resolução (300 DPI · 68 MB)</span>
                </div>
              </div>
              <p className="text-[11px] text-[#77746F] leading-relaxed">
                Apresentação visual para demonstrar aos clientes, incluindo acabamentos e fichas técnicas.
              </p>
              <button
                onClick={() => showToast('Abrindo catálogo editorial para visualização e download...')}
                className="w-full py-2 px-3 bg-white hover:bg-[#242424] hover:text-white border border-[#D9D1C5] rounded text-xs font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar Catálogo (PDF)</span>
              </button>
            </div>

            <div className="p-4 rounded border border-[#D9D1C5]/50 bg-[#F7F6F2]/50 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-[#A58A60]/10 text-[#A58A60] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-[#242424]">Guia de Acabamentos</h4>
                  <span className="text-[10px] text-[#77746F]">Texturas PBR & Amostras Físicas</span>
                </div>
              </div>
              <p className="text-[11px] text-[#77746F] leading-relaxed">
                Solicite uma maleta de amostras físicas de mármores, madeiras e couros para o seu escritório.
              </p>
              <button
                onClick={() => showToast('Solicitação de maleta de amostras enviada ao seu consultor comercial.')}
                className="w-full py-2 px-3 bg-white hover:bg-[#A58A60] hover:text-white border border-[#D9D1C5] rounded text-xs font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Solicitar Caixa de Amostras</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dedicated Commercial Consultant Card */}
        <div className="bg-[#EFECE6]/70 p-6 sm:p-8 rounded border border-[#D9D1C5]/60 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-[#242424] text-white flex items-center justify-center text-lg font-serif shrink-0">
              LS
            </div>
            <div className="space-y-1">
              <div className="text-[10px] tracking-wider uppercase text-[#A58A60] font-semibold">
                Seu Consultor Comercial Dedicado
              </div>
              <h4 className="font-serif text-xl text-[#242424]">Lucas Santoro</h4>
              <p className="text-xs text-[#77746F]">
                Showroom Av. São Sebastião, 2271 — Popular, Cuiabá - MT · Tel: (65) 99911-6685
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://wa.me/5565999116685?text=Olá%20Lucas,%20gostaria%20de%20um%20suporte%20técnico%20para%20especificação%20de%20mobiliário%20ORO%20casa."
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Falar via WhatsApp</span>
            </a>

            <button
              onClick={() => showToast('Mesa reservada para reunião técnica com Lucas Santoro no Showroom Cuiabá.')}
              className="px-4 py-2.5 bg-white hover:border-[#242424] border border-[#D9D1C5] text-[#242424] text-xs uppercase tracking-wider font-medium rounded transition-colors cursor-pointer"
            >
              Agendar Visita ao Showroom
            </button>
          </div>
        </div>

        {/* Quick Favorites Gallery */}
        <div className="bg-white p-6 rounded border border-[#D9D1C5]/60 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
            <div className="space-y-0.5">
              <h3 className="font-serif text-xl text-[#242424]">Favoritos Salvos para Especificação</h3>
              <p className="text-[11px] text-[#77746F]">Peças marcadas para inserção rápida em novos projetos</p>
            </div>
            <button
              onClick={() => setCurrentView('portal-favorites')}
              className="text-xs text-[#A58A60] hover:underline font-medium cursor-pointer"
            >
              Gerenciar Favoritos ({favorites.length})
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {favoriteProducts.slice(0, 6).map((product) => (
              <div
                key={product.id}
                onClick={() => navigateToProduct(product.id)}
                className="group cursor-pointer space-y-2"
              >
                <div className="aspect-[4/3] rounded bg-[#EFECE6] overflow-hidden border border-[#D9D1C5]/40 relative">
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded font-mono">
                    .SKP
                  </span>
                </div>
                <div>
                  <h4 className="text-xs font-medium text-[#242424] group-hover:text-[#A58A60] truncate">
                    {product.name}
                  </h4>
                  <div className="font-mono text-[11px] text-[#77746F] tabular-nums">
                    {formatBRL(product.price)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal: Editar Dados Cadastrais & Conta RT */}
      {isEditProfileOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded p-6 sm:p-8 space-y-6 border border-[#D9D1C5] shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-[#F7F6F2] pb-3">
              <div className="space-y-0.5">
                <span className="text-[10px] tracking-wider uppercase text-[#A58A60] font-semibold">
                  Minha Conta Profissional
                </span>
                <h3 className="font-serif text-2xl text-[#242424]">Editar Dados Cadastrais</h3>
              </div>
              <button
                onClick={() => setIsEditProfileOpen(false)}
                className="p-1 hover:bg-[#F7F6F2] text-[#77746F] hover:text-[#242424] rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label className="block uppercase text-[#77746F] text-[10px] tracking-wider mb-1 font-medium">
                  Nome do Arquiteto / Responsável
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-[#77746F] text-[10px] tracking-wider mb-1 font-medium">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                  />
                </div>

                <div>
                  <label className="block uppercase text-[#77746F] text-[10px] tracking-wider mb-1 font-medium">
                    Registro CAU / CREA
                  </label>
                  <input
                    type="text"
                    value={profileCau}
                    onChange={(e) => setProfileCau(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                  />
                </div>
              </div>

              <div>
                <label className="block uppercase text-[#77746F] text-[10px] tracking-wider mb-1 font-medium">
                  Nome do Escritório / Empresa
                </label>
                <input
                  type="text"
                  value={profileCompany}
                  onChange={(e) => setProfileCompany(e.target.value)}
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase text-[#77746F] text-[10px] tracking-wider mb-1 font-medium">
                    Cidade
                  </label>
                  <input
                    type="text"
                    value={profileCity}
                    onChange={(e) => setProfileCity(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                  />
                </div>
                <div>
                  <label className="block uppercase text-[#77746F] text-[10px] tracking-wider mb-1 font-medium">
                    Estado (UF)
                  </label>
                  <input
                    type="text"
                    value={profileState}
                    onChange={(e) => setProfileState(e.target.value)}
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424]"
                  />
                </div>
              </div>

              <div className="p-3 bg-[#EFECE6]/60 rounded border border-[#D9D1C5]/50 space-y-1.5">
                <label className="block uppercase text-[#242424] text-[10px] tracking-wider font-semibold flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#A58A60]" />
                  <span>Dados para Repasse de Reserva Técnica (RT)</span>
                </label>
                <input
                  type="text"
                  value={profileRtBank}
                  onChange={(e) => setProfileRtBank(e.target.value)}
                  placeholder="Chave PIX ou Banco / Agência / Conta"
                  className="w-full p-2 bg-white border border-[#D9D1C5] rounded text-[#242424]"
                />
                <p className="text-[10px] text-[#77746F]">
                  Os repasses são efetuados mensalmente conforme liquidação financeira dos pedidos.
                </p>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditProfileOpen(false)}
                  className="px-4 py-2 border border-[#D9D1C5] rounded text-xs text-[#77746F] hover:text-[#242424]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#242424] hover:bg-[#A58A60] text-white rounded text-xs uppercase tracking-wider font-medium transition-colors"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
