import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { ArrowRight, Shield, Sparkles, Loader2, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { OroCasaLogo } from '../common/OroCasaLogo.tsx';

export const LoginView: React.FC = () => {
  const { 
    switchDemoRole, 
    setCurrentView, 
    loginWithGoogle, 
    loginWithCredentials, 
    isAuthLoading, 
    showToast 
  } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const result = loginWithCredentials(email, password);
    if (!result.success && result.message) {
      setErrorMessage(result.message);
    }
  };

  const handleGoogleClick = async () => {
    setErrorMessage(null);
    await loginWithGoogle();
  };

  return (
    <div className="py-16 lg:py-24 bg-[#F7F6F2] min-h-[90vh] flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-white p-8 lg:p-10 rounded border border-[#D9D1C5]/70 shadow-xs space-y-7">
        
        {/* Back Link */}
        <button
          onClick={() => setCurrentView('home')}
          className="flex items-center gap-1.5 text-xs text-[#77746F] hover:text-[#242424] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Voltar à Página Inicial</span>
        </button>

        {/* Title & Brand Intro */}
        <div className="text-center space-y-2">
          <div className="flex justify-center pb-1">
            <OroCasaLogo variant="dark" size="lg" />
          </div>
          <div className="text-[10px] tracking-[0.3em] uppercase text-[#A58A60] font-semibold">
            Portal Profissional
          </div>
          <h1 className="font-serif text-3xl text-[#242424] font-normal tracking-tight">
            Acesso Profissional
          </h1>
          <p className="text-xs text-[#77746F] font-light leading-relaxed">
            Ambiente exclusivo para arquitetos, designers de interiores e consultores autorizados.
          </p>
        </div>

        {/* Real Google Sign-In Button */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={isAuthLoading}
            className="w-full py-3 px-4 bg-white hover:bg-[#F7F6F2] text-[#242424] border border-[#D9D1C5] hover:border-[#A58A60] rounded text-xs font-medium transition-colors flex items-center justify-center gap-3 cursor-pointer shadow-xs disabled:opacity-50"
          >
            {isAuthLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#A58A60]" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>Entrar com Conta Google</span>
          </button>

          <div className="flex items-center gap-3 py-1">
            <div className="flex-1 h-px bg-[#D9D1C5]/50" />
            <span className="text-[10px] uppercase tracking-wider text-[#77746F]">ou credenciais</span>
            <div className="flex-1 h-px bg-[#D9D1C5]/50" />
          </div>
        </div>

        {/* Regular Login Form */}
        <form onSubmit={handleManualLogin} className="space-y-4 text-xs">
          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-[11px] rounded">
              {errorMessage}
            </div>
          )}

          <div>
            <label className="block uppercase text-[#77746F] text-[10px] tracking-wider mb-1 font-medium">
              E-mail Profissional
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="camila@drummondarq.com.br"
              className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60] transition-colors"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block uppercase text-[#77746F] text-[10px] tracking-wider font-medium">
                Senha
              </label>
              <button
                type="button"
                onClick={() => showToast('Para demonstração, qualquer senha é aceita nos e-mails cadastrados.')}
                className="text-[10px] text-[#A58A60] hover:underline"
              >
                Esqueceu a senha?
              </button>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-[#242424] focus:outline-none focus:border-[#A58A60] transition-colors"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors cursor-pointer"
          >
            Acessar Área Restrita
          </button>
        </form>

        {/* Demo Fast Logins banner (1 Click Personas) */}
        <div className="bg-[#F7F6F2] p-4 rounded border border-[#D9D1C5]/60 space-y-3">
          <div className="flex items-center gap-1.5 text-xs text-[#242424] font-medium">
            <Sparkles className="w-3.5 h-3.5 text-[#A58A60]" />
            <span>Acessos Rápidos de Demonstração</span>
          </div>
          <p className="text-[11px] text-[#77746F] font-light">
            Alterne com 1 clique para avaliar os diferentes perfis do sistema:
          </p>
          <div className="grid grid-cols-1 gap-2 pt-1">
            <button
              type="button"
              onClick={() => switchDemoRole('architect')}
              className="w-full py-2 px-3 bg-white hover:bg-[#A58A60] hover:text-white border border-[#D9D1C5] rounded text-left text-xs text-[#242424] transition-colors flex items-center justify-between cursor-pointer"
            >
              <div>
                <strong className="block font-medium">Camila Drummond</strong>
                <span className="text-[10px] opacity-75">Arquiteta Especificadora (CAU Ativo · 3D & Orçamentos)</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => switchDemoRole('sales')}
              className="w-full py-2 px-3 bg-white hover:bg-[#A58A60] hover:text-white border border-[#D9D1C5] rounded text-left text-xs text-[#242424] transition-colors flex items-center justify-between cursor-pointer"
            >
              <div>
                <strong className="block font-medium">Lucas Santoro</strong>
                <span className="text-[10px] opacity-75">Consultor Comercial (Metas & Propostas Flagship)</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => switchDemoRole('admin')}
              className="w-full py-2 px-3 bg-[#242424] hover:bg-[#A58A60] text-white rounded text-left text-xs transition-colors flex items-center justify-between cursor-pointer"
            >
              <div>
                <strong className="block font-medium">Henrique Valente</strong>
                <span className="text-[10px] text-[#D9D1C5]">Administrador Geral da Plataforma</span>
              </div>
              <Shield className="w-3.5 h-3.5 text-[#A58A60]" />
            </button>
          </div>
        </div>

        {/* Register Architect Link */}
        <div className="pt-2 text-center space-y-2 border-t border-[#F7F6F2]">
          <p className="text-xs text-[#77746F]">Ainda não possui credencial profissional?</p>
          <button
            type="button"
            onClick={() => setCurrentView('register-architect')}
            className="text-xs text-[#A58A60] hover:underline uppercase tracking-wider font-semibold cursor-pointer"
          >
            Solicitar Credenciamento de Arquiteto
          </button>
        </div>
      </div>
    </div>
  );
};
