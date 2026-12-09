import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ClipboardList,
  FileText,
  HeartPulse,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { hospitalApi } from '../services/hospitalApi';
import type {
  ConsultaCompleta,
  GravidadeAlergia,
  Paciente,
  PacienteAlergia,
  Prontuario,
} from '../types/database';
import { formatCep, formatCpf, translateDatabaseError } from '../utils/validators';

export const ProntuarioPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const pacienteId = Number(id);

  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [alergias, setAlergias] = useState<PacienteAlergia[]>([]);
  const [prontuario, setProntuario] = useState<Prontuario | null>(null);
  const [consultas, setConsultas] = useState<ConsultaCompleta[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Form Prontuário (1:1)
  const [historicoFamiliar, setHistoricoFamiliar] = useState('');
  const [doencasCronicas, setDoencasCronicas] = useState('');
  const [observacoesGerais, setObservacoesGerais] = useState('');
  const [savingProntuario, setSavingProntuario] = useState(false);

  // Form Alergia (1FN)
  const [substancia, setSubstancia] = useState('');
  const [reacao, setReacao] = useState('');
  const [gravidade, setGravidade] = useState<GravidadeAlergia>('moderada');

  const carregarDados = async () => {
    if (!pacienteId) return;
    setLoading(true);
    try {
      const [pac, alList, pront] = await Promise.all([
        hospitalApi.getPaciente(pacienteId),
        hospitalApi.listAlergiasPaciente(pacienteId),
        hospitalApi.getProntuarioByPaciente(pacienteId),
      ]);
      setPaciente(pac);
      setAlergias(alList);
      setProntuario(pront);
      setHistoricoFamiliar(pront?.historico_familiar ?? '');
      setDoencasCronicas(pront?.doencas_cronicas ?? '');
      setObservacoesGerais(pront?.observacoes_gerais ?? '');

      if (pront) {
        const cons = await hospitalApi.listConsultas(pront.id);
        setConsultas(cons);
      } else {
        setConsultas([]);
      }
      setErro(null);
    } catch (err) {
      setErro(translateDatabaseError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void carregarDados();
  }, [pacienteId]);

  const handleSalvarProntuario = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProntuario(true);
    setErro(null);
    setSucesso(null);
    try {
      const saved = await hospitalApi.upsertProntuario({
        paciente_id: pacienteId,
        historico_familiar: historicoFamiliar,
        doencas_cronicas: doencasCronicas,
        observacoes_gerais: observacoesGerais,
      });
      setProntuario(saved);
      setSucesso('Prontuário eletrônico salvo com sucesso.');
    } catch (err) {
      setErro(translateDatabaseError(err));
    } finally {
      setSavingProntuario(false);
    }
  };

  const handleAdicionarAlergia = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    try {
      await hospitalApi.createAlergiaPaciente({
        paciente_id: pacienteId,
        substancia,
        reacao,
        gravidade,
      });
      setSubstancia('');
      setReacao('');
      setGravidade('moderada');
      setSucesso('Alergia registrada no cadastro do paciente.');
      await carregarDados();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleRemoverAlergia = async (alergiaId: number) => {
    setErro(null);
    try {
      await hospitalApi.deleteAlergiaPaciente(alergiaId);
      await carregarDados();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const badgeGravidade = (g: GravidadeAlergia) => {
    if (g === 'grave') return 'bg-rose-100 text-rose-800 border-rose-200';
    if (g === 'moderada') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  };

  if (loading) {
    return <p className="text-sm text-slate-500 py-8">Carregando prontuário do paciente...</p>;
  }

  if (!paciente) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <p className="text-slate-700 font-medium">Paciente não encontrado.</p>
        <Link to="/pacientes" className="text-sky-600 text-sm font-semibold mt-2 inline-block">
          Voltar para Pacientes
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/pacientes"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para lista de pacientes
        </Link>
        <Link
          to={`/consultas?paciente=${paciente.id}`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition"
        >
          <ClipboardList className="w-4 h-4" />
          Registrar Consulta Clínica
        </Link>
      </div>

      {/* Cabeçalho do Paciente */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-slate-900">{paciente.nome}</h2>
              {paciente.ativo === false && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-200 text-slate-700 border border-slate-300">
                  Cadastro Inativo
                </span>
              )}
              {paciente.tipo_sanguineo && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                  Sangue {paciente.tipo_sanguineo}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600 mt-1">
              CPF: <span className="font-mono">{formatCpf(paciente.cpf)}</span> • Nascimento:{' '}
              {paciente.data_nascimento} • Sexo: {paciente.sexo} • Tel: {paciente.telefone}
            </p>
            {paciente.logradouro && (
              <p className="text-xs text-slate-500 mt-1">
                Endereço: {paciente.logradouro}
                {paciente.numero ? `, ${paciente.numero}` : ''}
                {paciente.complemento ? ` (${paciente.complemento})` : ''}
                {paciente.bairro ? ` — ${paciente.bairro}` : ''}
                {paciente.cidade ? `, ${paciente.cidade}` : ''}
                {paciente.uf ? `/${paciente.uf}` : ''}
                {paciente.cep ? ` • CEP ${formatCep(paciente.cep)}` : ''}
              </p>
            )}
          </div>
          <div className="text-right text-xs text-slate-500">
            <p className="font-semibold text-slate-700">
              {prontuario ? `Prontuário #${prontuario.id}` : 'Prontuário ainda não aberto'}
            </p>
            {prontuario && (
              <p>Atualizado em {new Date(prontuario.atualizado_em).toLocaleString('pt-BR')}</p>
            )}
          </div>
        </div>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Alergias */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            <h3 className="text-base font-bold text-slate-900">Alergias e Restrições</h3>
          </div>

          {alergias.length === 0 ? (
            <p className="text-xs text-slate-500">Nenhuma alergia registrada para este paciente.</p>
          ) : (
            <ul className="space-y-2.5">
              {alergias.map((al) => (
                <li
                  key={al.id}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{al.substancia}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border uppercase ${badgeGravidade(
                          al.gravidade
                        )}`}
                      >
                        {al.gravidade}
                      </span>
                    </div>
                    {al.reacao && <p className="text-xs text-slate-600 mt-1">Reação: {al.reacao}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoverAlergia(al.id)}
                    aria-label={`Remover alergia ${al.substancia}`}
                    className="text-rose-500 hover:text-rose-700 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleAdicionarAlergia} className="pt-3 border-t border-slate-100 space-y-3">
            <div>
              <label htmlFor="al-substancia" className="block text-xs font-semibold text-slate-700 mb-1">
                Nova Substância *
              </label>
              <input
                id="al-substancia"
                type="text"
                required
                value={substancia}
                onChange={(e) => setSubstancia(e.target.value)}
                placeholder="Ex: Dipirona, Látex, Penicilina"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="al-gravidade" className="block text-xs font-semibold text-slate-700 mb-1">
                Gravidade
              </label>
              <select
                id="al-gravidade"
                value={gravidade}
                onChange={(e) => setGravidade(e.target.value as GravidadeAlergia)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
              >
                <option value="leve">Leve</option>
                <option value="moderada">Moderada</option>
                <option value="grave">Grave</option>
              </select>
            </div>
            <div>
              <label htmlFor="al-reacao" className="block text-xs font-semibold text-slate-700 mb-1">
                Reação Clínica
              </label>
              <input
                id="al-reacao"
                type="text"
                value={reacao}
                onChange={(e) => setReacao(e.target.value)}
                placeholder="Ex: Anafilaxia, Urticária"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" />
              Registrar Alergia
            </button>
          </form>
        </div>

        {/* Prontuário Médico */}
        <form
          onSubmit={handleSalvarProntuario}
          className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-sky-600" />
              <h3 className="text-base font-bold text-slate-900">
                Histórico Clínico do Paciente
              </h3>
            </div>
          </div>

          <div>
            <label htmlFor="pr-hist" className="block text-xs font-semibold text-slate-700 mb-1">
              Histórico Familiar
            </label>
            <textarea
              id="pr-hist"
              rows={3}
              value={historicoFamiliar}
              onChange={(e) => setHistoricoFamiliar(e.target.value)}
              placeholder="Antecedentes familiares relevantes (cardiopatias, diabetes, neoplasias...)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="pr-cronicas" className="block text-xs font-semibold text-slate-700 mb-1">
              Doenças Crônicas e Comorbidades
            </label>
            <textarea
              id="pr-cronicas"
              rows={3}
              value={doencasCronicas}
              onChange={(e) => setDoencasCronicas(e.target.value)}
              placeholder="HAS, Diabetes Mellitus, Asma, Hipotireoidismo..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="pr-obs" className="block text-xs font-semibold text-slate-700 mb-1">
              Observações Gerais
            </label>
            <textarea
              id="pr-obs"
              rows={3}
              value={observacoesGerais}
              onChange={(e) => setObservacoesGerais(e.target.value)}
              placeholder="Hábitos de vida, cirurgias prévias, medicações de uso contínuo..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProntuario}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingProntuario
                ? 'Salvando...'
                : prontuario
                ? 'Atualizar Prontuário'
                : 'Abrir Prontuário Eletrônico'}
            </button>
          </div>
        </form>
      </div>

      {/* Histórico de Consultas vinculadas ao Prontuário */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <HeartPulse className="w-5 h-5 text-rose-600" />
          <h3 className="text-base font-bold text-slate-900">
            Histórico de Consultas ({consultas.length})
          </h3>
        </div>

        {consultas.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhuma consulta clínica registrada neste prontuário até o momento.
          </p>
        ) : (
          <div className="space-y-4">
            {consultas.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase text-sky-700">
                      Consulta #{c.id}
                    </span>
                    <span className="mx-2 text-slate-300">•</span>
                    <span className="text-xs font-medium text-slate-600">
                      {new Date(c.data_atendimento).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    Médico(a): {c.medico?.usuario?.nome ?? `ID #${c.medico_id}`} (CRM{' '}
                    {c.medico?.crm}/{c.medico?.uf_crm})
                  </span>
                </div>

                {/* Sinais vitais atomizados */}
                <div className="flex flex-wrap gap-2 text-xs">
                  {c.pressao_sistolica && c.pressao_diastolica && (
                    <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200 font-medium">
                      PA: {c.pressao_sistolica}/{c.pressao_diastolica} mmHg
                    </span>
                  )}
                  {c.frequencia_cardiaca && (
                    <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200 font-medium">
                      FC: {c.frequencia_cardiaca} bpm
                    </span>
                  )}
                  {c.temperatura_c && (
                    <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200 font-medium">
                      Temp: {c.temperatura_c} °C
                    </span>
                  )}
                  {c.saturacao_o2 !== null && (
                    <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200 font-medium">
                      SpO₂: {c.saturacao_o2}%
                    </span>
                  )}
                  {c.peso_kg && (
                    <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200 font-medium">
                      Peso: {c.peso_kg} kg
                    </span>
                  )}
                </div>

                <div className="text-sm space-y-1">
                  <p>
                    <strong className="text-slate-800">Queixa Principal:</strong>{' '}
                    <span className="text-slate-700">{c.queixa_principal}</span>
                  </p>
                  {c.diagnostico && (
                    <p>
                      <strong className="text-slate-800">Diagnóstico:</strong>{' '}
                      <span className="text-slate-700">
                        {c.diagnostico} {c.cid10 ? `(CID-10: ${c.cid10})` : ''}
                      </span>
                    </p>
                  )}
                  {c.conduta && (
                    <p>
                      <strong className="text-slate-800">Conduta:</strong>{' '}
                      <span className="text-slate-700">{c.conduta}</span>
                    </p>
                  )}
                </div>

                {(c.exames.length > 0 || c.prescricoes.length > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200 text-xs">
                    <div>
                      <p className="font-bold text-slate-700 mb-1">
                        Exames Solicitados ({c.exames.length})
                      </p>
                      <ul className="space-y-1 text-slate-600">
                        {c.exames.map((ex) => (
                          <li key={ex.id}>
                            • {ex.exame?.nome ?? `Exame #${ex.exame_id}`} —{' '}
                            <span className="font-semibold uppercase">{ex.status}</span>
                            {ex.resultado ? `: ${ex.resultado}` : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-bold text-slate-700 mb-1">
                        Prescrições ({c.prescricoes.length})
                      </p>
                      <ul className="space-y-1 text-slate-600">
                        {c.prescricoes.map((pr) => (
                          <li key={pr.id}>
                            • <strong>{pr.medicamento}</strong> {pr.dosagem} ({pr.via_administracao}) —{' '}
                            {pr.posologia}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
