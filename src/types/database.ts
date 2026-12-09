// ============================================================================
// Tipagens fiéis ao modelo SQL PostgreSQL / Supabase (1FN, 2FN, 3FN)
// ============================================================================

export type Sexo = 'M' | 'F' | 'O';

export type TipoSanguineo =
  | 'A+'
  | 'A-'
  | 'B+'
  | 'B-'
  | 'AB+'
  | 'AB-'
  | 'O+'
  | 'O-';

export type GravidadeAlergia = 'leve' | 'moderada' | 'grave';

export type StatusAgendamento =
  | 'agendado'
  | 'confirmado'
  | 'cancelado'
  | 'realizado'
  | 'faltou';

export type StatusConsultaExame =
  | 'solicitado'
  | 'coletado'
  | 'realizado'
  | 'cancelado';

// 1. CONTROLE DE ACESSO E USUÁRIOS
export interface Permissao {
  id: number;
  nome: string;
  descricao: string | null;
}

export interface PermissaoInput {
  nome: string;
  descricao?: string | null;
}

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  senha_hash?: string;
  ativo: boolean;
  criado_em: string;
}

export interface UsuarioInput {
  nome: string;
  email: string;
  senha?: string;
  senha_hash?: string;
  ativo?: boolean;
}

export interface UsuarioPermissao {
  usuario_id: number;
  permissao_id: number;
  concedida_em: string;
}

export interface UsuarioComPermissoes extends Usuario {
  permissoes: Permissao[];
}

// 2. CORPO CLÍNICO (MÉDICOS E ESPECIALIDADES)
export interface Especialidade {
  id: number;
  nome: string;
  codigo_cbo: string | null;
  ativo?: boolean;
}

export interface EspecialidadeInput {
  nome: string;
  codigo_cbo?: string | null;
}

export interface Medico {
  id: number;
  usuario_id: number;
  crm: string;
  uf_crm: string;
  telefone_consultorio: string | null;
  ativo?: boolean;
}

export interface MedicoInput {
  usuario_id: number;
  crm: string;
  uf_crm: string;
  telefone_consultorio?: string | null;
}

export interface MedicoEspecialidade {
  medico_id: number;
  especialidade_id: number;
  rqe: string | null;
}

export interface MedicoEspecialidadeDetalhe {
  especialidade_id: number;
  rqe: string | null;
  especialidade?: Especialidade;
}

export interface MedicoCompleto extends Medico {
  usuario?: Pick<Usuario, 'id' | 'nome' | 'email' | 'ativo'>;
  especialidades: MedicoEspecialidadeDetalhe[];
}

// 3. PACIENTES E PRONTUÁRIOS
export interface Paciente {
  id: number;
  nome: string;
  cpf: string;
  data_nascimento: string;
  sexo: Sexo;
  tipo_sanguineo: TipoSanguineo | null;
  telefone: string;
  email: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  cep: string | null;
  ativo?: boolean;
  criado_em: string;
}

export interface PacienteInput {
  nome: string;
  cpf: string;
  data_nascimento: string;
  sexo: Sexo;
  tipo_sanguineo?: TipoSanguineo | '' | null;
  telefone: string;
  email?: string | null;
  logradouro?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  uf?: string | null;
  cep?: string | null;
}

export interface PacienteAlergia {
  id: number;
  paciente_id: number;
  substancia: string;
  reacao: string | null;
  gravidade: GravidadeAlergia;
}

export interface PacienteAlergiaInput {
  paciente_id: number;
  substancia: string;
  reacao?: string | null;
  gravidade?: GravidadeAlergia;
}

export interface Prontuario {
  id: number;
  paciente_id: number;
  historico_familiar: string | null;
  doencas_cronicas: string | null;
  observacoes_gerais: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface ProntuarioInput {
  paciente_id: number;
  historico_familiar?: string | null;
  doencas_cronicas?: string | null;
  observacoes_gerais?: string | null;
}

// 4. FLUXO DE ATENDIMENTO (AGENDAMENTOS, CONSULTAS, EXAMES E PRESCRIÇÕES)
export interface Agendamento {
  id: number;
  paciente_id: number;
  medico_id: number;
  data_hora: string;
  status: StatusAgendamento;
  observacoes: string | null;
  criado_em: string;
}

export interface AgendamentoInput {
  paciente_id: number;
  medico_id: number;
  data_hora: string;
  status?: StatusAgendamento;
  observacoes?: string | null;
}

export interface AgendamentoCompleto extends Agendamento {
  paciente?: Pick<Paciente, 'id' | 'nome' | 'cpf' | 'telefone'>;
  medico?: MedicoCompleto;
}

export interface Consulta {
  id: number;
  prontuario_id: number;
  medico_id: number;
  agendamento_id: number | null;
  data_atendimento: string;
  pressao_sistolica: number | null;
  pressao_diastolica: number | null;
  frequencia_cardiaca: number | null;
  temperatura_c: number | null;
  saturacao_o2: number | null;
  peso_kg: number | null;
  queixa_principal: string;
  anamnese: string | null;
  diagnostico: string | null;
  cid10: string | null;
  conduta: string | null;
}

export interface ConsultaInput {
  prontuario_id: number;
  medico_id: number;
  agendamento_id?: number | null;
  data_atendimento?: string;
  pressao_sistolica?: number | null;
  pressao_diastolica?: number | null;
  frequencia_cardiaca?: number | null;
  temperatura_c?: number | null;
  saturacao_o2?: number | null;
  peso_kg?: number | null;
  queixa_principal: string;
  anamnese?: string | null;
  diagnostico?: string | null;
  cid10?: string | null;
  conduta?: string | null;
}

export interface Exame {
  id: number;
  nome: string;
  codigo_tuss: string | null;
  descricao: string | null;
  ativo?: boolean;
}

export interface ExameInput {
  nome: string;
  codigo_tuss?: string | null;
  descricao?: string | null;
}

export interface ConsultaExame {
  id: number;
  consulta_id: number;
  exame_id: number;
  data_solicitacao: string;
  data_resultado: string | null;
  status: StatusConsultaExame;
  resultado: string | null;
  arquivo_url: string | null;
}

export interface ConsultaExameInput {
  consulta_id: number;
  exame_id: number;
  status?: StatusConsultaExame;
  data_resultado?: string | null;
  resultado?: string | null;
  arquivo_url?: string | null;
}

export interface ConsultaExameCompleto extends ConsultaExame {
  exame?: Exame;
}

export interface Prescricao {
  id: number;
  consulta_id: number;
  medicamento: string;
  dosagem: string;
  via_administracao: string;
  posologia: string;
  duracao_dias: number | null;
  observacoes: string | null;
}

export interface PrescricaoInput {
  consulta_id: number;
  medicamento: string;
  dosagem: string;
  via_administracao: string;
  posologia: string;
  duracao_dias?: number | null;
  observacoes?: string | null;
}

export interface ConsultaCompleta extends Consulta {
  prontuario?: Prontuario & {
    paciente?: Pick<Paciente, 'id' | 'nome' | 'cpf' | 'tipo_sanguineo'>;
  };
  medico?: MedicoCompleto;
  exames: ConsultaExameCompleto[];
  prescricoes: Prescricao[];
}

export interface DashboardResumo {
  totalPacientes: number;
  totalMedicos: number;
  totalAgendamentosHoje: number;
  agendamentosPendentes: number;
  totalConsultas: number;
  examesPendentes: number;
}
