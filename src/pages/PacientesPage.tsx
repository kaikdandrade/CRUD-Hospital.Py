import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Edit2,
  FileText,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { hospitalApi } from '../services/hospitalApi';
import type { Paciente, PacienteInput, Sexo, TipoSanguineo } from '../types/database';
import {
  TIPOS_SANGUINEOS,
  UFS_BRASIL,
  formatCep,
  formatCpf,
  translateDatabaseError,
} from '../utils/validators';

const emptyForm: PacienteInput = {
  nome: '',
  cpf: '',
  data_nascimento: '',
  sexo: 'M',
  tipo_sanguineo: '',
  telefone: '',
  email: '',
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  uf: '',
  cep: '',
};

export const PacientesPage: React.FC = () => {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PacienteInput>(emptyForm);
  const [saving, setSaving] = useState(false);

  const carregarPacientes = async () => {
    setLoading(true);
    try {
      const data = await hospitalApi.listPacientes();
      setPacientes(data);
      setErro(null);
    } catch (err) {
      setErro(translateDatabaseError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void carregarPacientes();
  }, []);

  const pacientesFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return pacientes;
    return pacientes.filter(
      (p) =>
        p.nome.toLowerCase().includes(q) ||
        p.cpf.includes(q.replace(/\D/g, '')) ||
        formatCpf(p.cpf).includes(q)
    );
  }, [pacientes, busca]);

  const abrirNovo = () => {
    setEditingId(null);
    setForm(emptyForm);
    setErro(null);
    setShowForm(true);
  };

  const abrirEdicao = (p: Paciente) => {
    setEditingId(p.id);
    setForm({
      nome: p.nome,
      cpf: formatCpf(p.cpf),
      data_nascimento: p.data_nascimento,
      sexo: p.sexo,
      tipo_sanguineo: p.tipo_sanguineo ?? '',
      telefone: p.telefone,
      email: p.email ?? '',
      logradouro: p.logradouro ?? '',
      numero: p.numero ?? '',
      complemento: p.complemento ?? '',
      bairro: p.bairro ?? '',
      cidade: p.cidade ?? '',
      uf: p.uf ?? '',
      cep: formatCep(p.cep),
    });
    setErro(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErro(null);
    setSucesso(null);
    try {
      if (editingId !== null) {
        await hospitalApi.updatePaciente(editingId, form);
        setSucesso('Dados do paciente atualizados com sucesso.');
      } else {
        await hospitalApi.createPaciente(form);
        setSucesso('Paciente cadastrado com sucesso.');
      }
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await carregarPacientes();
    } catch (err) {
      setErro(translateDatabaseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleExcluir = async (p: Paciente) => {
    setErro(null);
    setSucesso(null);
    try {
      await hospitalApi.deletePaciente(p.id);
      setSucesso(`Paciente "${p.nome}" desativado com sucesso (registros vinculados preservados).`);
      await carregarPacientes();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Pacientes</h2>
          <p className="text-sm text-slate-600">
            Cadastro de pacientes, contatos, endereço e acesso ao prontuário médico.
          </p>
        </div>
        <button
          type="button"
          onClick={abrirNovo}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition shadow-sm"
        >
          <UserPlus className="w-4 h-4" />
          Novo Paciente
        </button>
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

      {/* Formulário de Cadastro / Edição */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              {editingId !== null ? 'Editar Paciente' : 'Cadastrar Novo Paciente'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-400 hover:text-slate-600 p-1"
              aria-label="Fechar formulário"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="pac-nome" className="block text-xs font-semibold text-slate-700 mb-1">
                Nome Completo *
              </label>
              <input
                id="pac-nome"
                type="text"
                required
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Ex: Maria Clara Almeida"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="pac-cpf" className="block text-xs font-semibold text-slate-700 mb-1">
                CPF (11 dígitos) *
              </label>
              <input
                id="pac-cpf"
                type="text"
                required
                value={form.cpf}
                onChange={(e) => setForm({ ...form, cpf: e.target.value })}
                placeholder="000.000.000-00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="pac-nasc" className="block text-xs font-semibold text-slate-700 mb-1">
                Data de Nascimento *
              </label>
              <input
                id="pac-nasc"
                type="date"
                required
                value={form.data_nascimento}
                onChange={(e) => setForm({ ...form, data_nascimento: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            <div>
              <label htmlFor="pac-sexo" className="block text-xs font-semibold text-slate-700 mb-1">
                Sexo *
              </label>
              <select
                id="pac-sexo"
                value={form.sexo}
                onChange={(e) => setForm({ ...form, sexo: e.target.value as Sexo })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              >
                <option value="M">Masculino (M)</option>
                <option value="F">Feminino (F)</option>
                <option value="O">Outro (O)</option>
              </select>
            </div>

            <div>
              <label htmlFor="pac-sangue" className="block text-xs font-semibold text-slate-700 mb-1">
                Tipo Sanguíneo
              </label>
              <select
                id="pac-sangue"
                value={form.tipo_sanguineo ?? ''}
                onChange={(e) =>
                  setForm({ ...form, tipo_sanguineo: e.target.value as TipoSanguineo | '' })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              >
                <option value="">Não informado</option>
                {TIPOS_SANGUINEOS.map((ts) => (
                  <option key={ts} value={ts}>
                    {ts}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pac-tel" className="block text-xs font-semibold text-slate-700 mb-1">
                Telefone *
              </label>
              <input
                id="pac-tel"
                type="text"
                required
                value={form.telefone}
                onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                placeholder="(11) 99999-0000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="pac-email" className="block text-xs font-semibold text-slate-700 mb-1">
                E-mail
              </label>
              <input
                id="pac-email"
                type="email"
                value={form.email ?? ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="paciente@email.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Endereço Residencial */}
          <div className="pt-3 border-t border-slate-100">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Endereço Residencial
            </p>
            <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
              <div className="md:col-span-3">
                <label htmlFor="pac-logradouro" className="block text-xs font-medium text-slate-700 mb-1">
                  Logradouro
                </label>
                <input
                  id="pac-logradouro"
                  type="text"
                  value={form.logradouro ?? ''}
                  onChange={(e) => setForm({ ...form, logradouro: e.target.value })}
                  placeholder="Rua / Avenida"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="pac-numero" className="block text-xs font-medium text-slate-700 mb-1">
                  Número
                </label>
                <input
                  id="pac-numero"
                  type="text"
                  value={form.numero ?? ''}
                  onChange={(e) => setForm({ ...form, numero: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="pac-comp" className="block text-xs font-medium text-slate-700 mb-1">
                  Complemento
                </label>
                <input
                  id="pac-comp"
                  type="text"
                  value={form.complemento ?? ''}
                  onChange={(e) => setForm({ ...form, complemento: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="pac-bairro" className="block text-xs font-medium text-slate-700 mb-1">
                  Bairro
                </label>
                <input
                  id="pac-bairro"
                  type="text"
                  value={form.bairro ?? ''}
                  onChange={(e) => setForm({ ...form, bairro: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="pac-cidade" className="block text-xs font-medium text-slate-700 mb-1">
                  Cidade
                </label>
                <input
                  id="pac-cidade"
                  type="text"
                  value={form.cidade ?? ''}
                  onChange={(e) => setForm({ ...form, cidade: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="pac-uf" className="block text-xs font-medium text-slate-700 mb-1">
                  UF
                </label>
                <select
                  id="pac-uf"
                  value={form.uf ?? ''}
                  onChange={(e) => setForm({ ...form, uf: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">--</option>
                  {UFS_BRASIL.map((uf) => (
                    <option key={uf} value={uf}>
                      {uf}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="pac-cep" className="block text-xs font-medium text-slate-700 mb-1">
                  CEP (8 dígitos)
                </label>
                <input
                  id="pac-cep"
                  type="text"
                  value={form.cep ?? ''}
                  onChange={(e) => setForm({ ...form, cep: e.target.value })}
                  placeholder="00000-000"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Salvando...' : editingId !== null ? 'Salvar Alterações' : 'Cadastrar Paciente'}
            </button>
          </div>
        </form>
      )}

      {/* Barra de Busca e Tabela */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Buscar paciente por nome ou CPF"
              placeholder="Buscar paciente por nome ou CPF..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:border-sky-500 focus:outline-none"
            />
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {pacientesFiltrados.length} paciente(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">Paciente</th>
                <th className="px-4 py-3 font-semibold">CPF</th>
                <th className="px-4 py-3 font-semibold">Nascimento / Sexo</th>
                <th className="px-4 py-3 font-semibold">Sangue</th>
                <th className="px-4 py-3 font-semibold">Contato / Cidade</th>
                <th className="px-4 py-3 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Carregando pacientes...
                  </td>
                </tr>
              ) : pacientesFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Nenhum paciente encontrado.
                  </td>
                </tr>
              ) : (
                pacientesFiltrados.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{p.nome}</p>
                      {p.email && <p className="text-xs text-slate-500">{p.email}</p>}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-700">
                      {formatCpf(p.cpf)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      <span>{p.data_nascimento}</span>
                      <span className="ml-2 inline-block px-1.5 py-0.5 text-xs rounded bg-slate-100 text-slate-700 font-medium">
                        {p.sexo}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {p.tipo_sanguineo ? (
                        <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          {p.tipo_sanguineo}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      <p>{p.telefone}</p>
                      {p.cidade && (
                        <p className="text-xs text-slate-400">
                          {p.cidade}
                          {p.uf ? `/${p.uf}` : ''}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/pacientes/${p.id}/prontuario`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-semibold transition"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Prontuário
                        </Link>
                        <button
                          type="button"
                          onClick={() => abrirEdicao(p)}
                          aria-label={`Editar ${p.nome}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExcluir(p)}
                          aria-label={`Excluir ${p.nome}`}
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
