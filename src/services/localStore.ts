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
  MedicoEspecialidade,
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
  UsuarioPermissao,
} from '../types/database';
import {
  hashSenha,
  nullableString,
  nullableUpper,
  sanitizeAndValidateConsulta,
  sanitizeAndValidatePaciente,
  sanitizeAndValidatePrescricao,
} from '../utils/validators';

interface LocalDbState {
  permissoes: Permissao[];
  usuarios: Usuario[];
  usuario_permissoes: UsuarioPermissao[];
  especialidades: Especialidade[];
  medicos: Medico[];
  medico_especialidades: MedicoEspecialidade[];
  pacientes: Paciente[];
  paciente_alergias: PacienteAlergia[];
  prontuarios: Prontuario[];
  agendamentos: Agendamento[];
  consultas: Consulta[];
  exames: Exame[];
  consulta_exames: ConsultaExame[];
  prescricoes: Prescricao[];
}

const STORAGE_KEY = 'dev_hospital_homologacao_db_v1';

function createInitialSeed(): LocalDbState {
  const now = new Date().toISOString();
  const todayBase = new Date();
  todayBase.setMinutes(0, 0, 0);
  const slot1 = new Date(todayBase.getTime() + 2 * 3600 * 1000).toISOString();
  const slot2 = new Date(todayBase.getTime() + 4 * 3600 * 1000).toISOString();

  return {
    permissoes: [
      { id: 1, nome: 'ADMIN', descricao: 'Acesso administrativo total ao sistema hospitalar' },
      { id: 2, nome: 'MEDICO', descricao: 'Acesso ao prontuário eletrônico, consultas, exames e prescrições' },
      { id: 3, nome: 'RECEPCAO', descricao: 'Cadastro de pacientes e gestão de agendamentos' },
    ],
    usuarios: [
      {
        id: 1,
        nome: 'Dra. Helena Vasconcelos',
        email: 'helena.vasconcelos@hospital.med.br',
        senha_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        ativo: true,
        criado_em: now,
      },
      {
        id: 2,
        nome: 'Dr. Marcos Aurélio Prado',
        email: 'marcos.prado@hospital.med.br',
        senha_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        ativo: true,
        criado_em: now,
      },
      {
        id: 3,
        nome: 'Carla Mendes (Recepção)',
        email: 'recepcao@hospital.med.br',
        senha_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        ativo: true,
        criado_em: now,
      },
    ],
    usuario_permissoes: [
      { usuario_id: 1, permissao_id: 1, concedida_em: now },
      { usuario_id: 1, permissao_id: 2, concedida_em: now },
      { usuario_id: 2, permissao_id: 2, concedida_em: now },
      { usuario_id: 3, permissao_id: 3, concedida_em: now },
    ],
    especialidades: [
      { id: 1, nome: 'Cardiologia', codigo_cbo: '225120', ativo: true },
      { id: 2, nome: 'Clínica Médica', codigo_cbo: '225125', ativo: true },
      { id: 3, nome: 'Ortopedia e Traumatologia', codigo_cbo: '225270', ativo: true },
    ],
    medicos: [
      {
        id: 1,
        usuario_id: 1,
        crm: '145890',
        uf_crm: 'SP',
        telefone_consultorio: '(11) 3288-4100',
        ativo: true,
      },
      {
        id: 2,
        usuario_id: 2,
        crm: '99812',
        uf_crm: 'RJ',
        telefone_consultorio: '(21) 2540-1900',
        ativo: true,
      },
    ],
    medico_especialidades: [
      { medico_id: 1, especialidade_id: 1, rqe: '58210' },
      { medico_id: 1, especialidade_id: 2, rqe: '54002' },
      { medico_id: 2, especialidade_id: 2, rqe: '33190' },
    ],
    pacientes: [
      {
        id: 1,
        nome: 'Carlos Eduardo Nascimento',
        cpf: '39182746509',
        data_nascimento: '1978-05-14',
        sexo: 'M',
        tipo_sanguineo: 'O+',
        telefone: '(11) 98812-3344',
        email: 'carlos.nascimento@email.com',
        logradouro: 'Av. Paulista',
        numero: '1578',
        complemento: 'Apto 42',
        bairro: 'Bela Vista',
        cidade: 'São Paulo',
        uf: 'SP',
        cep: '01310200',
        ativo: true,
        criado_em: now,
      },
      {
        id: 2,
        nome: 'Beatriz Ferreira Lima',
        cpf: '52819473610',
        data_nascimento: '1992-11-23',
        sexo: 'F',
        tipo_sanguineo: 'A-',
        telefone: '(11) 97741-9020',
        email: 'beatriz.lima@email.com',
        logradouro: 'Rua Oscar Freire',
        numero: '410',
        complemento: null,
        bairro: 'Jardins',
        cidade: 'São Paulo',
        uf: 'SP',
        cep: '01426000',
        ativo: true,
        criado_em: now,
      },
    ],
    paciente_alergias: [
      {
        id: 1,
        paciente_id: 1,
        substancia: 'Dipirona Sódica',
        reacao: 'Edema palpebral e urticária',
        gravidade: 'grave',
      },
      {
        id: 2,
        paciente_id: 2,
        substancia: 'Penicilina',
        reacao: 'Rash cutâneo',
        gravidade: 'moderada',
      },
    ],
    prontuarios: [
      {
        id: 1,
        paciente_id: 1,
        historico_familiar: 'Pai com histórico de hipertensão arterial sistêmica e coronariopatia.',
        doencas_cronicas: 'Hipertensão Arterial Sistêmica (HAS) estágio 1.',
        observacoes_gerais: 'Paciente pratica caminhada 3x por semana. Alérgico a Dipirona.',
        criado_em: now,
        atualizado_em: now,
      },
    ],
    agendamentos: [
      {
        id: 1,
        paciente_id: 1,
        medico_id: 1,
        data_hora: slot1,
        status: 'realizado',
        observacoes: 'Retorno cardiológico com aferição pressórica',
        criado_em: now,
      },
      {
        id: 2,
        paciente_id: 2,
        medico_id: 2,
        data_hora: slot2,
        status: 'confirmado',
        observacoes: 'Primeira consulta clínica geral',
        criado_em: now,
      },
    ],
    consultas: [
      {
        id: 1,
        prontuario_id: 1,
        medico_id: 1,
        agendamento_id: 1,
        data_atendimento: now,
        pressao_sistolica: 135,
        pressao_diastolica: 85,
        frequencia_cardiaca: 74,
        temperatura_c: 36.6,
        saturacao_o2: 98,
        peso_kg: 81.4,
        queixa_principal: 'Cefaleia occipital leve no final da tarde há 1 semana.',
        anamnese: 'Paciente relata adesão parcial ao anti-hipertensivo nos finais de semana.',
        diagnostico: 'Hipertensão essencial (primária) em ajuste terapêutico',
        cid10: 'I10',
        conduta: 'Ajuste posológico de Losartana, solicitação de exames laboratoriais e MAPA.',
      },
    ],
    exames: [
      { id: 1, nome: 'Hemograma Completo', codigo_tuss: '40304361', descricao: 'Contagem global de hemácias, leucócitos e plaquetas', ativo: true },
      { id: 2, nome: 'Eletrocardiograma de Repouso (ECG)', codigo_tuss: '40101010', descricao: 'ECG convencional de 12 derivações', ativo: true },
      { id: 3, nome: 'Glicemia de Jejum', codigo_tuss: '40302040', descricao: 'Dosagem sérica de glicose em jejum', ativo: true },
    ],
    consulta_exames: [
      {
        id: 1,
        consulta_id: 1,
        exame_id: 2,
        data_solicitacao: now,
        data_resultado: null,
        status: 'solicitado',
        resultado: null,
        arquivo_url: null,
      },
    ],
    prescricoes: [
      {
        id: 1,
        consulta_id: 1,
        medicamento: 'Losartana Potássica',
        dosagem: '50 mg',
        via_administracao: 'Via Oral',
        posologia: 'Tomar 1 comprimido a cada 12 horas',
        duracao_dias: 30,
        observacoes: 'Evitar uso de anti-inflamatórios não esteroides e Dipirona.',
      },
    ],
  };
}

