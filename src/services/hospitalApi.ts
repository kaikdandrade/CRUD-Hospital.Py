import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase, useSupabaseBackend } from '../lib/supabase';
import type {
  Agendamento,
  AgendamentoCompleto,
  AgendamentoInput,
  Consulta,
  ConsultaCompleta,
  ConsultaExame,
  ConsultaExameInput,
  ConsultaInput,
  DashboardResumo,
  Especialidade,
  EspecialidadeInput,
  Exame,
  ExameInput,
  Medico,
  MedicoCompleto,
  MedicoInput,
  Paciente,
  PacienteAlergia,
  PacienteAlergiaInput,
  PacienteInput,
  Permissao,
  PermissaoInput,
  Prescricao,
  PrescricaoInput,
  Prontuario,
  ProntuarioInput,
  StatusAgendamento,
  StatusConsultaExame,
  Usuario,
  UsuarioComPermissoes,
  UsuarioInput,
} from '../types/database';
import {
  hashSenha,
  nullableString,
  nullableUpper,
  sanitizeAndValidateConsulta,
  sanitizeAndValidatePaciente,
  sanitizeAndValidatePrescricao,
} from '../utils/validators';
import { localHospitalApi } from './localStore';

export type HospitalApi = typeof localHospitalApi;

// Mapeia o retorno relacional do PostgREST para MedicoCompleto (3FN)
function mapSupabaseMedico(row: Record<string, unknown>): MedicoCompleto {
  const usuarioRaw = row.usuarios as
    | Pick<Usuario, 'id' | 'nome' | 'email' | 'ativo'>
    | null
    | undefined;
  const meList = (row.medico_especialidades as Array<Record<string, unknown>> | undefined) ?? [];

  return {
    id: row.id as number,
    usuario_id: row.usuario_id as number,
    crm: row.crm as string,
    uf_crm: row.uf_crm as string,
    telefone_consultorio: (row.telefone_consultorio as string | null) ?? null,
    usuario: usuarioRaw ?? undefined,
    especialidades: meList.map((me) => ({
      especialidade_id: me.especialidade_id as number,
      rqe: (me.rqe as string | null) ?? null,
      especialidade: (me.especialidades as Especialidade | undefined) ?? undefined,
    })),
  };
}

