import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ClipboardList,
  FlaskConical,
  Pill,
  Plus,
  Trash2,
} from 'lucide-react';
import { hospitalApi } from '../services/hospitalApi';
import type {
  AgendamentoCompleto,
  ConsultaCompleta,
  Exame,
  MedicoCompleto,
  Paciente,
  StatusConsultaExame,
} from '../types/database';
import { translateDatabaseError } from '../utils/validators';

export const ConsultasPage: React.FC = () => {
  const [searchParams] = useSearchParams();

  const [consultas, setConsultas] = useState<ConsultaCompleta[]>([]);
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [medicos, setMedicos] = useState<MedicoCompleto[]>([]);
  const [agendamentos, setAgendamentos] = useState<AgendamentoCompleto[]>([]);
  const [catalogoExames, setCatalogoExames] = useState<Exame[]>([]);

  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Form Nova Consulta
  const [pacienteId, setPacienteId] = useState(searchParams.get('paciente') ?? '');
  const [medicoId, setMedicoId] = useState(searchParams.get('medico') ?? '');
  const [agendamentoId, setAgendamentoId] = useState(searchParams.get('agendamento') ?? '');
  const [paSistolica, setPaSistolica] = useState('');
  const [paDiastolica, setPaDiastolica] = useState('');
  const [fc, setFc] = useState('');
  const [temp, setTemp] = useState('');
  const [spo2, setSpo2] = useState('');
  const [peso, setPeso] = useState('');
  const [queixaPrincipal, setQueixaPrincipal] = useState('');
  const [anamnese, setAnamnese] = useState('');
  const [diagnostico, setDiagnostico] = useState('');
  const [cid10, setCid10] = useState('');
  const [conduta, setConduta] = useState('');
  const [saving, setSaving] = useState(false);

  // Painéis ativos por consulta para adicionar exame / prescrição
  const [activeConsultaExame, setActiveConsultaExame] = useState<number | null>(null);
  const [exameSelecionadoId, setExameSelecionadoId] = useState('');

  const [activeConsultaPresc, setActiveConsultaPresc] = useState<number | null>(null);
  const [medicamento, setMedicamento] = useState('');
  const [dosagem, setDosagem] = useState('');
  const [viaAdmin, setViaAdmin] = useState('Via Oral');
  const [posologia, setPosologia] = useState('');
  const [duracaoDias, setDuracaoDias] = useState('');
  const [obsPrescricao, setObsPrescricao] = useState('');

  const carregarTudo = async () => {
    setLoading(true);
    try {
      const [cons, pacs, meds, ags, exs] = await Promise.all([
        hospitalApi.listConsultas(),
        hospitalApi.listPacientes(),
        hospitalApi.listMedicos(),
        hospitalApi.listAgendamentos(),
        hospitalApi.listExamesCatalogo(),
      ]);
      setConsultas(cons);
      setPacientes(pacs);
      setMedicos(meds);
      setAgendamentos(ags);
      setCatalogoExames(exs);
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

  const parseOptionalNum = (v: string): number | null => {
    const clean = v.trim();
    if (!clean) return null;
    return Number(clean);
  };

  const handleRegistrarConsulta = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErro(null);
    setSucesso(null);
    try {
      const pacIdNum = Number(pacienteId);
      if (!pacIdNum) throw new Error('Selecione o paciente para a consulta.');

      // Garante que o paciente possui prontuário 1:1 aberto antes da consulta
      let prontuario = await hospitalApi.getProntuarioByPaciente(pacIdNum);
      if (!prontuario) {
        prontuario = await hospitalApi.upsertProntuario({ paciente_id: pacIdNum });
      }

      await hospitalApi.createConsulta({
        prontuario_id: prontuario.id,
        medico_id: Number(medicoId),
        agendamento_id: agendamentoId ? Number(agendamentoId) : null,
        pressao_sistolica: parseOptionalNum(paSistolica),
        pressao_diastolica: parseOptionalNum(paDiastolica),
        frequencia_cardiaca: parseOptionalNum(fc),
        temperatura_c: parseOptionalNum(temp),
        saturacao_o2: parseOptionalNum(spo2),
        peso_kg: parseOptionalNum(peso),
        queixa_principal: queixaPrincipal,
        anamnese,
        diagnostico,
        cid10,
        conduta,
      });

      setAgendamentoId('');
      setPaSistolica('');
      setPaDiastolica('');
      setFc('');
      setTemp('');
      setSpo2('');
      setPeso('');
      setQueixaPrincipal('');
      setAnamnese('');
      setDiagnostico('');
      setCid10('');
      setConduta('');
      setSucesso('Consulta clínica registrada com sucesso no prontuário do paciente.');
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSolicitarExame = async (e: React.FormEvent, consultaId: number) => {
    e.preventDefault();
    setErro(null);
    try {
      await hospitalApi.solicitarConsultaExame({
        consulta_id: consultaId,
        exame_id: Number(exameSelecionadoId),
      });
      setExameSelecionadoId('');
      setActiveConsultaExame(null);
      setSucesso('Exame solicitado e vinculado à consulta.');
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleAtualizarExame = async (
    consultaExameId: number,
    status: StatusConsultaExame,
    resultadoAtual: string | null
  ) => {
    setErro(null);
    try {
      let novoResultado = resultadoAtual;
      if (status === 'realizado' && !resultadoAtual) {
        novoResultado = 'Laudo dentro dos parâmetros de normalidade';
      }
      await hospitalApi.atualizarConsultaExame(consultaExameId, {
        status,
        resultado: novoResultado,
      });
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleAdicionarPrescricao = async (e: React.FormEvent, consultaId: number) => {
    e.preventDefault();
    setErro(null);
    try {
      await hospitalApi.createPrescricao({
        consulta_id: consultaId,
        medicamento,
        dosagem,
        via_administracao: viaAdmin,
        posologia,
        duracao_dias: parseOptionalNum(duracaoDias),
        observacoes: obsPrescricao,
      });
      setMedicamento('');
      setDosagem('');
      setViaAdmin('Via Oral');
      setPosologia('');
      setDuracaoDias('');
      setObsPrescricao('');
      setActiveConsultaPresc(null);
      setSucesso('Prescrição adicionada à consulta.');
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleRemoverPrescricao = async (prescricaoId: number) => {
    setErro(null);
    try {
      await hospitalApi.deletePrescricao(prescricaoId);
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Atendimentos, Exames e Prescrições
        </h2>
        <p className="text-sm text-slate-600">
          Registre a evolução clínica, sinais vitais, solicitações de exames e receitas médicas.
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

      {/* Formulário de Consulta */}
      {!loading && (pacientes.length === 0 || medicos.length === 0) && (
        <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-sm flex flex-wrap items-center justify-between gap-3">
          <span>
            Para registrar consultas clínicas, cadastre ao menos <strong>1 paciente</strong> e{' '}
            <strong>1 médico</strong>.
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
        onSubmit={handleRegistrarConsulta}
        className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5"
      >
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
          <ClipboardList className="w-5 h-5 text-sky-600" />
          Registrar Novo Atendimento Clínico
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="cons-paciente" className="block text-xs font-semibold text-slate-700 mb-1">
              Paciente *
            </label>
            <select
              id="cons-paciente"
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
            <label htmlFor="cons-medico" className="block text-xs font-semibold text-slate-700 mb-1">
              Médico Atendente *
            </label>
            <select
              id="cons-medico"
              required
              value={medicoId}
              onChange={(e) => setMedicoId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">Selecione o médico...</option>
              {medicos.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.usuario?.nome ?? `Médico #${m.id}`} (CRM {m.crm}/{m.uf_crm})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cons-agendamento" className="block text-xs font-semibold text-slate-700 mb-1">
              Vincular Agendamento (Opcional)
            </label>
            <select
              id="cons-agendamento"
              value={agendamentoId}
              onChange={(e) => setAgendamentoId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">Atendimento avulso / sem agendamento</option>
              {agendamentos
                .filter((a) => a.status !== 'cancelado')
                .map((ag) => (
                  <option key={ag.id} value={ag.id}>
                    #{ag.id} — {ag.paciente?.nome} ({new Date(ag.data_hora).toLocaleString('pt-BR')})
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Sinais Vitais */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Sinais Vitais
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label htmlFor="cons-pas" className="block text-xs font-medium text-slate-700 mb-1">
                PA Sistólica (mmHg)
              </label>
              <input
                id="cons-pas"
                type="number"
                min={1}
                value={paSistolica}
                onChange={(e) => setPaSistolica(e.target.value)}
                placeholder="120"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="cons-pad" className="block text-xs font-medium text-slate-700 mb-1">
                PA Diastólica (mmHg)
              </label>
              <input
                id="cons-pad"
                type="number"
                min={1}
                value={paDiastolica}
                onChange={(e) => setPaDiastolica(e.target.value)}
                placeholder="80"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="cons-fc" className="block text-xs font-medium text-slate-700 mb-1">
                Freq. Cardíaca (bpm)
              </label>
              <input
                id="cons-fc"
                type="number"
                min={1}
                value={fc}
                onChange={(e) => setFc(e.target.value)}
                placeholder="72"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="cons-temp" className="block text-xs font-medium text-slate-700 mb-1">
                Temperatura (°C)
              </label>
              <input
                id="cons-temp"
                type="number"
                step="0.1"
                value={temp}
                onChange={(e) => setTemp(e.target.value)}
                placeholder="36.5"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="cons-spo2" className="block text-xs font-medium text-slate-700 mb-1">
                Saturação O₂ (%)
              </label>
              <input
                id="cons-spo2"
                type="number"
                min={0}
                max={100}
                value={spo2}
                onChange={(e) => setSpo2(e.target.value)}
                placeholder="98"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="cons-peso" className="block text-xs font-medium text-slate-700 mb-1">
                Peso (kg)
              </label>
              <input
                id="cons-peso"
                type="number"
                step="0.01"
                min={0.1}
                value={peso}
                onChange={(e) => setPeso(e.target.value)}
                placeholder="70.5"
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
              />
            </div>
          </div>
        </div>

        {/* Registro Clínico */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-4">
            <label htmlFor="cons-queixa" className="block text-xs font-semibold text-slate-700 mb-1">
              Queixa Principal *
            </label>
            <input
              id="cons-queixa"
              type="text"
              required
              value={queixaPrincipal}
              onChange={(e) => setQueixaPrincipal(e.target.value)}
              placeholder="Descreva o motivo principal do atendimento..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="cons-anamnese" className="block text-xs font-semibold text-slate-700 mb-1">
              Anamnese / Exame Físico
            </label>
            <textarea
              id="cons-anamnese"
              rows={2}
              value={anamnese}
              onChange={(e) => setAnamnese(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="cons-conduta" className="block text-xs font-semibold text-slate-700 mb-1">
              Conduta Terapêutica
            </label>
            <textarea
              id="cons-conduta"
              rows={2}
              value={conduta}
              onChange={(e) => setConduta(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="cons-diag" className="block text-xs font-semibold text-slate-700 mb-1">
              Hipótese Diagnóstica
            </label>
            <input
              id="cons-diag"
              type="text"
              value={diagnostico}
              onChange={(e) => setDiagnostico(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="cons-cid10" className="block text-xs font-semibold text-slate-700 mb-1">
              CID-10
            </label>
            <input
              id="cons-cid10"
              type="text"
              maxLength={10}
              value={cid10}
              onChange={(e) => setCid10(e.target.value)}
              placeholder="Ex: I10, J06.9"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Registrando...' : 'Salvar Consulta'}
          </button>
        </div>
      </form>

      {/* Lista de Consultas com Exames e Prescrições */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">
          Consultas Registradas ({consultas.length})
        </h3>

        {loading ? (
          <p className="text-sm text-slate-500">Carregando consultas...</p>
        ) : consultas.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm text-slate-500">
            Nenhuma consulta registrada até o momento.
          </div>
        ) : (
          consultas.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-sky-50 text-sky-700 text-xs font-bold">
                      Consulta #{c.id}
                    </span>
                    <h4 className="text-base font-bold text-slate-900">
                      {c.prontuario?.paciente?.nome ?? `Prontuário #${c.prontuario_id}`}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Atendido em {new Date(c.data_atendimento).toLocaleString('pt-BR')} por{' '}
                    <strong>{c.medico?.usuario?.nome ?? `Médico #${c.medico_id}`}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveConsultaExame(activeConsultaExame === c.id ? null : c.id)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-indigo-600" />
                    Solicitar Exame
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveConsultaPresc(activeConsultaPresc === c.id ? null : c.id)
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pill className="w-3.5 h-3.5 text-emerald-600" />
                    Nova Prescrição
                  </button>
                </div>
              </div>

              <div className="text-sm text-slate-700 space-y-1">
                <p>
                  <strong>Queixa Principal:</strong> {c.queixa_principal}
                </p>
                {c.diagnostico && (
                  <p>
                    <strong>Diagnóstico:</strong> {c.diagnostico}{' '}
                    {c.cid10 ? `(CID-10: ${c.cid10})` : ''}
                  </p>
                )}
                {c.conduta && (
                  <p>
                    <strong>Conduta:</strong> {c.conduta}
                  </p>
                )}
              </div>

              {/* Form inline Solicitar Exame */}
              {activeConsultaExame === c.id && (
                <form
                  onSubmit={(e) => handleSolicitarExame(e, c.id)}
                  className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200 flex flex-wrap items-end gap-3"
                >
                  <div className="flex-1 min-w-[220px]">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tipo de Exame *
                    </label>
                    <select
                      required
                      value={exameSelecionadoId}
                      onChange={(e) => setExameSelecionadoId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="">Selecione o exame...</option>
                      {catalogoExames.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.nome} {ex.codigo_tuss ? `(TUSS ${ex.codigo_tuss})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                  >
                    Confirmar Solicitação
                  </button>
                </form>
              )}

              {/* Form inline Nova Prescrição */}
              {activeConsultaPresc === c.id && (
                <form
                  onSubmit={(e) => handleAdicionarPrescricao(e, c.id)}
                  className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-3"
                >
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Medicamento *
                      </label>
                      <input
                        type="text"
                        required
                        value={medicamento}
                        onChange={(e) => setMedicamento(e.target.value)}
                        placeholder="Ex: Amoxicilina"
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Dosagem *
                      </label>
                      <input
                        type="text"
                        required
                        value={dosagem}
                        onChange={(e) => setDosagem(e.target.value)}
                        placeholder="500 mg"
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Via de Administração *
                      </label>
                      <input
                        type="text"
                        required
                        value={viaAdmin}
                        onChange={(e) => setViaAdmin(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Posologia *
                      </label>
                      <input
                        type="text"
                        required
                        value={posologia}
                        onChange={(e) => setPosologia(e.target.value)}
                        placeholder="1 cápsula de 8 em 8 horas"
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Duração (dias)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={duracaoDias}
                        onChange={(e) => setDuracaoDias(e.target.value)}
                        placeholder="7"
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Observações
                      </label>
                      <input
                        type="text"
                        value={obsPrescricao}
                        onChange={(e) => setObsPrescricao(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      Emitir Prescrição
                    </button>
                  </div>
                </form>
              )}

              {/* Painéis Exames e Prescrições */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Exames da Consulta ({c.exames.length})
                  </p>
                  {c.exames.length === 0 ? (
                    <p className="text-xs text-slate-400">Nenhum exame solicitado.</p>
                  ) : (
                    <ul className="space-y-2">
                      {c.exames.map((ex) => (
                        <li
                          key={ex.id}
                          className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-800">
                              {ex.exame?.nome ?? `Exame #${ex.exame_id}`}
                            </p>
                            {ex.resultado && (
                              <p className="text-slate-600 mt-0.5">Laudo: {ex.resultado}</p>
                            )}
                          </div>
                          <select
                            aria-label={`Status do exame ${ex.id}`}
                            value={ex.status}
                            onChange={(e) =>
                              handleAtualizarExame(
                                ex.id,
                                e.target.value as StatusConsultaExame,
                                ex.resultado
                              )
                            }
                            className="rounded border border-slate-300 px-2 py-1 text-xs font-semibold uppercase bg-white"
                          >
                            <option value="solicitado">solicitado</option>
                            <option value="coletado">coletado</option>
                            <option value="realizado">realizado</option>
                            <option value="cancelado">cancelado</option>
                          </select>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase text-slate-500">
                    Prescrições Médicas ({c.prescricoes.length})
                  </p>
                  {c.prescricoes.length === 0 ? (
                    <p className="text-xs text-slate-400">Nenhuma prescrição emitida.</p>
                  ) : (
                    <ul className="space-y-2">
                      {c.prescricoes.map((pr) => (
                        <li
                          key={pr.id}
                          className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-800">
                              {pr.medicamento} — {pr.dosagem} ({pr.via_administracao})
                            </p>
                            <p className="text-slate-600">
                              {pr.posologia}
                              {pr.duracao_dias ? ` por ${pr.duracao_dias} dia(s)` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoverPrescricao(pr.id)}
                            aria-label={`Remover prescrição ${pr.medicamento}`}
                            className="text-rose-500 hover:text-rose-700 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
