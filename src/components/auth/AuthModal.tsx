import React, { useState } from 'react';
import { 
  X, 
  Mail, 
  Lock, 
  User as UserIcon, 
  AtSign, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowRight, 
  Loader2, 
  ShieldAlert, 
  RefreshCw 
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { SogaLogo } from '../ui/SogaLogo';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'LOGIN' | 'SIGNUP';
  noticeMessage?: string;
  defaultReferral?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'LOGIN',
  noticeMessage,
  defaultReferral,
}) => {
  const { signIn, signUp, resendConfirmationEmail, checkUsernameUnique } = useAuth();
  
  const [tab, setTab] = useState<'LOGIN' | 'SIGNUP'>(initialTab);
  const [isPendingConfirmation, setIsPendingConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [referredBy] = useState(defaultReferral || '');

  // Username validation state
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle');
  const [usernameFeedback, setUsernameFeedback] = useState<string | null>(null);

  // Password validation
  const isPasswordValid = password.length >= 8 && /\d/.test(password);

  if (!isOpen) return null;

  const handleUsernameBlur = async () => {
    const trimmed = username.trim().toLowerCase();
    if (!trimmed) {
      setUsernameStatus('idle');
      setUsernameFeedback(null);
      return;
    }

    setUsernameStatus('checking');
    const result = await checkUsernameUnique(trimmed);
    if (!result.available) {
      setUsernameStatus('invalid');
      setUsernameFeedback(result.error || 'Nome de usuário indisponível.');
    } else {
      setUsernameStatus('valid');
      setUsernameFeedback('Nome de usuário disponível!');
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    const res = await signIn(email, password);
    setLoading(false);

    if (res.success) {
      onClose();
    } else {
      setErrorMessage(res.error || 'Falha ao autenticar.');
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validate username format
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username.trim())) {
      setErrorMessage('Nome de usuário inválido. Use de 3 a 20 caracteres alfanuméricos ou underline.');
      return;
    }

    // Validate password
    if (!isPasswordValid) {
      setErrorMessage('A senha deve possuir no mínimo 8 caracteres e conter pelo menos um número.');
      return;
    }

    // Validate terms
    if (!termsAccepted) {
      setErrorMessage('Você deve aceitar os Termos de Uso e as Diretrizes de Conduta.');
      return;
    }

    setLoading(true);
    const res = await signUp({
      email,
      password,
      username: username.trim().toLowerCase(),
      full_name: fullName.trim(),
      referred_by: referredBy || undefined,
    });
    setLoading(false);

    if (res.success) {
      setIsPendingConfirmation(true);
    } else {
      setErrorMessage(res.error || 'Falha ao criar conta.');
    }
  };

  const handleResend = async () => {
    if (!email) return;
    setLoading(true);
    const res = await resendConfirmationEmail(email);
    setLoading(false);
    if (res.success) {
      setSuccessNotice('E-mail de confirmação reenviado com sucesso! Verifique sua caixa de entrada e spam.');
    } else {
      setErrorMessage(res.error || 'Não foi possível reenviar o e-mail no momento.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div 
        className="relative w-full max-w-md bg-[#121217] border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header / Brand */}
        <div className="p-5 border-b border-neutral-800/80 flex items-center justify-between bg-[#16161D]">
          <div className="flex items-center gap-2.5">
            <SogaLogo size="sm" variant="monogram" />
            <div>
              <h2 className="font-serif text-lg font-bold text-neutral-100 tracking-tight">SÖGA Comics</h2>
              <p className="text-[11px] font-sans text-neutral-400">Plataforma de Leitura Digital</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Notice Message (Visitor prompt) */}
        {noticeMessage && !isPendingConfirmation && (
          <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2.5 flex items-start gap-2.5">
            <ShieldAlert size={16} className="text-amber-500 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-200/90 font-sans leading-relaxed">
              {noticeMessage}
            </p>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Pending Email Confirmation State */}
          {isPendingConfirmation ? (
            <div className="py-4 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#FF5500]/10 border border-[#FF5500]/30 mx-auto flex items-center justify-center text-[#FF5500] animate-bounce">
                <Mail size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="font-serif text-xl font-bold text-neutral-100">
                  Confirmação Pendente
                </h3>
                <p className="text-sm text-neutral-300 leading-relaxed max-w-sm mx-auto">
                  Enviamos um link de confirmação para <strong className="text-amber-400">{email}</strong>. Clique no link recebido para ativar sua conta e desbloquear conquistas.
                </p>
              </div>

              {successNotice && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs text-center">
                  {successNotice}
                </div>
              )}

              {errorMessage && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs text-center">
                  {errorMessage}
                </div>
              )}

              <div className="pt-2 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl border border-neutral-700 bg-neutral-800/80 hover:bg-neutral-800 text-neutral-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                  Reenviar E-mail
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPendingConfirmation(false);
                    setTab('LOGIN');
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#FF5500] hover:bg-[#e04b00] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  Ir para o Login <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Tabs Switcher */}
              <div className="grid grid-cols-2 p-1 bg-neutral-900 border border-neutral-800 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setTab('LOGIN');
                    setErrorMessage(null);
                  }}
                  className={`py-2 rounded-lg transition-all ${
                    tab === 'LOGIN'
                      ? 'bg-[#FF5500] text-white shadow-xs font-bold'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('SIGNUP');
                    setErrorMessage(null);
                  }}
                  className={`py-2 rounded-lg transition-all ${
                    tab === 'SIGNUP'
                      ? 'bg-[#FF5500] text-white shadow-xs font-bold'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  Cadastrar
                </button>
              </div>

              {/* Error Alert */}
              {errorMessage && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-2.5 text-xs text-red-400 animate-shake">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* LOGIN FORM */}
              {tab === 'LOGIN' ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-neutral-300">E-mail</label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-3 top-3 text-neutral-500" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="seu@email.com"
                        className="w-full bg-[#181822] border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-hidden focus:border-[#FF5500] transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-neutral-300">Senha</label>
                    </div>
                    <div className="relative">
                      <Lock size={16} className="absolute left-3 top-3 text-neutral-500" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-[#181822] border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-hidden focus:border-[#FF5500] transition-colors"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-[#FF5500] hover:bg-[#e04b00] disabled:opacity-50 text-white font-semibold text-xs tracking-wide uppercase transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Autenticando...
                      </>
                    ) : (
                      'Entrar na Minha Conta'
                    )}
                  </button>
                </form>
              ) : (
                /* SIGNUP FORM */
                <form onSubmit={handleSignUpSubmit} className="space-y-4">
                  {/* Full Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-neutral-300">Nome Completo</label>
                    <div className="relative">
                      <UserIcon size={16} className="absolute left-3 top-3 text-neutral-500" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="João Silva"
                        className="w-full bg-[#181822] border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-hidden focus:border-[#FF5500] transition-colors"
                      />
                    </div>
                  </div>

                  {/* Username with real-time uniqueness validation */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-neutral-300">Nome de Usuário (@)</label>
                      <span className="text-[10px] text-neutral-500">3-20 caracteres alfanuméricos</span>
                    </div>
                    <div className="relative">
                      <AtSign size={16} className="absolute left-3 top-3 text-neutral-500" />
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => {
                          setUsername(e.target.value);
                          setUsernameStatus('idle');
                          setUsernameFeedback(null);
                        }}
                        onBlur={handleUsernameBlur}
                        placeholder="joaosega"
                        className={`w-full bg-[#181822] border rounded-xl pl-9 pr-9 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-hidden transition-colors ${
                          usernameStatus === 'invalid'
                            ? 'border-red-500 focus:border-red-500'
                            : usernameStatus === 'valid'
                            ? 'border-emerald-500 focus:border-emerald-500'
                            : 'border-neutral-800 focus:border-[#FF5500]'
                        }`}
                      />
                      <div className="absolute right-3 top-3 text-neutral-400">
                        {usernameStatus === 'checking' && <Loader2 size={15} className="animate-spin text-amber-500" />}
                        {usernameStatus === 'valid' && <CheckCircle2 size={15} className="text-emerald-500" />}
                        {usernameStatus === 'invalid' && <AlertTriangle size={15} className="text-red-500" />}
                      </div>
                    </div>
                    {usernameFeedback && (
                      <p className={`text-[11px] ${usernameStatus === 'valid' ? 'text-emerald-400' : 'text-red-400'}`}>
                        {usernameFeedback}
                      </p>
                    )}
                  </div>

                  {/* Email */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-neutral-300">E-mail Real</label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-3 top-3 text-neutral-500" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="seu.email@exemplo.com"
                        className="w-full bg-[#181822] border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-hidden focus:border-[#FF5500] transition-colors"
                      />
                    </div>
                  </div>

                  {/* Password with rules */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-neutral-300">Senha</label>
                    <div className="relative">
                      <Lock size={16} className="absolute left-3 top-3 text-neutral-500" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Mínimo 8 caracteres com número"
                        className="w-full bg-[#181822] border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-600 focus:outline-hidden focus:border-[#FF5500] transition-colors"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-1 text-[11px]">
                      <span className={password.length >= 8 ? 'text-emerald-400' : 'text-neutral-500'}>
                        ✓ 8+ caracteres
                      </span>
                      <span className={/\d/.test(password) ? 'text-emerald-400' : 'text-neutral-500'}>
                        ✓ Contém número
                      </span>
                    </div>
                  </div>

                  {/* Card de Diretrizes e Termos de Conduta */}
                  <div className="p-3.5 rounded-xl border border-amber-500/50 bg-amber-500/10 space-y-2">
                    <div className="flex items-center gap-1.5 text-amber-400 font-semibold text-xs">
                      <AlertTriangle size={15} />
                      <span>Aviso Importante sobre Conduta:</span>
                    </div>
                    <p className="text-[11px] text-amber-200/90 leading-relaxed">
                      É terminantemente proibido o uso de fotos de perfil com conteúdo explícito, violência, nudez, símbolos de ódio ou nomes de usuário ofensivos. A violação desta regra resultará no <strong>BANIMENTO PERMANENTE</strong> da conta, com <strong>PERDA TOTAL E IRREVERSÍVEL</strong> de dados, histórico de leitura, comentários e badges acumulados.
                    </p>
                  </div>

                  {/* Mandatory Terms Checkbox */}
                  <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => setTermsAccepted(e.target.checked)}
                      className="mt-0.5 rounded border-neutral-700 text-[#FF5500] focus:ring-[#FF5500]"
                    />
                    <span className="text-xs text-neutral-300 font-sans leading-snug select-none">
                      Li e aceito os <strong>Termos de Uso</strong> e as <strong>Diretrizes de Conduta SÖGA</strong>.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={loading || !termsAccepted || usernameStatus === 'invalid' || !isPasswordValid}
                    className="w-full py-2.5 rounded-xl bg-[#FF5500] hover:bg-[#e04b00] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs tracking-wide uppercase transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Criando Conta...
                      </>
                    ) : (
                      'Concluir Cadastro & Obter Badges'
                    )}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