function loadState(): LocalDbState {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      const raw = globalThis.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as LocalDbState;
      }
    }
  } catch {
    // ignore storage errors
  }
  return createInitialSeed();
}

let memoryState: LocalDbState = loadState();

function persist(state: LocalDbState) {
  memoryState = state;
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage errors
  }
}

export function resetLocalHomologacaoDb() {
  const seed = createInitialSeed();
  persist(seed);
}

function nextId<T extends { id: number }>(items: T[]): number {
  return items.length === 0 ? 1 : Math.max(...items.map((i) => i.id)) + 1;
}

function enrichMedico(m: Medico, db: LocalDbState): MedicoCompleto {
  const u = db.usuarios.find((usr) => usr.id === m.usuario_id);
  const especs = db.medico_especialidades
    .filter((me) => me.medico_id === m.id)
    .map((me) => ({
      especialidade_id: me.especialidade_id,
      rqe: me.rqe,
      especialidade: db.especialidades.find((e) => e.id === me.especialidade_id),
    }));
  return {
    ...m,
    usuario: u ? { id: u.id, nome: u.nome, email: u.email, ativo: u.ativo } : undefined,
    especialidades: especs,
  };
}

function enrichConsulta(c: Consulta, db: LocalDbState): ConsultaCompleta {
  const pront = db.prontuarios.find((p) => p.id === c.prontuario_id);
  const pac = pront ? db.pacientes.find((p) => p.id === pront.paciente_id) : undefined;
  const med = db.medicos.find((m) => m.id === c.medico_id);
  const exames = db.consulta_exames
    .filter((ce) => ce.consulta_id === c.id)
    .map((ce) => ({
      ...ce,
      exame: db.exames.find((e) => e.id === ce.exame_id),
    }));
  const prescricoes = db.prescricoes.filter((pr) => pr.consulta_id === c.id);

  return {
    ...c,
    prontuario: pront
      ? {
          ...pront,
          paciente: pac
            ? { id: pac.id, nome: pac.nome, cpf: pac.cpf, tipo_sanguineo: pac.tipo_sanguineo }
            : undefined,
        }
      : undefined,
    medico: med ? enrichMedico(med, db) : undefined,
    exames,
    prescricoes,
  };
}