export function createSupabaseHospitalApi(client: SupabaseClient): HospitalApi {
  return {
    async getDashboardResumo(): Promise<DashboardResumo> {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);

      const [pacRes, medRes, agHojeRes, agPendRes, consRes, exPendRes] = await Promise.all([
        client.from('pacientes').select('id', { count: 'exact', head: true }).eq('ativo', true),
        client.from('medicos').select('id', { count: 'exact', head: true }).eq('ativo', true),
        client
          .from('agendamentos')
          .select('id', { count: 'exact', head: true })
          .gte('data_hora', todayStart.toISOString())
          .lte('data_hora', todayEnd.toISOString()),
        client
          .from('agendamentos')
          .select('id', { count: 'exact', head: true })
          .in('status', ['agendado', 'confirmado']),
        client.from('consultas').select('id', { count: 'exact', head: true }),
        client
          .from('consulta_exames')
          .select('id', { count: 'exact', head: true })
          .in('status', ['solicitado', 'coletado']),
      ]);

      const firstErr =
        pacRes.error ||
        medRes.error ||
        agHojeRes.error ||
        agPendRes.error ||
        consRes.error ||
        exPendRes.error;
      if (firstErr) throw firstErr;

      return {
        totalPacientes: pacRes.count ?? 0,
        totalMedicos: medRes.count ?? 0,
        totalAgendamentosHoje: agHojeRes.count ?? 0,
        agendamentosPendentes: agPendRes.count ?? 0,
        totalConsultas: consRes.count ?? 0,
        examesPendentes: exPendRes.count ?? 0,
      };
    },

    // 1. CONTROLE DE ACESSO E USUÁRIOS
    async listPermissoes(): Promise<Permissao[]> {
      const { data, error } = await client
        .from('permissoes')
        .select('*')
        .order('nome', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Permissao[];
    },

    async createPermissao(input: PermissaoInput): Promise<Permissao> {
      const nome = input.nome.trim().toUpperCase();
      if (!nome) throw new Error('O nome da permissão é obrigatório.');
      const { data, error } = await client
        .from('permissoes')
        .insert({ nome, descricao: nullableString(input.descricao) })
        .select('*')
        .single();
      if (error) throw error;
      return data as Permissao;
    },

    async deletePermissao(id: number): Promise<void> {
      const { error } = await client.from('permissoes').delete().eq('id', id);
      if (error) throw error;
    },

    async listUsuarios(): Promise<UsuarioComPermissoes[]> {
      const { data, error } = await client
        .from('usuarios')
        .select('id, nome, email, ativo, criado_em, usuario_permissoes(permissao_id, concedida_em, permissoes(*))')
        .order('nome', { ascending: true });
      if (error) throw error;
      return ((data ?? []) as Array<Record<string, unknown>>).map((row) => {
        const upList = (row.usuario_permissoes as Array<Record<string, unknown>> | undefined) ?? [];
        return {
          id: row.id as number,
          nome: row.nome as string,
          email: row.email as string,
          ativo: row.ativo as boolean,
          criado_em: row.criado_em as string,
          permissoes: upList
            .map((up) => up.permissoes as Permissao | null)
            .filter((p): p is Permissao => Boolean(p)),
        };
      });
    },

    async createUsuario(input: UsuarioInput): Promise<Usuario> {
      const nome = input.nome.trim();
      const email = input.email.trim().toLowerCase();
      if (!nome || !email) throw new Error('Nome e e-mail do usuário são obrigatórios.');
      const senha_hash = input.senha_hash ?? (await hashSenha(input.senha ?? ''));
      const { data, error } = await client
        .from('usuarios')
        .insert({
          nome,
          email,
          senha_hash,
          ativo: input.ativo ?? true,
        })
        .select('id, nome, email, ativo, criado_em')
        .single();
      if (error) throw error;
      return data as Usuario;
    },

    async toggleUsuarioAtivo(id: number, ativo: boolean): Promise<void> {
      const { error } = await client.from('usuarios').update({ ativo }).eq('id', id);
      if (error) throw error;
    },

    async deleteUsuario(id: number): Promise<void> {
      // Soft delete: desativa o usuário preservando integridade referencial
      const { error } = await client.from('usuarios').update({ ativo: false }).eq('id', id);
      if (error) throw error;
    },

    async assignPermissaoUsuario(usuario_id: number, permissao_id: number): Promise<void> {
      const { error } = await client
        .from('usuario_permissoes')
        .insert({ usuario_id, permissao_id });
      if (error) throw error;
    },

    async revokePermissaoUsuario(usuario_id: number, permissao_id: number): Promise<void> {
      const { error } = await client
        .from('usuario_permissoes')
        .delete()
        .eq('usuario_id', usuario_id)
        .eq('permissao_id', permissao_id);
      if (error) throw error;
    },

    // 2. CORPO CLÍNICO (MÉDICOS E ESPECIALIDADES)
    async listEspecialidades(): Promise<Especialidade[]> {
      const { data, error } = await client
        .from('especialidades')
        .select('*')
        .eq('ativo', true)
        .order('nome', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Especialidade[];
    },

    async createEspecialidade(input: EspecialidadeInput): Promise<Especialidade> {
      const nome = input.nome.trim();
      if (!nome) throw new Error('O nome da especialidade é obrigatório.');
      const { data, error } = await client
        .from('especialidades')
        .insert({ nome, codigo_cbo: nullableString(input.codigo_cbo), ativo: true })
        .select('*')
        .single();
      if (error) throw error;
      return data as Especialidade;
    },

    async deleteEspecialidade(id: number): Promise<void> {
      const { error } = await client.from('especialidades').update({ ativo: false }).eq('id', id);
      if (error) throw error;
    },

    async listMedicos(): Promise<MedicoCompleto[]> {
      const { data, error } = await client
        .from('medicos')
        .select(
          '*, usuarios(id, nome, email, ativo), medico_especialidades(especialidade_id, rqe, especialidades(*))'
        )
        .eq('ativo', true)
        .order('id', { ascending: true });
      if (error) throw error;
      return ((data ?? []) as Array<Record<string, unknown>>).map(mapSupabaseMedico);
    },

    async createMedico(input: MedicoInput): Promise<Medico> {
      const crm = input.crm.trim();
      const uf_crm = input.uf_crm.trim().toUpperCase();
      if (!input.usuario_id || !crm || uf_crm.length !== 2) {
        throw new Error('Usuário, CRM e UF do CRM (2 letras) são obrigatórios.');
      }
      const { data, error } = await client
        .from('medicos')
        .insert({
          usuario_id: input.usuario_id,
          crm,
          uf_crm,
          telefone_consultorio: nullableString(input.telefone_consultorio),
          ativo: true,
        })
        .select('*')
        .single();
      if (error) throw error;
      return data as Medico;
    },

    async deleteMedico(id: number): Promise<void> {
      const { error } = await client.from('medicos').update({ ativo: false }).eq('id', id);
      if (error) throw error;
    },

    async addMedicoEspecialidade(
      medico_id: number,
      especialidade_id: number,
      rqe?: string | null
    ): Promise<void> {
      const { error } = await client
        .from('medico_especialidades')
        .insert({ medico_id, especialidade_id, rqe: nullableString(rqe) });
      if (error) throw error;
    },

    async removeMedicoEspecialidade(medico_id: number, especialidade_id: number): Promise<void> {
      const { error } = await client
        .from('medico_especialidades')
        .delete()
        .eq('medico_id', medico_id)
        .eq('especialidade_id', especialidade_id);
      if (error) throw error;
    },

    // 3. PACIENTES, ALERGIAS E PRONTUÁRIOS (1:1)
    async listPacientes(): Promise<Paciente[]> {
      const { data, error } = await client
        .from('pacientes')
        .select('*')
        .eq('ativo', true)
        .order('nome', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Paciente[];
    },

    async getPaciente(id: number): Promise<Paciente | null> {
      const { data, error } = await client
        .from('pacientes')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return (data as Paciente | null) ?? null;
    },

    async createPaciente(input: PacienteInput): Promise<Paciente> {
      const payload = sanitizeAndValidatePaciente(input);
      const { data, error } = await client
        .from('pacientes')
        .insert({ ...payload, ativo: true })
        .select('*')
        .single();
      if (error) throw error;
      return data as Paciente;
    },

    async updatePaciente(id: number, input: PacienteInput): Promise<Paciente> {
      const payload = sanitizeAndValidatePaciente(input);
      const { data, error } = await client
        .from('pacientes')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw error;
      return data as Paciente;
    },

    async deletePaciente(id: number): Promise<void> {
      // Soft delete: oculta das buscas de pacientes, preservando registros vinculados
      const { error } = await client.from('pacientes').update({ ativo: false }).eq('id', id);
      if (error) throw error;
    },

    async listAlergiasPaciente(paciente_id: number): Promise<PacienteAlergia[]> {
      const { data, error } = await client
        .from('paciente_alergias')
        .select('*')
        .eq('paciente_id', paciente_id)
        .order('id', { ascending: true });
      if (error) throw error;
      return (data ?? []) as PacienteAlergia[];
    },

    async createAlergiaPaciente(input: PacienteAlergiaInput): Promise<PacienteAlergia> {
      const substancia = input.substancia.trim();
      if (!substancia) throw new Error('Informe a substância alergênica.');
      const { data, error } = await client
        .from('paciente_alergias')
        .insert({
          paciente_id: input.paciente_id,
          substancia,
          reacao: nullableString(input.reacao),
          gravidade: input.gravidade ?? 'moderada',
        })
        .select('*')
        .single();
      if (error) throw error;
      return data as PacienteAlergia;
    },

    async deleteAlergiaPaciente(id: number): Promise<void> {
      const { error } = await client.from('paciente_alergias').delete().eq('id', id);
      if (error) throw error;
    },

    async getProntuarioByPaciente(paciente_id: number): Promise<Prontuario | null> {
      const { data, error } = await client
        .from('prontuarios')
        .select('*')
        .eq('paciente_id', paciente_id)
        .maybeSingle();
      if (error) throw error;
      return (data as Prontuario | null) ?? null;
    },

    async listProntuarios(): Promise<Array<Prontuario & { paciente?: Paciente }>> {
      const { data, error } = await client
        .from('prontuarios')
        .select('*, pacientes(*)')
        .order('atualizado_em', { ascending: false });
      if (error) throw error;
      return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
        id: row.id as number,
        paciente_id: row.paciente_id as number,
        historico_familiar: (row.historico_familiar as string | null) ?? null,
        doencas_cronicas: (row.doencas_cronicas as string | null) ?? null,
        observacoes_gerais: (row.observacoes_gerais as string | null) ?? null,
        criado_em: row.criado_em as string,
        atualizado_em: row.atualizado_em as string,
        paciente: (row.pacientes as Paciente | undefined) ?? undefined,
      }));
    },

    async upsertProntuario(input: ProntuarioInput): Promise<Prontuario> {
      const existing = await this.getProntuarioByPaciente(input.paciente_id);
      const payload = {
        historico_familiar: nullableString(input.historico_familiar),
        doencas_cronicas: nullableString(input.doencas_cronicas),
        observacoes_gerais: nullableString(input.observacoes_gerais),
      };
      if (existing) {
        const { data, error } = await client
          .from('prontuarios')
          .update({ ...payload, atualizado_em: new Date().toISOString() })
          .eq('id', existing.id)
          .select('*')
          .single();
        if (error) throw error;
        return data as Prontuario;
      }
      const { data, error } = await client
        .from('prontuarios')
        .insert({ paciente_id: input.paciente_id, ...payload })
        .select('*')
        .single();
      if (error) throw error;
      return data as Prontuario;
    },

    // 4. AGENDAMENTOS, CONSULTAS, EXAMES E PRESCRIÇÕES
    async listAgendamentos(): Promise<AgendamentoCompleto[]> {
      const { data, error } = await client
        .from('agendamentos')
        .select(
          '*, pacientes(id, nome, cpf, telefone), medicos(*, usuarios(id, nome, email, ativo), medico_especialidades(especialidade_id, rqe, especialidades(*)))'
        )
        .order('data_hora', { ascending: false });
      if (error) throw error;
      return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
        id: row.id as number,
        paciente_id: row.paciente_id as number,
        medico_id: row.medico_id as number,
        data_hora: row.data_hora as string,
        status: row.status as StatusAgendamento,
        observacoes: (row.observacoes as string | null) ?? null,
        criado_em: row.criado_em as string,
        paciente:
          (row.pacientes as Pick<Paciente, 'id' | 'nome' | 'cpf' | 'telefone'> | null) ?? undefined,
        medico: row.medicos
          ? mapSupabaseMedico(row.medicos as Record<string, unknown>)
          : undefined,
      }));
    },

    async createAgendamento(input: AgendamentoInput): Promise<Agendamento> {
      if (!input.paciente_id || !input.medico_id || !input.data_hora) {
        throw new Error('Paciente, médico e data/hora são obrigatórios.');
      }
      const { data, error } = await client
        .from('agendamentos')
        .insert({
          paciente_id: input.paciente_id,
          medico_id: input.medico_id,
          data_hora: new Date(input.data_hora).toISOString(),
          status: input.status ?? 'agendado',
          observacoes: nullableString(input.observacoes),
        })
        .select('*')
        .single();
      if (error) throw error;
      return data as Agendamento;
    },

    async updateAgendamentoStatus(id: number, status: StatusAgendamento): Promise<void> {
      const { error } = await client.from('agendamentos').update({ status }).eq('id', id);
      if (error) throw error;
    },

    async deleteAgendamento(id: number): Promise<void> {
      const { error } = await client.from('agendamentos').delete().eq('id', id);
      if (error) throw error;
    },

    async listConsultas(prontuario_id?: number): Promise<ConsultaCompleta[]> {
      let query = client
        .from('consultas')
        .select(
          '*, prontuarios(*, pacientes(id, nome, cpf, tipo_sanguineo)), medicos(*, usuarios(id, nome, email, ativo), medico_especialidades(especialidade_id, rqe, especialidades(*))), consulta_exames(*, exames(*)), prescricoes(*)'
        )
        .order('data_atendimento', { ascending: false });

      if (prontuario_id) {
        query = query.eq('prontuario_id', prontuario_id);
      }

      const { data, error } = await query;
      if (error) throw error;

      return ((data ?? []) as Array<Record<string, unknown>>).map((row) => {
        const prontRaw = row.prontuarios as Record<string, unknown> | null;
        const ceRaw = (row.consulta_exames as Array<Record<string, unknown>> | undefined) ?? [];
        const prescRaw = (row.prescricoes as Prescricao[] | undefined) ?? [];

        return {
          id: row.id as number,
          prontuario_id: row.prontuario_id as number,
          medico_id: row.medico_id as number,
          agendamento_id: (row.agendamento_id as number | null) ?? null,
          data_atendimento: row.data_atendimento as string,
          pressao_sistolica: (row.pressao_sistolica as number | null) ?? null,
          pressao_diastolica: (row.pressao_diastolica as number | null) ?? null,
          frequencia_cardiaca: (row.frequencia_cardiaca as number | null) ?? null,
          temperatura_c:
            row.temperatura_c !== null && row.temperatura_c !== undefined
              ? Number(row.temperatura_c)
              : null,
          saturacao_o2: (row.saturacao_o2 as number | null) ?? null,
          peso_kg:
            row.peso_kg !== null && row.peso_kg !== undefined ? Number(row.peso_kg) : null,
          queixa_principal: row.queixa_principal as string,
          anamnese: (row.anamnese as string | null) ?? null,
          diagnostico: (row.diagnostico as string | null) ?? null,
          cid10: (row.cid10 as string | null) ?? null,
          conduta: (row.conduta as string | null) ?? null,
          prontuario: prontRaw
            ? {
                id: prontRaw.id as number,
                paciente_id: prontRaw.paciente_id as number,
                historico_familiar: (prontRaw.historico_familiar as string | null) ?? null,
                doencas_cronicas: (prontRaw.doencas_cronicas as string | null) ?? null,
                observacoes_gerais: (prontRaw.observacoes_gerais as string | null) ?? null,
                criado_em: prontRaw.criado_em as string,
                atualizado_em: prontRaw.atualizado_em as string,
                paciente:
                  (prontRaw.pacientes as Pick<
                    Paciente,
                    'id' | 'nome' | 'cpf' | 'tipo_sanguineo'
                  > | null) ?? undefined,
              }
            : undefined,
          medico: row.medicos
            ? mapSupabaseMedico(row.medicos as Record<string, unknown>)
            : undefined,
          exames: ceRaw.map((ce) => ({
            id: ce.id as number,
            consulta_id: ce.consulta_id as number,
            exame_id: ce.exame_id as number,
            data_solicitacao: ce.data_solicitacao as string,
            data_resultado: (ce.data_resultado as string | null) ?? null,
            status: ce.status as StatusConsultaExame,
            resultado: (ce.resultado as string | null) ?? null,
            arquivo_url: (ce.arquivo_url as string | null) ?? null,
            exame: (ce.exames as Exame | null) ?? undefined,
          })),
          prescricoes: prescRaw,
        };
      });
    },

    async createConsulta(input: ConsultaInput): Promise<Consulta> {
      const payload = sanitizeAndValidateConsulta(input);
      const { data, error } = await client
        .from('consultas')
        .insert(payload)
        .select('*')
        .single();
      if (error) throw error;

      if (payload.agendamento_id) {
        await client
          .from('agendamentos')
          .update({ status: 'realizado' })
          .eq('id', payload.agendamento_id);
      }
      return data as Consulta;
    },

    async listExamesCatalogo(): Promise<Exame[]> {
      const { data, error } = await client
        .from('exames')
        .select('*')
        .eq('ativo', true)
        .order('nome', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Exame[];
    },

    async createExameCatalogo(input: ExameInput): Promise<Exame> {
      const nome = input.nome.trim();
      if (!nome) throw new Error('O nome do exame é obrigatório.');
      const { data, error } = await client
        .from('exames')
        .insert({
          nome,
          codigo_tuss: nullableUpper(input.codigo_tuss),
          descricao: nullableString(input.descricao),
          ativo: true,
        })
        .select('*')
        .single();
      if (error) throw error;
      return data as Exame;
    },

    async deleteExameCatalogo(id: number): Promise<void> {
      const { error } = await client.from('exames').update({ ativo: false }).eq('id', id);
      if (error) throw error;
    },

    async solicitarConsultaExame(input: ConsultaExameInput): Promise<ConsultaExame> {
      if (!input.consulta_id || !input.exame_id) {
        throw new Error('Consulta e tipo de exame são obrigatórios.');
      }
      const { data, error } = await client
        .from('consulta_exames')
        .insert({
          consulta_id: input.consulta_id,
          exame_id: input.exame_id,
          status: input.status ?? 'solicitado',
          data_resultado: nullableString(input.data_resultado),
          resultado: nullableString(input.resultado),
          arquivo_url: nullableString(input.arquivo_url),
        })
        .select('*')
        .single();
      if (error) throw error;
      return data as ConsultaExame;
    },

    async atualizarConsultaExame(
      id: number,
      patch: { status: StatusConsultaExame; resultado?: string | null; arquivo_url?: string | null }
    ): Promise<void> {
      const updatePayload: Record<string, unknown> = { status: patch.status };
      if (patch.resultado !== undefined) {
        updatePayload.resultado = nullableString(patch.resultado);
      }
      if (patch.arquivo_url !== undefined) {
        updatePayload.arquivo_url = nullableString(patch.arquivo_url);
      }
      if (patch.status === 'realizado') {
        updatePayload.data_resultado = new Date().toISOString();
      }
      const { error } = await client
        .from('consulta_exames')
        .update(updatePayload)
        .eq('id', id);
      if (error) throw error;
    },

    async createPrescricao(input: PrescricaoInput): Promise<Prescricao> {
      const payload = sanitizeAndValidatePrescricao(input);
      const { data, error } = await client
        .from('prescricoes')
        .insert(payload)
        .select('*')
        .single();
      if (error) throw error;
      return data as Prescricao;
    },

    async deletePrescricao(id: number): Promise<void> {
      const { error } = await client.from('prescricoes').delete().eq('id', id);
      if (error) throw error;
    },
  };
}

export const hospitalApi: HospitalApi =
  useSupabaseBackend && supabase
    ? createSupabaseHospitalApi(supabase)
    : localHospitalApi;
