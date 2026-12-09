import React, { useEffect, useState } from 'react';
import { AlertCircle, FlaskConical, Plus, Trash2 } from 'lucide-react';
import { hospitalApi } from '../services/hospitalApi';
import type { Exame } from '../types/database';
import { translateDatabaseError } from '../utils/validators';

export const ExamesCatalogoPage: React.FC = () => {
  const [exames, setExames] = useState<Exame[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [codigoTuss, setCodigoTuss] = useState('');
  const [descricao, setDescricao] = useState('');
  const [saving, setSaving] = useState(false);

  const carregar = async () => {
    setLoading(true);
    try {
      const list = await hospitalApi.listExamesCatalogo();
      setExames(list);
      setErro(null);
    } catch (err) {
      setErro(translateDatabaseError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void carregar();
  }, []);

  const handleCriar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErro(null);
    setSucesso(null);
    try {
      await hospitalApi.createExameCatalogo({
        nome,
        codigo_tuss: codigoTuss,
        descricao,
      });
      setNome('');
      setCodigoTuss('');
      setDescricao('');
      setSucesso('Exame adicionado ao catálogo.');
      await carregar();
    } catch (err) {
      setErro(translateDatabaseError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleExcluir = async (id: number) => {
    setErro(null);
    setSucesso(null);
    try {
      await hospitalApi.deleteExameCatalogo(id);
      setSucesso('Exame removido do catálogo.');
      await carregar();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Catálogo de Exames</h2>
        <p className="text-sm text-slate-600">
          Cadastre os exames disponíveis para solicitação durante os atendimentos clínicos.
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

      <form
        onSubmit={handleCriar}
        className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-sky-600" />
          Cadastrar Tipo de Exame
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="ex-nome" className="block text-xs font-semibold text-slate-700 mb-1">
              Nome do Exame *
            </label>
            <input
              id="ex-nome"
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Ressonância Magnética de Crânio"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="ex-tuss" className="block text-xs font-semibold text-slate-700 mb-1">
              Código TUSS
            </label>
            <input
              id="ex-tuss"
              type="text"
              maxLength={20}
              value={codigoTuss}
              onChange={(e) => setCodigoTuss(e.target.value)}
              placeholder="Ex: 41101014"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Salvando...' : 'Adicionar'}
            </button>
          </div>
          <div className="md:col-span-4">
            <label htmlFor="ex-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Descrição Técnica / Preparo
            </label>
            <input
              id="ex-desc"
              type="text"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Orientações clínicas ou método laboratorial..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Exame</th>
              <th className="px-4 py-3 font-semibold">Código TUSS</th>
              <th className="px-4 py-3 font-semibold">Descrição</th>
              <th className="px-4 py-3 font-semibold text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  Carregando catálogo...
                </td>
              </tr>
            ) : exames.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  Nenhum tipo de exame cadastrado.
                </td>
              </tr>
            ) : (
              exames.map((ex) => (
                <tr key={ex.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3.5 font-semibold text-slate-900">{ex.nome}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-700">
                    {ex.codigo_tuss ?? '—'}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{ex.descricao ?? '—'}</td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleExcluir(ex.id)}
                      aria-label={`Excluir exame ${ex.nome}`}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
