import React, { useState } from 'react';
import { Activity, AlertCircle, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const LoginPage: React.FC = () => {
  const { signIn, signUp, enterDemoMode } = useAuth();
  const [modoCadastro, setModoCadastro] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setAviso(null);
    setSubmitting(true);
    try {
      if (modoCadastro) {
        const msg = await signUp(nome, email, senha);
        if (msg) {
          setAviso(msg);
          setModoCadastro(false);
        }
      } else {
        await signIn(email, senha);
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 px-8 py-7 text-white flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-sky-500/20 text-sky-400">
            <Activity className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">MedCore Saúde</h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Portal de Gestão Clínica e Prontuário
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {modoCadastro ? 'Criar acesso da equipe' : 'Entrar no sistema'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {modoCadastro
                ? 'Preencha seus dados profissionais para solicitar acesso.'
                : 'Informe suas credenciais para acessar os prontuários e agendamentos.'}
            </p>
          </div>

          {erro && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5 text-xs"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}

          {aviso && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium"
            >
              {aviso}
            </div>
          )}

          {modoCadastro && (
            <div>
              <label htmlFor="login-nome" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nome Completo
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-nome"
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Dr(a). Nome Sobrenome"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
              E-mail profissional
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@clinica.com.br"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-senha" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Senha
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-senha"
                type="password"
                required
                minLength={6}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-60"
          >
            {submitting
              ? 'Verificando...'
              : modoCadastro
              ? 'Cadastrar Acesso'
              : 'Entrar'}
          </button>

          <div className="flex items-center justify-between pt-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setModoCadastro(!modoCadastro);
                setErro(null);
                setAviso(null);
              }}
              className="text-sky-700 font-semibold hover:underline"
            >
              {modoCadastro ? 'Já tenho conta? Entrar' : 'Primeiro acesso? Criar conta'}
            </button>

            <button
              type="button"
              onClick={enterDemoMode}
              className="text-slate-500 hover:text-slate-800 font-medium"
            >
              Modo demonstração
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            <span>Acesso protegido. Dados clínicos visíveis apenas para profissionais autenticados.</span>
          </div>
        </form>
      </div>
    </div>
  );
};
