import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  Calendar,
  ClipboardList,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  isSupabaseConfigured,
  setLocalDemoModeForced,
  useSupabaseBackend,
} from '../lib/supabase';
import { resetLocalHomologacaoDb } from '../services/localStore';

const mainNavItems = [
  { to: '/', label: 'Início', icon: LayoutDashboard, end: true },
  { to: '/pacientes', label: 'Pacientes', icon: Users },
  { to: '/agendamentos', label: 'Agenda', icon: Calendar },
  { to: '/consultas', label: 'Atendimentos', icon: ClipboardList },
];

const adminNavItems = [
  { to: '/corpo-clinico', label: 'Corpo Clínico', icon: Stethoscope },
  { to: '/exames', label: 'Exames', icon: FlaskConical },
  { to: '/acesso', label: 'Equipe e Acessos', icon: ShieldCheck },
];

export const Layout: React.FC = () => {
  const { user, signOut } = useAuth();

  const handleResetDemo = () => {
    resetLocalHomologacaoDb();
    window.location.reload();
  };

  const handleToggleMode = (useLocal: boolean) => {
    setLocalDemoModeForced(useLocal);
    window.location.reload();
  };

  const initials = (user?.nome ?? 'P')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 lg:min-h-screen lg:sticky lg:top-0 bg-slate-900 text-slate-100 flex-shrink-0 flex flex-col">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white">MedCore Saúde</h1>
            <p className="text-xs text-slate-400">Gestão Clínica</p>
          </div>
        </div>

        <nav aria-label="Menu principal" className="p-3 flex-1 flex lg:flex-col gap-5 overflow-x-auto">
          <div className="flex lg:flex-col gap-1">
            <p className="hidden lg:block px-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Atendimento
            </p>
            {mainNavItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>

          <div className="flex lg:flex-col gap-1">
            <p className="hidden lg:block px-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Administração
            </p>
            {adminNavItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Perfil do profissional conectado */}
        <div className="hidden lg:flex p-4 border-t border-slate-800 items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-sky-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{user?.nome}</p>
              <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            title="Sair do sistema"
            aria-label="Sair do sistema"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            {useSupabaseBackend ? (
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Sistema Online
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Ambiente de Demonstração
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => handleToggleMode(useSupabaseBackend)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 transition"
              >
                {useSupabaseBackend ? 'Usar Demonstração' : 'Voltar ao Sistema Online'}
              </button>
            )}

            {!useSupabaseBackend && (
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reiniciar Dados
              </button>
            )}

            <button
              type="button"
              onClick={() => void signOut()}
              className="lg:hidden inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