export const localHospitalApi = {
  // Dashboard
  async getDashboardResumo(): Promise<DashboardResumo> {
    const db = memoryState;
    const todayStr = new Date().toISOString().slice(0, 10);
    return {
      totalPacientes: db.pacientes.filter((p) => p.ativo !== false).length,
      totalMedicos: db.medicos.filter((m) => m.ativo !== false).length,
      totalAgendamentosHoje: db.agendamentos.filter((a) => a.data_hora.slice(0, 10) === todayStr).length,
      agendamentosPendentes: db.agendamentos.filter(
        (a) => a.status === 'agendado' || a.status === 'confirmado'
      ).length,
      totalConsultas: db.consultas.length,
      examesPendentes: db.consulta_exames.filter(
        (ce) => ce.status === 'solicitado' || ce.status === 'coletado'
      ).length,
    };
  },

  // 1. Permissões & Usuários
  async listPermissoes(): Promise<Permissao[]> {
    return [...memoryState.permissoes].sort((a, b) => a.nome.localeCompare(b.nome));
  },

  async createPermissao(input: PermissaoInput): Promise<Permissao> {
    const nome = input.nome.trim().toUpperCase();
    if (!nome) throw new Error('O nome da permissão é obrigatório.');
    if (memoryState.permissoes.some((p) => p.nome.toLowerCase() === nome.toLowerCase())) {
      throw { code: '23505', message: 'duplicate key permissoes_nome_key' };
    }
    const created: Permissao = {
      id: nextId(memoryState.permissoes),
      nome,
      descricao: nullableString(input.descricao),
    };
    persist({ ...memoryState, permissoes: [...memoryState.permissoes, created] });
    return created;
  },

  async deletePermissao(id: number): Promise<void> {
    persist({
      ...memoryState,
      permissoes: memoryState.permissoes.filter((p) => p.id !== id),
      usuario_permissoes: memoryState.usuario_permissoes.filter((up) => up.permissao_id !== id),
    });
  },

  async listUsuarios(): Promise<UsuarioComPermissoes[]> {
    const db = memoryState;
    return db.usuarios.map((u) => ({
      ...u,
      permissoes: db.usuario_permissoes
        .filter((up) => up.usuario_id === u.id)
        .map((up) => db.permissoes.find((p) => p.id === up.permissao_id))
        .filter((p): p is Permissao => Boolean(p)),
    }));
  },

  async createUsuario(input: UsuarioInput): Promise<Usuario> {
    const nome = input.nome.trim();
    const email = input.email.trim().toLowerCase();
    if (!nome || !email) throw new Error('Nome e e-mail do usuário são obrigatórios.');
    if (memoryState.usuarios.some((u) => u.email.toLowerCase() === email)) {
      throw { code: '23505', message: 'duplicate key usuarios_email_key' };
    }
    const senha_hash = input.senha_hash ?? (await hashSenha(input.senha ?? ''));
    const created: Usuario = {
      id: nextId(memoryState.usuarios),
      nome,
      email,
      senha_hash,
      ativo: input.ativo ?? true,
      criado_em: new Date().toISOString(),
    };
    persist({ ...memoryState, usuarios: [...memoryState.usuarios, created] });
    return created;
  },

  async toggleUsuarioAtivo(id: number, ativo: boolean): Promise<void> {
    persist({
      ...memoryState,
      usuarios: memoryState.usuarios.map((u) => (u.id === id ? { ...u, ativo } : u)),
    });
  },

  async deleteUsuario(id: number): Promise<void> {
    // Soft delete: preserva vínculo histórico com médicos/consultas mantendo o registro inativo
    persist({
      ...memoryState,
      usuarios: memoryState.usuarios.map((u) => (u.id === id ? { ...u, ativo: false } : u)),
    });
  },

  async assignPermissaoUsuario(usuario_id: number, permissao_id: number): Promise<void> {
    if (
      memoryState.usuario_permissoes.some(
        (up) => up.usuario_id === usuario_id && up.permissao_id === permissao_id
      )
    ) {
      return;
    }
    persist({
      ...memoryState,
      usuario_permissoes: [
        ...memoryState.usuario_permissoes,
        { usuario_id, permissao_id, concedida_em: new Date().toISOString() },
      ],
    });
  },

  async revokePermissaoUsuario(usuario_id: number, permissao_id: number): Promise<void> {
    persist({
      ...memoryState,
      usuario_permissoes: memoryState.usuario_permissoes.filter(
        (up) => !(up.usuario_id === usuario_id && up.permissao_id === permissao_id)
      ),
    });
  },

  // 2. Especialidades & Médicos
  async listEspecialidades(): Promise<Especialidade[]> {
    return memoryState.especialidades
      .filter((e) => e.ativo !== false)
      .sort((a, b) => a.nome.localeCompare(b.nome));
  },

  async createEspecialidade(input: EspecialidadeInput): Promise<Especialidade> {
    const nome = input.nome.trim();
    if (!nome) throw new Error('O nome da especialidade é obrigatório.');
    if (memoryState.especialidades.some((e) => e.nome.toLowerCase() === nome.toLowerCase())) {
      throw { code: '23505', message: 'duplicate key especialidades_nome_key' };
    }
    const created: Especialidade = {
      id: nextId(memoryState.especialidades),
      nome,
      codigo_cbo: nullableString(input.codigo_cbo),
      ativo: true,
    };
    persist({ ...memoryState, especialidades: [...memoryState.especialidades, created] });
    return created;
  },

  async deleteEspecialidade(id: number): Promise<void> {
    persist({
      ...memoryState,
      especialidades: memoryState.especialidades.map((e) =>
        e.id === id ? { ...e, ativo: false } : e
      ),
    });
  },

  async listMedicos(): Promise<MedicoCompleto[]> {
    return memoryState.medicos
      .filter((m) => m.ativo !== false)
      .map((m) => enrichMedico(m, memoryState));
  },

  async createMedico(input: MedicoInput): Promise<Medico> {
    const crm = input.crm.trim();
    const uf_crm = input.uf_crm.trim().toUpperCase();
    if (!input.usuario_id || !crm || uf_crm.length !== 2) {
      throw new Error('Usuário, CRM e UF do CRM (2 letras) são obrigatórios.');
    }
    if (memoryState.medicos.some((m) => m.usuario_id === input.usuario_id)) {
      throw { code: '23505', message: 'duplicate key medicos_usuario_id_key' };
    }
    if (memoryState.medicos.some((m) => m.crm === crm && m.uf_crm === uf_crm)) {
      throw { code: '23505', message: 'duplicate key uq_medico_crm_uf' };
    }
    const created: Medico = {
      id: nextId(memoryState.medicos),
      usuario_id: input.usuario_id,
      crm,
      uf_crm,
      telefone_consultorio: nullableString(input.telefone_consultorio),
      ativo: true,
    };
    persist({ ...memoryState, medicos: [...memoryState.medicos, created] });
    return created;
  },

  async deleteMedico(id: number): Promise<void> {
    persist({
      ...memoryState,
      medicos: memoryState.medicos.map((m) => (m.id === id ? { ...m, ativo: false } : m)),
    });
  },

  async addMedicoEspecialidade(medico_id: number, especialidade_id: number, rqe?: string | null): Promise<void> {
    if (
      memoryState.medico_especialidades.some(
        (me) => me.medico_id === medico_id && me.especialidade_id === especialidade_id
      )
    ) {
      throw { code: '23505', message: 'duplicate key medico_especialidades_pkey' };
    }
    persist({
      ...memoryState,
      medico_especialidades: [
        ...memoryState.medico_especialidades,
        { medico_id, especialidade_id, rqe: nullableString(rqe) },
      ],
    });
  },

  async removeMedicoEspecialidade(medico_id: number, especialidade_id: number): Promise<void> {
    persist({
      ...memoryState,
      medico_especialidades: memoryState.medico_especialidades.filter(
        (me) => !(me.medico_id === medico_id && me.especialidade_id === especialidade_id)
      ),
    });
  },

  // 3. Pacientes, Alergias & Prontuários (1:1)
  async listPacientes(): Promise<Paciente[]> {
    return memoryState.pacientes
      .filter((p) => p.ativo !== false)
      .sort((a, b) => a.nome.localeCompare(b.nome));
  },

  async getPaciente(id: number): Promise<Paciente | null> {
    return memoryState.pacientes.find((p) => p.id === id) ?? null;
  },

  async createPaciente(input: PacienteInput): Promise<Paciente> {
    const clean = sanitizeAndValidatePaciente(input);
    if (memoryState.pacientes.some((p) => p.cpf === clean.cpf)) {
      throw { code: '23505', message: 'duplicate key pacientes_cpf_key' };
    }
    const created: Paciente = {
      id: nextId(memoryState.pacientes),
      ...clean,
      ativo: true,
      criado_em: new Date().toISOString(),
    };
    persist({ ...memoryState, pacientes: [...memoryState.pacientes, created] });
    return created;
  },

  async updatePaciente(id: number, input: PacienteInput): Promise<Paciente> {
    const clean = sanitizeAndValidatePaciente(input);
    if (memoryState.pacientes.some((p) => p.id !== id && p.cpf === clean.cpf)) {
      throw { code: '23505', message: 'duplicate key pacientes_cpf_key' };
    }
    let updatedItem: Paciente | null = null;
    const pacientes = memoryState.pacientes.map((p) => {
      if (p.id !== id) return p;
      updatedItem = { ...p, ...clean };
      return updatedItem;
    });
    if (!updatedItem) throw new Error('Paciente não encontrado.');
    persist({ ...memoryState, pacientes });
    return updatedItem;
  },

  async deletePaciente(id: number): Promise<void> {
    // Soft delete: oculta das buscas de pacientes, mas preserva histórico em prontuários, agendamentos e consultas
    persist({
      ...memoryState,
      pacientes: memoryState.pacientes.map((p) => (p.id === id ? { ...p, ativo: false } : p)),
    });
  },

  async listAlergiasPaciente(paciente_id: number): Promise<PacienteAlergia[]> {
    return memoryState.paciente_alergias.filter((a) => a.paciente_id === paciente_id);
  },

  async createAlergiaPaciente(input: PacienteAlergiaInput): Promise<PacienteAlergia> {
    const substancia = input.substancia.trim();
    if (!substancia) throw new Error('Informe a substância alergênica.');
    if (
      memoryState.paciente_alergias.some(
        (a) =>
          a.paciente_id === input.paciente_id &&
          a.substancia.toLowerCase() === substancia.toLowerCase()
      )
    ) {
      throw { code: '23505', message: 'duplicate key uq_paciente_substancia' };
    }
    const created: PacienteAlergia = {
      id: nextId(memoryState.paciente_alergias),
      paciente_id: input.paciente_id,
      substancia,
      reacao: nullableString(input.reacao),
      gravidade: input.gravidade ?? 'moderada',
    };
    persist({ ...memoryState, paciente_alergias: [...memoryState.paciente_alergias, created] });
    return created;
  },

  async deleteAlergiaPaciente(id: number): Promise<void> {
    persist({
      ...memoryState,
      paciente_alergias: memoryState.paciente_alergias.filter((a) => a.id !== id),
    });
  },

  async getProntuarioByPaciente(paciente_id: number): Promise<Prontuario | null> {
    return memoryState.prontuarios.find((p) => p.paciente_id === paciente_id) ?? null;
  },

  async listProntuarios(): Promise<Array<Prontuario & { paciente?: Paciente }>> {
    return memoryState.prontuarios.map((pr) => ({
      ...pr,
      paciente: memoryState.pacientes.find((p) => p.id === pr.paciente_id),
    }));
  },

  async upsertProntuario(input: ProntuarioInput): Promise<Prontuario> {
    const existing = memoryState.prontuarios.find((p) => p.paciente_id === input.paciente_id);
    const now = new Date().toISOString();
    if (existing) {
      const updated: Prontuario = {
        ...existing,
        historico_familiar: nullableString(input.historico_familiar),
        doencas_cronicas: nullableString(input.doencas_cronicas),
        observacoes_gerais: nullableString(input.observacoes_gerais),
        atualizado_em: now,
      };
      persist({
        ...memoryState,
        prontuarios: memoryState.prontuarios.map((p) => (p.id === existing.id ? updated : p)),
      });
      return updated;
    }
    const created: Prontuario = {
      id: nextId(memoryState.prontuarios),
      paciente_id: input.paciente_id,
      historico_familiar: nullableString(input.historico_familiar),
      doencas_cronicas: nullableString(input.doencas_cronicas),
      observacoes_gerais: nullableString(input.observacoes_gerais),
      criado_em: now,
      atualizado_em: now,
    };
    persist({ ...memoryState, prontuarios: [...memoryState.prontuarios, created] });
    return created;
  },

  // 4. Agendamentos, Consultas, Exames e Prescrições
  async listAgendamentos(): Promise<AgendamentoCompleto[]> {
    const db = memoryState;
    return [...db.agendamentos]
      .sort((a, b) => b.data_hora.localeCompare(a.data_hora))
      .map((ag) => {
        const pac = db.pacientes.find((p) => p.id === ag.paciente_id);
        const med = db.medicos.find((m) => m.id === ag.medico_id);
        return {
          ...ag,
          paciente: pac
            ? { id: pac.id, nome: pac.nome, cpf: pac.cpf, telefone: pac.telefone }
            : undefined,
          medico: med ? enrichMedico(med, db) : undefined,
        };
      });
  },

  async createAgendamento(input: AgendamentoInput): Promise<Agendamento> {
    if (!input.paciente_id || !input.medico_id || !input.data_hora) {
      throw new Error('Paciente, médico e data/hora são obrigatórios.');
    }
    const iso = new Date(input.data_hora).toISOString();
    if (
      memoryState.agendamentos.some(
        (a) => a.medico_id === input.medico_id && new Date(a.data_hora).toISOString() === iso
      )
    ) {
      throw { code: '23505', message: 'duplicate key uq_medico_horario' };
    }
    const created: Agendamento = {
      id: nextId(memoryState.agendamentos),
      paciente_id: input.paciente_id,
      medico_id: input.medico_id,
      data_hora: iso,
      status: input.status ?? 'agendado',
      observacoes: nullableString(input.observacoes),
      criado_em: new Date().toISOString(),
    };
    persist({ ...memoryState, agendamentos: [...memoryState.agendamentos, created] });
    return created;
  },

  async updateAgendamentoStatus(id: number, status: StatusAgendamento): Promise<void> {
    persist({
      ...memoryState,
      agendamentos: memoryState.agendamentos.map((a) => (a.id === id ? { ...a, status } : a)),
    });
  },

  async deleteAgendamento(id: number): Promise<void> {
    persist({
      ...memoryState,
      agendamentos: memoryState.agendamentos.filter((a) => a.id !== id),
      consultas: memoryState.consultas.map((c) =>
        c.agendamento_id === id ? { ...c, agendamento_id: null } : c
      ),
    });
  },

  async listConsultas(prontuario_id?: number): Promise<ConsultaCompleta[]> {
    const db = memoryState;
    const base = prontuario_id
      ? db.consultas.filter((c) => c.prontuario_id === prontuario_id)
      : db.consultas;
    return [...base]
      .sort((a, b) => b.data_atendimento.localeCompare(a.data_atendimento))
      .map((c) => enrichConsulta(c, db));
  },

  async createConsulta(input: ConsultaInput): Promise<Consulta> {
    const clean = sanitizeAndValidateConsulta(input);
    if (
      clean.agendamento_id &&
      memoryState.consultas.some((c) => c.agendamento_id === clean.agendamento_id)
    ) {
      throw { code: '23505', message: 'duplicate key consultas_agendamento_id_key' };
    }
    const created: Consulta = {
      id: nextId(memoryState.consultas),
      ...clean,
      data_atendimento: clean.data_atendimento ?? new Date().toISOString(),
    };
    const agendamentos = clean.agendamento_id
      ? memoryState.agendamentos.map((a) =>
          a.id === clean.agendamento_id ? { ...a, status: 'realizado' as const } : a
        )
      : memoryState.agendamentos;
    persist({
      ...memoryState,
      consultas: [...memoryState.consultas, created],
      agendamentos,
    });
    return created;
  },

  async listExamesCatalogo(): Promise<Exame[]> {
    return memoryState.exames
      .filter((e) => e.ativo !== false)
      .sort((a, b) => a.nome.localeCompare(b.nome));
  },

  async createExameCatalogo(input: ExameInput): Promise<Exame> {
    const nome = input.nome.trim();
    if (!nome) throw new Error('O nome do exame é obrigatório.');
    const codigo_tuss = nullableUpper(input.codigo_tuss);
    if (memoryState.exames.some((e) => e.nome.toLowerCase() === nome.toLowerCase())) {
      throw { code: '23505', message: 'duplicate key exames_nome_key' };
    }
    if (codigo_tuss && memoryState.exames.some((e) => e.codigo_tuss === codigo_tuss)) {
      throw { code: '23505', message: 'duplicate key exames_codigo_tuss_key' };
    }
    const created: Exame = {
      id: nextId(memoryState.exames),
      nome,
      codigo_tuss,
      descricao: nullableString(input.descricao),
      ativo: true,
    };
    persist({ ...memoryState, exames: [...memoryState.exames, created] });
    return created;
  },

  async deleteExameCatalogo(id: number): Promise<void> {
    persist({
      ...memoryState,
      exames: memoryState.exames.map((e) => (e.id === id ? { ...e, ativo: false } : e)),
    });
  },

  async solicitarConsultaExame(input: ConsultaExameInput): Promise<ConsultaExame> {
    if (!input.consulta_id || !input.exame_id) {
      throw new Error('Consulta e tipo de exame são obrigatórios.');
    }
    const created: ConsultaExame = {
      id: nextId(memoryState.consulta_exames),
      consulta_id: input.consulta_id,
      exame_id: input.exame_id,
      data_solicitacao: new Date().toISOString(),
      data_resultado: nullableString(input.data_resultado),
      status: input.status ?? 'solicitado',
      resultado: nullableString(input.resultado),
      arquivo_url: nullableString(input.arquivo_url),
    };
    persist({ ...memoryState, consulta_exames: [...memoryState.consulta_exames, created] });
    return created;
  },

  async atualizarConsultaExame(
    id: number,
    patch: { status: StatusConsultaExame; resultado?: string | null; arquivo_url?: string | null }
  ): Promise<void> {
    persist({
      ...memoryState,
      consulta_exames: memoryState.consulta_exames.map((ce) =>
        ce.id === id
          ? {
              ...ce,
              status: patch.status,
              resultado:
                patch.resultado !== undefined ? nullableString(patch.resultado) : ce.resultado,
              arquivo_url:
                patch.arquivo_url !== undefined ? nullableString(patch.arquivo_url) : ce.arquivo_url,
              data_resultado:
                patch.status === 'realizado'
                  ? ce.data_resultado ?? new Date().toISOString()
                  : ce.data_resultado,
            }
          : ce
      ),
    });
  },

  async createPrescricao(input: PrescricaoInput): Promise<Prescricao> {
    const clean = sanitizeAndValidatePrescricao(input);
    const created: Prescricao = {
      id: nextId(memoryState.prescricoes),
      ...clean,
    };
    persist({ ...memoryState, prescricoes: [...memoryState.prescricoes, created] });
    return created;
  },

  async deletePrescricao(id: number): Promise<void> {
    persist({
      ...memoryState,
      prescricoes: memoryState.prescricoes.filter((p) => p.id !== id),
    });
  },
};
