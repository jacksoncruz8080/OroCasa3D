import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import {
  ArrowRight,
  Shield,
  Sparkles,
  Loader2,
  ArrowLeft,
  Compass,
  Briefcase,
  Eye,
  EyeOff,
  ChevronDown,
  Mail,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';
import { OroCasaLogo } from '../common/OroCasaLogo.tsx';
import { ProfessionalType } from '../../types/index.ts';

type AuthScreenMode = 'main' | 'forgot' | 'reset';

export const LoginView: React.FC = () => {
  const {
    switchDemoRole,
    setCurrentView,
    loginWithGoogle,
    completeGoogleOnboarding,
    pendingGoogleOnboarding,
    setPendingGoogleOnboarding,
    pendingResetToken,
    clearPendingResetToken,
    registerWithCredentials,
    loginWithCredentials,
    requestPasswordReset,
    resetPassword,
    isAuthLoading,
  } = useApp();

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [screenMode, setScreenMode] = useState<AuthScreenMode>(() =>
    pendingResetToken ? 'reset' : 'main'
  );

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showDemoAccess, setShowDemoAccess] = useState(false);

  // Email + Password Registration state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regProfType, setRegProfType] = useState<ProfessionalType | ''>('');
  const [regPhone, setRegPhone] = useState('');
  const [regCompany, setRegCompany] = useState('');
  const [regError, setRegError] = useState<string | null>(null);

  // Forgot / Reset Password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [recoverySuccess, setRecoverySuccess] = useState<string | null>(null);

  // Google Onboarding state
  const [onbName, setOnbName] = useState('');
  const [onbEmail, setOnbEmail] = useState('');
  const [onbPhotoUrl, setOnbPhotoUrl] = useState('');
  const [onbPhone, setOnbPhone] = useState('');
  const [onbCompany, setOnbCompany] = useState('');
  const [onbProfType, setOnbProfType] = useState<ProfessionalType | ''>('');
  const [onbError, setOnbError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    if (pendingResetToken) {
      setScreenMode('reset');
      setRecoveryError(null);
      setRecoverySuccess('Link validado. Escolha sua nova senha abaixo.');
    }
  }, [pendingResetToken]);

  useEffect(() => {
    if (pendingGoogleOnboarding) {
      setOnbName(pendingGoogleOnboarding.name || '');
      setOnbEmail(pendingGoogleOnboarding.email || '');
      setOnbPhotoUrl(pendingGoogleOnboarding.photoUrl || '');
      setOnbPhone('');
      setOnbCompany('');
      setOnbProfType('');
      setOnbError(null);
    }
  }, [pendingGoogleOnboarding]);

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const result = await loginWithCredentials(email, password);
    if (!result.success && result.message) {
      setErrorMessage(result.message);
    }
  };

  const handleManualRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (!regName.trim()) {
      setRegError('Informe seu nome completo.');
      return;
    }
    if (!regEmail.trim() || !regEmail.includes('@')) {
      setRegError('Informe um e-mail válido.');
      return;
    }
    if (regPassword.length < 6) {
      setRegError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError('As duas senhas não coincidem. Confira e tente novamente.');
      return;
    }
    if (!regProfType) {
      setRegError('Escolha uma das opções: Arquiteto ou Vendedor.');
      return;
    }

    const res = await registerWithCredentials({
      name: regName.trim(),
      email: regEmail.trim(),
      password: regPassword,
      professionalType: regProfType,
      phone: regPhone.trim() || undefined,
      company: regCompany.trim() || undefined,
    });

    if (!res.success && res.error) {
      setRegError(res.error);
    }
  };

  const handleGoogleClick = async () => {
    setErrorMessage(null);
    setRegError(null);
    await loginWithGoogle();
  };

  const handleOpenForgotPassword = () => {
    setForgotEmail(email.trim());
    setRecoveryError(null);
    setRecoverySuccess(null);
    setScreenMode('forgot');
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);
    setRecoverySuccess(null);

    if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
      setRecoveryError('Digite um e-mail válido.');
      return;
    }

    const res = await requestPasswordReset(forgotEmail.trim());
    if (!res.success) {
      setRecoveryError(res.error || 'Não foi possível enviar o e-mail de recuperação.');
      return;
    }

    setRecoverySuccess(
      res.message ||
        'Enviamos um código de 6 dígitos e um link para o seu e-mail. Verifique também a caixa de Spam.'
    );
    setResetCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    setScreenMode('reset');
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);

    if (!pendingResetToken) {
      if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
        setRecoveryError('Informe o e-mail da sua conta.');
        return;
      }
      if (!resetCode.trim() || resetCode.trim().length < 6) {
        setRecoveryError('Digite o código de 6 dígitos enviado para o seu e-mail.');
        return;
      }
    }

    if (newPassword.length < 6) {
      setRecoveryError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setRecoveryError('As duas senhas não coincidem. Digite a mesma senha nos dois campos.');
      return;
    }

    const res = await resetPassword({
      token: pendingResetToken || undefined,
      email: pendingResetToken ? undefined : forgotEmail.trim(),
      code: pendingResetToken ? undefined : resetCode.trim(),
      newPassword,
    });

    if (!res.success) {
      setRecoveryError(res.error || 'Não foi possível redefinir a senha.');
      return;
    }

    setScreenMode('main');
    setAuthTab('login');
  };

  const handleBackToLogin = () => {
    clearPendingResetToken();
    setRecoveryError(null);
    setRecoverySuccess(null);
    setScreenMode('main');
    setAuthTab('login');
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setOnbError(null);
    if (!onbProfType) {
      setOnbError('Escolha uma das opções abaixo: Arquiteto ou Vendedor.');
      return;
    }

    const res = await completeGoogleOnboarding({
      onboardingToken: pendingGoogleOnboarding?.onboardingToken,
      name: onbName.trim(),
      email: onbEmail.trim(),
      photoUrl: onbPhotoUrl.trim() || undefined,
      professionalType: onbProfType,
      phone: onbPhone.trim() || undefined,
      company: onbCompany.trim() || undefined,
    });
    if (!res.success && res.error) {
      setOnbError(res.error);
    }
  };

  // First-access / Google OAuth onboarding view
  if (pendingGoogleOnboarding) {
    const isGoogleVerified = Boolean(pendingGoogleOnboarding.onboardingToken);

    return (
      <div className="py-12 lg:py-20 bg-[#F7F6F2] min-h-[90vh] flex items-center justify-center px-6">
        <div className="max-w-lg w-full bg-white p-8 lg:p-10 rounded border border-[#D9D1C5]/70 shadow-xs space-y-6">
          <button
            type="button"
            onClick={() => setPendingGoogleOnboarding(null)}
            className="flex items-center gap-1.5 text-sm text-[#5A5752] hover:text-[#242424] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para Entrar</span>
          </button>

          <div className="space-y-2 border-b border-[#F7F6F2] pb-5">
            <div className="text-xs tracking-[0.2em] uppercase text-[#8C734B] font-semibold">
              {isGoogleVerified ? 'Conta Google Verificada' : 'Novo Cadastro'}
            </div>
            <h1 className="font-serif text-3xl text-[#242424] font-normal tracking-tight">
              Concluir Cadastro ORO CASA
            </h1>
            <p className="text-sm text-[#5A5752] leading-relaxed">
              Preencha seus dados e escolha se você é arquiteto ou vendedor para liberar sua conta.
            </p>
          </div>

          {onbPhotoUrl && (
            <div className="flex items-center gap-3 p-3 bg-[#F7F6F2] rounded border border-[#D9D1C5]/60">
              <img
                src={onbPhotoUrl}
                alt={onbName || 'Foto Google'}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover border border-[#D9D1C5]"
              />
              <div className="text-sm">
                <div className="font-medium text-[#242424]">Foto obtida da conta Google</div>
                <div className="text-xs text-[#5A5752]">Será exibida nas suas bibliotecas públicas</div>
              </div>
            </div>
          )}

          <form onSubmit={handleCompleteOnboarding} className="space-y-4 text-sm">
            {onbError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded">
                {onbError}
              </div>
            )}

            <div>
              <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                Nome Completo *
              </label>
              <input
                type="text"
                required
                value={onbName}
                onChange={(e) => setOnbName(e.target.value)}
                placeholder="Ex: Mariana Vasconcelos"
                className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
              />
            </div>

            <div>
              <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                E-mail *
              </label>
              <input
                type="email"
                required
                readOnly={isGoogleVerified}
                value={onbEmail}
                onChange={(e) => setOnbEmail(e.target.value)}
                placeholder="nome@gmail.com"
                className={`w-full p-2.5 border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60] ${
                  isGoogleVerified ? 'bg-[#EFECE6] text-[#5A5752]' : 'bg-[#F7F6F2]'
                }`}
              />
            </div>

            <div className="space-y-2 pt-1">
              <label className="block uppercase text-[#5A5752] text-xs tracking-wider font-medium">
                Qual é a sua área de atuação? *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOnbProfType('architect')}
                  className={`p-3.5 rounded border text-left transition-colors cursor-pointer ${
                    onbProfType === 'architect'
                      ? 'border-[#A58A60] bg-[#F7F6F2] ring-1 ring-[#A58A60]'
                      : 'border-[#D9D1C5] bg-white hover:border-[#242424]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium text-[#242424]">
                    <Compass className="w-4 h-4 text-[#A58A60]" />
                    <span>Arquiteto</span>
                  </div>
                  <p className="text-xs text-[#5A5752] mt-1">
                    Projetos, listas de móveis e arquivos 3D.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setOnbProfType('seller')}
                  className={`p-3.5 rounded border text-left transition-colors cursor-pointer ${
                    onbProfType === 'seller'
                      ? 'border-[#A58A60] bg-[#F7F6F2] ring-1 ring-[#A58A60]'
                      : 'border-[#D9D1C5] bg-white hover:border-[#242424]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium text-[#242424]">
                    <Briefcase className="w-4 h-4 text-[#A58A60]" />
                    <span>Vendedor</span>
                  </div>
                  <p className="text-xs text-[#5A5752] mt-1">
                    Atendimento comercial, listas e orçamentos.
                  </p>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Telefone / WhatsApp (opcional)
                </label>
                <input
                  type="tel"
                  value={onbPhone}
                  onChange={(e) => setOnbPhone(e.target.value)}
                  placeholder="(65) 99999-9999"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                />
              </div>

              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Escritório / Loja (opcional)
                </label>
                <input
                  type="text"
                  value={onbCompany}
                  onChange={(e) => setOnbCompany(e.target.value)}
                  placeholder="Nome do escritório ou loja"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                />
              </div>
            </div>

            {!isGoogleVerified && (
              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Link da Foto de Perfil (opcional)
                </label>
                <input
                  type="url"
                  value={onbPhotoUrl}
                  onChange={(e) => setOnbPhotoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isAuthLoading}
              className="w-full py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isAuthLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Criar Conta e Entrar</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Forgot Password screen
  if (screenMode === 'forgot') {
    return (
      <div className="py-12 lg:py-20 bg-[#F7F6F2] min-h-[90vh] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white p-8 lg:p-10 rounded border border-[#D9D1C5]/70 shadow-xs space-y-6">
          <button
            type="button"
            onClick={handleBackToLogin}
            className="flex items-center gap-1.5 text-sm text-[#5A5752] hover:text-[#242424] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para Entrar</span>
          </button>

          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-[#F7F6F2] border border-[#D9D1C5] flex items-center justify-center mx-auto text-[#A58A60]">
              <Mail className="w-5 h-5" />
            </div>
            <h1 className="font-serif text-3xl text-[#242424] font-normal tracking-tight">
              Recuperar Senha
            </h1>
            <p className="text-sm text-[#5A5752] leading-relaxed">
              Digite o e-mail da sua conta. Vamos enviar um código de 6 dígitos e um link para você cadastrar uma nova senha.
            </p>
          </div>

          <form onSubmit={handleForgotSubmit} className="space-y-4 text-sm">
            {recoveryError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded">
                {recoveryError}
              </div>
            )}

            <div>
              <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                Seu E-mail Cadastrado
              </label>
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="exemplo@email.com.br"
                className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
              />
            </div>

            <button
              type="submit"
              disabled={isAuthLoading}
              className="w-full py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isAuthLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Enviar Código por E-mail</span>
            </button>
          </form>

          <div className="pt-3 border-t border-[#F7F6F2] text-center">
            <button
              type="button"
              onClick={() => {
                setRecoveryError(null);
                setRecoverySuccess(null);
                setScreenMode('reset');
              }}
              className="text-xs text-[#8C734B] hover:underline font-medium cursor-pointer"
            >
              Já tenho um código de 6 dígitos
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Reset Password screen (via 6-digit code OR ?resetToken link)
  if (screenMode === 'reset') {
    return (
      <div className="py-12 lg:py-20 bg-[#F7F6F2] min-h-[90vh] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white p-8 lg:p-10 rounded border border-[#D9D1C5]/70 shadow-xs space-y-6">
          <button
            type="button"
            onClick={handleBackToLogin}
            className="flex items-center gap-1.5 text-sm text-[#5A5752] hover:text-[#242424] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para Entrar</span>
          </button>

          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-[#F7F6F2] border border-[#D9D1C5] flex items-center justify-center mx-auto text-[#A58A60]">
              <KeyRound className="w-5 h-5" />
            </div>
            <h1 className="font-serif text-3xl text-[#242424] font-normal tracking-tight">
              Criar Nova Senha
            </h1>
            <p className="text-sm text-[#5A5752] leading-relaxed">
              {pendingResetToken
                ? 'Escolha uma nova senha com pelo menos 6 caracteres para acessar sua conta.'
                : 'Digite o código de 6 dígitos enviado para o seu e-mail e defina sua nova senha.'}
            </p>
          </div>

          {recoverySuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>{recoverySuccess}</span>
            </div>
          )}

          <form onSubmit={handleResetSubmit} className="space-y-4 text-sm">
            {recoveryError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded">
                {recoveryError}
              </div>
            )}

            {!pendingResetToken && (
              <>
                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Seu E-mail *
                  </label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="exemplo@email.com.br"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  />
                </div>

                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Código de 6 Dígitos *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full p-3 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-center font-mono text-xl tracking-[0.35em] text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                Nova Senha (mínimo 6 caracteres) *
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Digite a nova senha"
                  className="w-full p-2.5 pr-11 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5A5752] hover:text-[#242424] cursor-pointer"
                  aria-label={showNewPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                Confirmar Nova Senha *
              </label>
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Repita a nova senha"
                className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
              />
            </div>

            <button
              type="submit"
              disabled={isAuthLoading}
              className="w-full py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isAuthLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Salvar Nova Senha e Entrar</span>
            </button>
          </form>

          {!pendingResetToken && (
            <div className="pt-3 border-t border-[#F7F6F2] text-center">
              <button
                type="button"
                onClick={() => {
                  setRecoveryError(null);
                  setRecoverySuccess(null);
                  setScreenMode('forgot');
                }}
                className="text-xs text-[#8C734B] hover:underline font-medium cursor-pointer"
              >
                Não recebeu? Enviar um novo código
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Main Login / Register screen
  return (
    <div className="py-12 lg:py-20 bg-[#F7F6F2] min-h-[90vh] flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-white p-8 lg:p-10 rounded border border-[#D9D1C5]/70 shadow-xs space-y-6">
        {/* Back Link */}
        <button
          type="button"
          onClick={() => setCurrentView('home')}
          className="flex items-center gap-1.5 text-sm text-[#5A5752] hover:text-[#242424] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar à Página Inicial</span>
        </button>

        {/* Title & Brand Intro */}
        <div className="text-center space-y-2">
          <div className="flex justify-center pb-1">
            <OroCasaLogo variant="dark" size="lg" />
          </div>
          <h1 className="font-serif text-3xl text-[#242424] font-normal tracking-tight">
            {authTab === 'login' ? 'Entrar na Sua Conta' : 'Criar Nova Conta'}
          </h1>
          <p className="text-sm text-[#5A5752] leading-relaxed">
            Acesse valores, salve móveis favoritos, monte projetos e crie orçamentos em PDF.
          </p>
        </div>

        {/* Simple 2-Tab Switcher */}
        <div className="grid grid-cols-2 bg-[#F7F6F2] p-1 rounded border border-[#D9D1C5]/60">
          <button
            type="button"
            onClick={() => {
              setAuthTab('login');
              setErrorMessage(null);
            }}
            className={`py-2.5 text-sm font-medium rounded transition-colors cursor-pointer ${
              authTab === 'login'
                ? 'bg-white text-[#242424] shadow-xs'
                : 'text-[#5A5752] hover:text-[#242424]'
            }`}
          >
            Já tenho conta
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('register');
              setRegError(null);
            }}
            className={`py-2.5 text-sm font-medium rounded transition-colors cursor-pointer ${
              authTab === 'register'
                ? 'bg-white text-[#242424] shadow-xs'
                : 'text-[#5A5752] hover:text-[#242424]'
            }`}
          >
            Criar nova conta
          </button>
        </div>

        {authTab === 'login' ? (
          <div className="space-y-5">
            {/* Google Sign-In Button */}
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={isAuthLoading}
              className="w-full py-3 px-4 bg-white hover:bg-[#F7F6F2] text-[#242424] border border-[#D9D1C5] hover:border-[#A58A60] rounded text-sm font-medium transition-colors flex items-center justify-center gap-3 cursor-pointer shadow-xs disabled:opacity-50"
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

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-[#D9D1C5]/50" />
              <span className="text-xs text-[#5A5752]">ou entre com e-mail e senha</span>
              <div className="flex-1 h-px bg-[#D9D1C5]/50" />
            </div>

            {/* Email + Password Login Form */}
            <form onSubmit={handleManualLogin} className="space-y-4 text-sm">
              {errorMessage && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded">
                  {errorMessage}
                </div>
              )}

              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Seu E-mail
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@email.com.br"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60] transition-colors"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider font-medium">
                    Sua Senha
                  </label>
                  <button
                    type="button"
                    onClick={handleOpenForgotPassword}
                    className="text-xs text-[#8C734B] hover:underline font-medium cursor-pointer"
                  >
                    Esqueceu a senha?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Digite sua senha"
                    className="w-full p-2.5 pr-11 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60] transition-colors"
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

              <button
                type="submit"
                disabled={isAuthLoading}
                className="w-full py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isAuthLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Entrar na Minha Conta</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Google Registration Button */}
            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={isAuthLoading}
              className="w-full py-3 px-4 bg-white hover:bg-[#F7F6F2] text-[#242424] border border-[#D9D1C5] hover:border-[#A58A60] rounded text-sm font-medium transition-colors flex items-center justify-center gap-3 cursor-pointer shadow-xs disabled:opacity-50"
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
              <span>Cadastrar com Conta Google</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-[#D9D1C5]/50" />
              <span className="text-xs text-[#5A5752]">ou crie com e-mail e senha</span>
              <div className="flex-1 h-px bg-[#D9D1C5]/50" />
            </div>

            {/* Direct Email + Password Registration Form */}
            <form onSubmit={handleManualRegister} className="space-y-4 text-sm">
              {regError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded">
                  {regError}
                </div>
              )}

              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Ex: Mariana Vasconcelos"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                />
              </div>

              <div>
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                  Seu E-mail *
                </label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="exemplo@email.com.br"
                  className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Criar Senha *
                  </label>
                  <div className="relative">
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Mín. 6 caracteres"
                      className="w-full p-2.5 pr-10 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#5A5752] hover:text-[#242424] cursor-pointer"
                      aria-label={showRegPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Confirmar Senha *
                  </label>
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Repita a senha"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424] focus:outline-none focus:border-[#A58A60]"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="block uppercase text-[#5A5752] text-xs tracking-wider font-medium">
                  Qual é a sua área de atuação? *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRegProfType('architect')}
                    className={`p-3 rounded border text-left transition-colors cursor-pointer ${
                      regProfType === 'architect'
                        ? 'border-[#A58A60] bg-[#F7F6F2] ring-1 ring-[#A58A60]'
                        : 'border-[#D9D1C5] bg-white hover:border-[#242424]'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-medium text-[#242424]">
                      <Compass className="w-4 h-4 text-[#A58A60]" />
                      <span>Arquiteto</span>
                    </div>
                    <p className="text-[11px] text-[#5A5752] mt-1">
                      Projetos, 3D e orçamentos.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRegProfType('seller')}
                    className={`p-3 rounded border text-left transition-colors cursor-pointer ${
                      regProfType === 'seller'
                        ? 'border-[#A58A60] bg-[#F7F6F2] ring-1 ring-[#A58A60]'
                        : 'border-[#D9D1C5] bg-white hover:border-[#242424]'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-medium text-[#242424]">
                      <Briefcase className="w-4 h-4 text-[#A58A60]" />
                      <span>Vendedor</span>
                    </div>
                    <p className="text-[11px] text-[#5A5752] mt-1">
                      Atendimento e propostas.
                    </p>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    WhatsApp (opcional)
                  </label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="(65) 99999-9999"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                  />
                </div>

                <div>
                  <label className="block uppercase text-[#5A5752] text-xs tracking-wider mb-1 font-medium">
                    Escritório (opcional)
                  </label>
                  <input
                    type="text"
                    value={regCompany}
                    onChange={(e) => setRegCompany(e.target.value)}
                    placeholder="Nome da empresa"
                    className="w-full p-2.5 bg-[#F7F6F2] border border-[#D9D1C5] rounded text-sm text-[#242424]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isAuthLoading}
                className="w-full py-3 bg-[#242424] hover:bg-[#A58A60] text-white text-xs uppercase tracking-wider font-medium rounded transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isAuthLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Criar Conta e Entrar</span>
              </button>
            </form>

            <div className="pt-3 border-t border-[#F7F6F2] text-center space-y-1.5">
              <p className="text-xs text-[#5A5752]">
                Deseja enviar o registro CAU/CREA completo do seu escritório?
              </p>
              <button
                type="button"
                onClick={() => setCurrentView('register-architect')}
                className="text-xs text-[#8C734B] hover:underline uppercase tracking-wider font-semibold cursor-pointer"
              >
                Solicitar Credenciamento de Escritório
              </button>
            </div>
          </div>
        )}

        {/* Collapsible Demo Fast Logins */}
        <div className="pt-3 border-t border-[#F7F6F2]">
          <button
            type="button"
            onClick={() => setShowDemoAccess((prev) => !prev)}
            className="w-full py-2 px-3 bg-[#F7F6F2] hover:bg-[#EFECE6] rounded border border-[#D9D1C5]/60 text-xs font-medium text-[#5A5752] hover:text-[#242424] flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#A58A60]" />
              <span>Testar sem criar conta (Demonstração)</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${showDemoAccess ? 'rotate-180' : ''}`}
            />
          </button>

          {showDemoAccess && (
            <div className="mt-3 bg-[#F7F6F2] p-4 rounded border border-[#D9D1C5]/60 space-y-2.5">
              <p className="text-xs text-[#5A5752]">
                Clique em um perfil abaixo para navegar imediatamente no sistema:
              </p>
              <button
                type="button"
                onClick={() => switchDemoRole('architect')}
                className="w-full py-2.5 px-3 bg-white hover:bg-[#A58A60] hover:text-white border border-[#D9D1C5] rounded text-left text-sm text-[#242424] transition-colors flex items-center justify-between cursor-pointer group"
              >
                <div>
                  <strong className="block font-medium">Camila Drummond</strong>
                  <span className="text-xs text-[#5A5752] group-hover:text-white/90">
                    Arquiteta (Bibliotecas, 3D & Tabela)
                  </span>
                </div>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => switchDemoRole('sales')}
                className="w-full py-2.5 px-3 bg-white hover:bg-[#A58A60] hover:text-white border border-[#D9D1C5] rounded text-left text-sm text-[#242424] transition-colors flex items-center justify-between cursor-pointer group"
              >
                <div>
                  <strong className="block font-medium">Lucas Santoro</strong>
                  <span className="text-xs text-[#5A5752] group-hover:text-white/90">
                    Vendedor / Consultor (Listas & Orçamentos)
                  </span>
                </div>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => switchDemoRole('admin')}
                className="w-full py-2.5 px-3 bg-[#242424] hover:bg-[#A58A60] text-white rounded text-left text-sm transition-colors flex items-center justify-between cursor-pointer"
              >
                <div>
                  <strong className="block font-medium">Henrique Valente</strong>
                  <span className="text-xs text-[#EAE4DA]">
                    Administrador Oficial (Catálogo Exclusivo)
                  </span>
                </div>
                <Shield className="w-4 h-4 text-[#A58A60]" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
