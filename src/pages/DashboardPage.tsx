import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  ClipboardList,
  Clock,
  FlaskConical,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react';
import { hospitalApi } from '../services/hospitalApi';
import type { AgendamentoCompleto, DashboardResumo } from '../types/database';
import { translateDatabaseError } from '../utils/validators';

export const DashboardPage: React.FC = () => {
  const [resumo, setResumo] = useState<DashboardResumo | null>(null);
  const [proximos, setProximos] = useState<AgendamentoCompleto[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([hospitalApi.getDashboardResumo(), hospitalApi.listAgendamentos()])
      .then(([data, ags]) => {
        if (!active) return;
        setResumo(data);
        setProximos(
          ags
            .filter((a) => a.status === 'agendado' || a.status === 'confirmado')
            .slice(0, 5)
        );
        setErro(null);
      })
      .catch((err) => {
        if (active) setErro(translateDatabaseError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    {
      label: 'Pacientes Ativos',
      value: resumo?.totalPacientes ?? 0,
      icon: Users,
      color: 'bg-sky-50 text-sky-600 border-sky-100',
      to: '/pacientes',
    },
    {
      label: 'Médicos em Atividade',
      value: resumo?.totalMedicos ?? 0,
      icon: Stethoscope,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      to: '/corpo-clinico',
    },
    {
      label: 'Agenda de Hoje',
      value: resumo?.totalAgendamentosHoje ?? 0,
      icon: Calendar,
      color: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      to: '/agendamentos',
    },
    {
      label: 'Aguardando Atendimento',
      value: resumo?.agendamentosPendentes ?? 0,
      icon: Clock,
      color: 'bg-amber-50 text-amber-600 border-amber-100',
      to: '/agendamentos',
    },
    {
      label: 'Consultas Realizadas',
      value: resumo?.totalConsultas ?? 0,
      icon: ClipboardList,
      color: 'bg-violet-50 text-violet-600 border-violet-100',
      to: '/consultas',
    },
    {
      label: 'Exames em Andamento',
      value: resumo?.examesPendentes ?? 0,
      icon: FlaskConical,
      color: 'bg-rose-50 text-rose-600 border-rose-100',
      to: '/consultas',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Painel de Atendimento</h2>
          <p className="text-sm text-slate-600 mt-1">
            Acompanhe os pacientes, a agenda médica do dia e os atendimentos em andamento.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/pacientes"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Novo Paciente
          </Link>
          <Link
            to="/agendamentos"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition"
          >
            <Calendar className="w-4 h-4" />
            Agendar Consulta
          </Link>
        </div>
      </div>

      {erro && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600 mt-0.5" />
          <div>
            <p className="font-semibold">Não foi possível carregar o resumo</p>
            <p>{erro}</p>
          </div>
        </div>
      )}

      {/* Indicadores */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map(({ label, value, icon: Icon, color, to }) => (
          <Link
            key={label}
            to={to}
            className="group bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-sky-300 transition flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {loading ? '...' : value}
              </p>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 mt-2 group-hover:translate-x-0.5 transition-transform">
                Abrir <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className={`p-3.5 rounded-2xl border ${color}`}>
              <Icon className="w-6 h-6" />
            </div>
          </Link>
        ))}
      </div>

      {/* Próximos Atendimentos + Atalhos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-sky-600" />
              Próximos Pacientes Agendados
            </h3>
            <Link to="/agendamentos" className="text-xs font-semibold text-sky-600 hover:underline">
              Ver agenda completa
            </Link>
          </div>

          {proximos.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-sm text-slate-500">
              Nenhum agendamento pendente no momento.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {proximos.map((ag) => (
                <li key={ag.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {ag.paciente?.nome ?? 'Paciente'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(ag.data_hora).toLocaleString('pt-BR')} •{' '}
                      {ag.medico?.usuario?.nome ?? 'Médico'}
                    </p>
                  </div>
                  <Link
                    to={`/consultas?agendamento=${ag.id}&paciente=${ag.paciente_id}&medico=${ag.medico_id}`}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold transition"
                  >
                    Iniciar Atendimento
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h3 className="text-base font-bold text-slate-900">Acesso Rápido</h3>
          <p className="text-xs text-slate-500">
            Atalhos para as tarefas mais frequentes da recepção e equipe médica.
          </p>
          <div className="space-y-2 pt-2">
            <Link
              to="/pacientes"
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-200 text-sm font-medium text-slate-800 transition"
            >
              <span>Buscar Paciente / Prontuário</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
            <Link
              to="/consultas"
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-200 text-sm font-medium text-slate-800 transition"
            >
              <span>Registrar Consulta Médica</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
            <Link
              to="/corpo-clinico"
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-200 text-sm font-medium text-slate-800 transition"
            >
              <span>Gerenciar Médicos e Especialidades</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
