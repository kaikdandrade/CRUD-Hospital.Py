import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  KeyRound,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { hospitalApi } from '../services/hospitalApi';
import type { Permissao, UsuarioComPermissoes } from '../types/database';
import { translateDatabaseError } from '../utils/validators';

export const AcessoPage: React.FC = () => {
  const [usuarios, setUsuarios] = useState<UsuarioComPermissoes[]>([]);
  const [permissoes, setPermissoes] = useState<Permissao[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Novo usuário
  const [nomeUsuario, setNomeUsuario] = useState('');
  const [emailUsuario, setEmailUsuario] = useState('');
  const [senhaUsuario, setSenhaUsuario] = useState('');

  // Nova permissão
  const [nomePermissao, setNomePermissao] = useState('');
  const [descPermissao, setDescPermissao] = useState('');

  const carregarTudo = async () => {
    setLoading(true);
    try {
      const [usrs, perms] = await Promise.all([
        hospitalApi.listUsuarios(),
        hospitalApi.listPermissoes(),
      ]);
      setUsuarios(usrs);
      setPermissoes(perms);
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

  const handleCriarUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    try {
      await hospitalApi.createUsuario({
        nome: nomeUsuario,
        email: emailUsuario,
        senha: senhaUsuario,
        ativo: true,
      });
      setNomeUsuario('');
      setEmailUsuario('');
      setSenhaUsuario('');
      setSucesso('Colaborador cadastrado com sucesso.');
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleToggleAtivo = async (u: UsuarioComPermissoes) => {
    setErro(null);
    try {
      await hospitalApi.toggleUsuarioAtivo(u.id, !u.ativo);
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleExcluirUsuario = async (id: number) => {
    setErro(null);
    try {
      await hospitalApi.deleteUsuario(id);
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleConcederPermissao = async (usuarioId: number, permissaoId: number) => {
    if (!permissaoId) return;
    setErro(null);
    try {
      await hospitalApi.assignPermissaoUsuario(usuarioId, permissaoId);
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleRevogarPermissao = async (usuarioId: number, permissaoId: number) => {
    setErro(null);
    try {
      await hospitalApi.revokePermissaoUsuario(usuarioId, permissaoId);
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleCriarPermissao = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    try {
      await hospitalApi.createPermissao({
        nome: nomePermissao,
        descricao: descPermissao,
      });
      setNomePermissao('');
      setDescPermissao('');
      setSucesso('Permissão cadastrada com sucesso.');
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  const handleExcluirPermissao = async (id: number) => {
    setErro(null);
    try {
      await hospitalApi.deletePermissao(id);
      await carregarTudo();
    } catch (err) {
      setErro(translateDatabaseError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Equipe e Permissões de Acesso</h2>
        <p className="text-sm text-slate-600">
          Gerencie os colaboradores que utilizam o sistema e seus perfis de permissão.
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
        {/* Coluna Usuários (2/3) */}
        <div className="lg:col-span-2 space-y-5">
          <form
            onSubmit={handleCriarUsuario}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-sky-600" />
              Cadastrar Usuário
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="usr-nome" className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome Completo *
                </label>
                <input
                  id="usr-nome"
                  type="text"
                  required
                  value={nomeUsuario}
                  onChange={(e) => setNomeUsuario(e.target.value)}
                  placeholder="Ex: Dr. Roberto Silva"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="usr-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  E-mail *
                </label>
                <input
                  id="usr-email"
                  type="email"
                  required
                  value={emailUsuario}
                  onChange={(e) => setEmailUsuario(e.target.value)}
                  placeholder="roberto@hospital.med.br"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="usr-senha" className="block text-xs font-semibold text-slate-700 mb-1">
                  Senha Inicial *
                </label>
                <input
                  id="usr-senha"
                  type="password"
                  required
                  value={senhaUsuario}
                  onChange={(e) => setSenhaUsuario(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
              >
                <Plus className="w-4 h-4" />
                Criar Usuário
              </button>
            </div>
          </form>

          {/* Lista de Usuários */}
          <div className="space-y-3">
            {loading ? (
              <p className="text-sm text-slate-500">Carregando usuários...</p>
            ) : (
              usuarios.map((u) => {
                const permsNaoConcedidas = permissoes.filter(
                  (p) => !u.permissoes.some((up) => up.id === p.id)
                );
                return (
                  <div
                    key={u.id}
                    className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-bold text-slate-900">{u.nome}</h4>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              u.ativo
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                            }`}
                          >
                            {u.ativo ? 'Ativo' : 'Inativo'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleAtivo(u)}
                          className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {u.ativo ? 'Desativar' : 'Ativar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExcluirUsuario(u.id)}
                          aria-label={`Excluir usuário ${u.nome}`}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Permissões N:N */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <ShieldCheck className="w-4 h-4 text-slate-400" />
                      {u.permissoes.map((p) => (
                        <span
                          key={p.id}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200 text-xs font-semibold"
                        >
                          {p.nome}
                          <button
                            type="button"
                            onClick={() => handleRevogarPermissao(u.id, p.id)}
                            aria-label={`Revogar ${p.nome} de ${u.nome}`}
                            className="hover:text-rose-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}

                      {permsNaoConcedidas.length > 0 && (
                        <select
                          aria-label={`Conceder permissão para ${u.nome}`}
                          value=""
                          onChange={(e) =>
                            handleConcederPermissao(u.id, Number(e.target.value))
                          }
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-slate-50 text-slate-700"
                        >
                          <option value="">+ Conceder permissão...</option>
                          {permsNaoConcedidas.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nome}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Coluna Permissões (1/3) */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4 h-fit">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <KeyRound className="w-5 h-5 text-amber-500" />
            Catálogo de Permissões
          </h3>

          <form onSubmit={handleCriarPermissao} className="space-y-3">
            <div>
              <label htmlFor="perm-nome" className="block text-xs font-semibold text-slate-700 mb-1">
                Código da Permissão *
              </label>
              <input
                id="perm-nome"
                type="text"
                required
                value={nomePermissao}
                onChange={(e) => setNomePermissao(e.target.value)}
                placeholder="Ex: ENFERMAGEM"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm uppercase"
              />
            </div>
            <div>
              <label htmlFor="perm-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                Descrição
              </label>
              <input
                id="perm-desc"
                type="text"
                value={descPermissao}
                onChange={(e) => setDescPermissao(e.target.value)}
                placeholder="Escopo de acesso..."
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar Permissão
            </button>
          </form>

          <ul className="divide-y divide-slate-100 pt-2">
            {permissoes.map((p) => (
              <li key={p.id} className="py-2.5 flex items-start justify-between gap-2 text-sm">
                <div>
                  <p className="font-bold text-xs text-slate-800">{p.nome}</p>
                  {p.descricao && <p className="text-xs text-slate-500">{p.descricao}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => handleExcluirPermissao(p.id)}
                  aria-label={`Excluir permissão ${p.nome}`}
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
