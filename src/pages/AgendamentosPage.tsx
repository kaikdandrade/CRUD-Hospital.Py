import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarPlus,
  ClipboardList,
  Trash2,
} from 'lucide-react';
import { hospitalApi } from '../services/hospitalApi';
import type {
  AgendamentoCompleto,
  MedicoCompleto,
  Paciente,
  StatusAgendamento,
} from '../types/database';
import { translateDatabaseError } from '../utils/validators';

const STATUS_LIST: StatusAgendamento[] = [
  'agendado',
  'confirmado',
  'realizado',
  'cancelado',
  'faltou',
];

export const AgendamentosPage: React.FC = () => {
  const [agendamentos, setAgendamentos] = useState<AgendamentoCompleto[]>([]);
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [medicos, setMedicos] = useState<MedicoCompleto[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');

  const [pacienteId, setPacienteId] = useState<string>('');
  const [medicoId, setMedicoId] = useState<string>('');
  const [dataHora, setDataHora] = useState<string>('');
  const [observacoes, setObservacoes] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const carregarTudo = async () => {
    setLoading(true);
    try {
      const [ags, pacs, meds] = await Promise.all([
        hospitalApi.listAgendamentos(),
        hospitalApi.listPacientes(),
        hospitalApi.listMedicos(),
      ]);
      setAgendamentos(ags);
      setPacientes(pacs);
      setMedicos(meds);
      setErro(null);
    } catch (err) {
      setErro(translateDatabaseError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void carregarTudo();
  }, []);

  const agendamentosFiltrados = useMemo(() => {
    if (filtroStatus === 'todos') return agendamentos;
    return agendamentos.filter((a) => a.status === filtroStatus);
  }, [agendamentos, filtroStatus]);

  const handleCriar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErro(null);
    setSucesso(null);
    try {
      await hospitalApi.createAgendamento({
        paciente_id: Number(pacienteId),
        medico_id: Number(medicoId),
        data_hora: dataHora,
        status: 'agendado',
        observacoes,
      });
      setPacienteId('');
      setMedicoId('');
      setDataHora('');
      setObservacoes('');
      setSucesso('Agendamento registrado com sucesso.');
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: number, status: StatusAgendamento) => {
    setErro(null);
    try {
      await hospitalApi.updateAgendamentoStatus(id, status);
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleExcluir = async (id: number) => {
    setErro(null);
    try {
      await hospitalApi.deleteAgendamento(id);
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const statusBadge = (st: StatusAgendamento) => {
    switch (st) {
      case 'confirmado':
        return 'bg-sky-100 text-sky-800 border-sky-200';
      case 'realizado':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'cancelado':
        return 'bg-slate-200 text-slate-700 border-slate-300';
      case 'faltou':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      default:
        return 'bg-amber-100 text-amber-800 border-amber-200';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Agenda Médica</h2>
        <p className="text-sm text-slate-600">
          Gerencie os horários marcados, confirmações e acompanhe a chegada dos pacientes.
        </p>
      </div>

      {erro && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          <span>{erro}</span>
        </div>
      )}

      {sucesso && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium"
        >
          {sucesso}
        </div>
      )}

      {/* Novo Agendamento */}
      {!loading && (pacientes.length === 0 || medicos.length === 0) && (
        <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-sm flex flex-wrap items-center justify-between gap-3">
          <span>
            Para criar agendamentos, certifique-se de ter pelo menos <strong>1 paciente</strong> e{' '}
            <strong>1 médico</strong> cadastrados.
          </span>
          <div className="flex gap-3 text-xs font-semibold">
            {pacientes.length === 0 && (
              <Link to="/pacientes" className="underline text-sky-700 hover:text-sky-900">
                Cadastrar Paciente →
              </Link>
            )}
            {medicos.length === 0 && (
              <Link to="/corpo-clinico" className="underline text-sky-700 hover:text-sky-900">
                Cadastrar Médico →
              </Link>
            )}
          </div>
        </div>
      )}

      <form
        onSubmit={handleCriar}
        className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <CalendarPlus className="w-5 h-5 text-sky-600" />
          Novo Agendamento
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="ag-paciente" className="block text-xs font-semibold text-slate-700 mb-1">
              Paciente *
            </label>
            <select
              id="ag-paciente"
              required
              value={pacienteId}
              onChange={(e) => setPacienteId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">Selecione o paciente...</option>
              {pacientes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ag-medico" className="block text-xs font-semibold text-slate-700 mb-1">
              Médico Responsável *
            </label>
            <select
              id="ag-medico"
              required
              value={medicoId}
              onChange={(e) => setMedicoId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">Selecione o médico...</option>
              {medicos.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.usuario?.nome ?? `Médico #${m.id}`} — CRM {m.crm}/{m.uf_crm}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ag-datahora" className="block text-xs font-semibold text-slate-700 mb-1">
              Data e Hora *
            </label>
            <input
              id="ag-datahora"
              type="datetime-local"
              required
              value={dataHora}
              onChange={(e) => setDataHora(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="ag-obs" className="block text-xs font-semibold text-slate-700 mb-1">
              Observações
            </label>
            <input
              id="ag-obs"
              type="text"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Motivo do agendamento, preparo ou retorno..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-60"
          >
            <CalendarPlus className="w-4 h-4" />
            {saving ? 'Agendando...' : 'Confirmar Agendamento'}
          </button>
        </div>
      </form>

      {/* Lista de Agendamentos */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['todos', ...STATUS_LIST] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFiltroStatus(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                  filtroStatus === st
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {agendamentosFiltrados.length} agendamento(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Data / Hora</th>
                <th className="px-4 py-3 font-semibold">Paciente</th>
                <th className="px-4 py-3 font-semibold">Médico</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Carregando agenda...
                  </td>
                </tr>
              ) : agendamentosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Nenhum agendamento para o filtro selecionado.
                  </td>
                </tr>
              ) : (
                agendamentosFiltrados.map((ag) => (
                  <tr key={ag.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3.5 font-medium text-slate-800">
                      {new Date(ag.data_hora).toLocaleString('pt-BR')}
                      {ag.observacoes && (
                        <p className="text-xs text-slate-500 font-normal mt-0.5">
                          {ag.observacoes}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">
                      {ag.paciente?.nome ?? `Paciente #${ag.paciente_id}`}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {ag.medico?.usuario?.nome ?? `Médico #${ag.medico_id}`}
                      {ag.medico && (
                        <span className="block text-xs text-slate-400">
                          CRM {ag.medico.crm}/{ag.medico.uf_crm}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Status do agendamento #${ag.id}`}
                        value={ag.status}
                        onChange={(e) =>
                          handleStatusChange(ag.id, e.target.value as StatusAgendamento)
                        }
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border uppercase cursor-pointer ${statusBadge(
                          ag.status
                        )}`}
                      >
                        {STATUS_LIST.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {ag.status !== 'realizado' && ag.status !== 'cancelado' && (
                          <Link
                            to={`/consultas?agendamento=${ag.id}&paciente=${ag.paciente_id}&medico=${ag.medico_id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold"
                          >
                            <ClipboardList className="w-3.5 h-3.5" />
                            Atender
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => handleExcluir(ag.id)}
                          aria-label={`Excluir agendamento #${ag.id}`}
                          className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
