import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  Plus,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import { hospitalApi } from '../services/hospitalApi';
import type {
  Especialidade,
  MedicoCompleto,
  UsuarioComPermissoes,
} from '../types/database';
import { UFS_BRASIL, translateDatabaseError } from '../utils/validators';

export const CorpoClinicoPage: React.FC = () => {
  const [medicos, setMedicos] = useState<MedicoCompleto[]>([]);
  const [especialidades, setEspecialidades] = useState<Especialidade[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioComPermissoes[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Novo Médico (1:1 com usuarios)
  const [usuarioId, setUsuarioId] = useState('');
  const [crm, setCrm] = useState('');
  const [ufCrm, setUfCrm] = useState('SP');
  const [telefoneConsultorio, setTelefoneConsultorio] = useState('');

  // Nova Especialidade
  const [nomeEspec, setNomeEspec] = useState('');
  const [cboEspec, setCboEspec] = useState('');

  // Vincular Especialidade ao Médico (N:N medico_especialidades)
  const [vinculoMedicoId, setVinculoMedicoId] = useState<number | null>(null);
  const [vinculoEspecId, setVinculoEspecId] = useState('');
  const [vinculoRqe, setVinculoRqe] = useState('');

  const carregarTudo = async () => {
    setLoading(true);
    try {
      const [meds, esps, usrs] = await Promise.all([
        hospitalApi.listMedicos(),
        hospitalApi.listEspecialidades(),
        hospitalApi.listUsuarios(),
      ]);
      setMedicos(meds);
      setEspecialidades(esps);
      setUsuarios(usrs);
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

  const usuariosDisponiveis = useMemo(() => {
    const vinculados = new Set(medicos.map((m) => m.usuario_id));
    return usuarios.filter((u) => !vinculados.has(u.id) && u.ativo);
  }, [usuarios, medicos]);

  const handleCriarMedico = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    try {
      await hospitalApi.createMedico({
        usuario_id: Number(usuarioId),
        crm,
        uf_crm: ufCrm,
        telefone_consultorio: telefoneConsultorio,
      });
      setUsuarioId('');
      setCrm('');
      setTelefoneConsultorio('');
      setSucesso('Médico cadastrado e vinculado ao usuário (3FN).');
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleExcluirMedico = async (id: number) => {
    setErro(null);
    try {
      await hospitalApi.deleteMedico(id);
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleCriarEspecialidade = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    try {
      await hospitalApi.createEspecialidade({
        nome: nomeEspec,
        codigo_cbo: cboEspec,
      });
      setNomeEspec('');
      setCboEspec('');
      setSucesso('Especialidade adicionada ao catálogo.');
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleExcluirEspecialidade = async (id: number) => {
    setErro(null);
    try {
      await hospitalApi.deleteEspecialidade(id);
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleVincularEspecialidade = async (e: React.FormEvent, medicoId: number) => {
    e.preventDefault();
    setErro(null);
    try {
      await hospitalApi.addMedicoEspecialidade(medicoId, Number(vinculoEspecId), vinculoRqe);
      setVinculoEspecId('');
      setVinculoRqe('');
      setVinculoMedicoId(null);
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleDesvincularEspecialidade = async (medicoId: number, especialidadeId: number) => {
    setErro(null);
    try {
      await hospitalApi.removeMedicoEspecialidade(medicoId, especialidadeId);
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Corpo Clínico e Especialidades</h2>
        <p className="text-sm text-slate-600">
          Cadastre os médicos da clínica, seus registros no CRM e as especialidades atendidas.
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna Médicos (2/3) */}
        <div className="lg:col-span-2 space-y-5">
          <form
            onSubmit={handleCriarMedico}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-sky-600" />
              Cadastrar Médico
            </h3>

            {!loading && usuariosDisponiveis.length === 0 && (
              <div className="p-3 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Para cadastrar um médico, primeiro crie um usuário ativo no módulo de acesso.
                </span>
                <Link
                  to="/acesso"
                  className="font-semibold text-sky-700 underline hover:text-sky-900"
                >
                  Ir para Usuários & Permissões →
                </Link>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="med-usuario" className="block text-xs font-semibold text-slate-700 mb-1">
                  Usuário do Sistema *
                </label>
                <select
                  id="med-usuario"
                  required
                  value={usuarioId}
                  onChange={(e) => setUsuarioId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">Selecione um usuário disponível...</option>
                  {usuariosDisponiveis.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nome} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="med-crm" className="block text-xs font-semibold text-slate-700 mb-1">
                  CRM *
                </label>
                <input
                  id="med-crm"
                  type="text"
                  required
                  value={crm}
                  onChange={(e) => setCrm(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label htmlFor="med-uf" className="block text-xs font-semibold text-slate-700 mb-1">
                  UF CRM *
                </label>
                <select
                  id="med-uf"
                  value={ufCrm}
                  onChange={(e) => setUfCrm(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {UFS_BRASIL.map((uf) => (
                    <option key={uf} value={uf}>
                      {uf}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <label htmlFor="med-tel" className="block text-xs font-semibold text-slate-700 mb-1">
                  Telefone do Consultório
                </label>
                <input
                  id="med-tel"
                  type="text"
                  value={telefoneConsultorio}
                  onChange={(e) => setTelefoneConsultorio(e.target.value)}
                  placeholder="(11) 3000-0000"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
                >
                  <Plus className="w-4 h-4" />
                  Vincular
                </button>
              </div>
            </div>
          </form>

          {/* Lista de Médicos */}
          <div className="space-y-3">
            {loading ? (
              <p className="text-sm text-slate-500">Carregando corpo clínico...</p>
            ) : medicos.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm text-slate-500">
                Nenhum médico cadastrado.
              </div>
            ) : (
              medicos.map((m) => (
                <div
                  key={m.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="text-base font-bold text-slate-900">
                        {m.usuario?.nome ?? `Usuário #${m.usuario_id}`}
                      </h4>
                      <p className="text-xs text-slate-500">
                        CRM <strong>{m.crm}/{m.uf_crm}</strong>
                        {m.usuario?.email ? ` • ${m.usuario.email}` : ''}
                        {m.telefone_consultorio ? ` • Tel: ${m.telefone_consultorio}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setVinculoMedicoId(vinculoMedicoId === m.id ? null : m.id)
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        + Especialidade / RQE
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExcluirMedico(m.id)}
                        aria-label={`Excluir médico ${m.crm}`}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Chips Especialidades N:N */}
                  <div className="flex flex-wrap gap-2">
                    {m.especialidades.length === 0 ? (
                      <span className="text-xs text-slate-400">
                        Sem especialidades vinculadas.
                      </span>
                    ) : (
                      m.especialidades.map((esp) => (
                        <span
                          key={esp.especialidade_id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-medium"
                        >
                          {esp.especialidade?.nome ?? `Especialidade #${esp.especialidade_id}`}
                          {esp.rqe ? ` (RQE ${esp.rqe})` : ''}
                          <button
                            type="button"
                            onClick={() =>
                              handleDesvincularEspecialidade(m.id, esp.especialidade_id)
                            }
                            aria-label="Remover vínculo de especialidade"
                            className="hover:text-rose-600"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>

                  {vinculoMedicoId === m.id && (
                    <form
                      onSubmit={(e) => handleVincularEspecialidade(e, m.id)}
                      className="pt-3 border-t border-slate-100 flex flex-wrap items-end gap-3"
                    >
                      <div className="flex-1 min-w-[180px]">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Especialidade *
                        </label>
                        <select
                          required
                          value={vinculoEspecId}
                          onChange={(e) => setVinculoEspecId(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                        >
                          <option value="">Selecione...</option>
                          {especialidades.map((e) => (
                            <option key={e.id} value={e.id}>
                              {e.nome}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="w-36">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          RQE
                        </label>
                        <input
                          type="text"
                          value={vinculoRqe}
                          onChange={(e) => setVinculoRqe(e.target.value)}
                          placeholder="Ex: 48210"
                          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                      >
                        Salvar Vínculo
                      </button>
                    </form>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Coluna Especialidades (1/3) */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4 h-fit">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Award className="w-5 h-5 text-indigo-600" />
            Especialidades Médicas
          </h3>

          <form onSubmit={handleCriarEspecialidade} className="space-y-3">
            <div>
              <label htmlFor="esp-nome" className="block text-xs font-semibold text-slate-700 mb-1">
                Nome da Especialidade *
              </label>
              <input
                id="esp-nome"
                type="text"
                required
                value={nomeEspec}
                onChange={(e) => setNomeEspec(e.target.value)}
                placeholder="Ex: Pediatria"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="esp-cbo" className="block text-xs font-semibold text-slate-700 mb-1">
                Código CBO
              </label>
              <input
                id="esp-cbo"
                type="text"
                maxLength={10}
                value={cboEspec}
                onChange={(e) => setCboEspec(e.target.value)}
                placeholder="Ex: 225124"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar Especialidade
            </button>
          </form>

          <ul className="divide-y divide-slate-100 pt-2">
            {especialidades.map((e) => (
              <li key={e.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-medium text-slate-800">{e.nome}</p>
                  {e.codigo_cbo && (
                    <p className="text-xs text-slate-400">CBO: {e.codigo_cbo}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleExcluirEspecialidade(e.id)}
                  aria-label={`Excluir especialidade ${e.nome}`}
                  className="text-rose-500 hover:text-rose-700 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
