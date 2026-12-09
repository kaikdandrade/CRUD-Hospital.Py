import type {
  ConsultaInput,
  PacienteInput,
  PrescricaoInput,
  Sexo,
  TipoSanguineo,
} from '../types/database';

export const TIPOS_SANGUINEOS: TipoSanguineo[] = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
];

export const SEXOS_VALIDOS: Sexo[] = ['M', 'F', 'O'];

export const UFS_BRASIL = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export function sanitizeDigits(value: string | null | undefined): string {
  if (!value) return '';
  return value.replace(/\D/g, '');
}

export function nullableString(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function nullableUpper(value: string | null | undefined): string | null {
  const str = nullableString(value);
  return str ? str.toUpperCase() : null;
}

export function formatCpf(cpf: string | null | undefined): string {
  const digits = sanitizeDigits(cpf);
  if (digits.length !== 11) return cpf ?? '';
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

export function formatCep(cep: string | null | undefined): string {
  const digits = sanitizeDigits(cep);
  if (digits.length !== 8) return cep ?? '';
  return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
}

export function sanitizeAndValidatePaciente(input: PacienteInput) {
  const nome = input.nome.trim();
  if (!nome) {
    throw new Error('O nome do paciente é obrigatório.');
  }

  const cpf = sanitizeDigits(input.cpf);
  if (cpf.length !== 11) {
    throw new Error('O CPF deve conter exatamente 11 dígitos numéricos.');
  }

  if (!input.data_nascimento) {
    throw new Error('A data de nascimento é obrigatória.');
  }

  if (!SEXOS_VALIDOS.includes(input.sexo)) {
    throw new Error("O sexo deve ser 'M', 'F' ou 'O'.");
  }

  const tipoRaw = nullableString(input.tipo_sanguineo ?? null) as TipoSanguineo | null;
  if (tipoRaw !== null && !TIPOS_SANGUINEOS.includes(tipoRaw)) {
    throw new Error('Tipo sanguíneo inválido para o modelo do banco de dados.');
  }

  const telefone = input.telefone.trim();
  if (!telefone) {
    throw new Error('O telefone do paciente é obrigatório.');
  }

  const cepDigits = sanitizeDigits(input.cep);
  if (cepDigits.length > 0 && cepDigits.length !== 8) {
    throw new Error('O CEP deve conter 8 dígitos numéricos quando informado.');
  }

  const uf = nullableUpper(input.uf);
  if (uf !== null && uf.length !== 2) {
    throw new Error('A UF deve conter exatamente 2 caracteres.');
  }

  return {
    nome,
    cpf,
    data_nascimento: input.data_nascimento,
    sexo: input.sexo,
    tipo_sanguineo: tipoRaw,
    telefone,
    email: nullableString(input.email),
    logradouro: nullableString(input.logradouro),
    numero: nullableString(input.numero),
    complemento: nullableString(input.complemento),
    bairro: nullableString(input.bairro),
    cidade: nullableString(input.cidade),
    uf,
    cep: cepDigits.length === 8 ? cepDigits : null,
  };
}

export function sanitizeAndValidateConsulta(input: ConsultaInput) {
  const queixa = input.queixa_principal.trim();
  if (!queixa) {
    throw new Error('A queixa principal da consulta é obrigatória.');
  }

  if (!input.prontuario_id || !input.medico_id) {
    throw new Error('Prontuário e médico são obrigatórios para registrar a consulta.');
  }

  const checkPositive = (val: number | null | undefined, label: string) => {
    if (val !== null && val !== undefined) {
      if (Number.isNaN(val) || val <= 0) {
        throw new Error(`${label} deve ser maior que zero.`);
      }
      return val;
    }
    return null;
  };

  const pressao_sistolica = checkPositive(input.pressao_sistolica, 'Pressão sistólica');
  const pressao_diastolica = checkPositive(input.pressao_diastolica, 'Pressão diastólica');
  const frequencia_cardiaca = checkPositive(input.frequencia_cardiaca, 'Frequência cardíaca');
  const peso_kg = checkPositive(input.peso_kg, 'Peso (kg)');

  let saturacao_o2: number | null = null;
  if (input.saturacao_o2 !== null && input.saturacao_o2 !== undefined) {
    if (Number.isNaN(input.saturacao_o2) || input.saturacao_o2 < 0 || input.saturacao_o2 > 100) {
      throw new Error('A saturação de O₂ deve estar entre 0 e 100%.');
    }
    saturacao_o2 = input.saturacao_o2;
  }

  const temperatura_c =
    input.temperatura_c !== null && input.temperatura_c !== undefined && !Number.isNaN(input.temperatura_c)
      ? input.temperatura_c
      : null;

  return {
    prontuario_id: input.prontuario_id,
    medico_id: input.medico_id,
    agendamento_id: input.agendamento_id ?? null,
    ...(input.data_atendimento ? { data_atendimento: input.data_atendimento } : {}),
    pressao_sistolica,
    pressao_diastolica,
    frequencia_cardiaca,
    temperatura_c,
    saturacao_o2,
    peso_kg,
    queixa_principal: queixa,
    anamnese: nullableString(input.anamnese),
    diagnostico: nullableString(input.diagnostico),
    cid10: nullableUpper(input.cid10),
    conduta: nullableString(input.conduta),
  };
}

export function sanitizeAndValidatePrescricao(input: PrescricaoInput) {
  const medicamento = input.medicamento.trim();
  const dosagem = input.dosagem.trim();
  const via_administracao = input.via_administracao.trim();
  const posologia = input.posologia.trim();

  if (!medicamento || !dosagem || !via_administracao || !posologia) {
    throw new Error('Medicamento, dosagem, via de administração e posologia são obrigatórios.');
  }

  let duracao_dias: number | null = null;
  if (input.duracao_dias !== null && input.duracao_dias !== undefined) {
    if (Number.isNaN(input.duracao_dias) || input.duracao_dias <= 0) {
      throw new Error('A duração em dias da prescrição deve ser maior que zero.');
    }
    duracao_dias = input.duracao_dias;
  }

  return {
    consulta_id: input.consulta_id,
    medicamento,
    dosagem,
    via_administracao,
    posologia,
    duracao_dias,
    observacoes: nullableString(input.observacoes),
  };
}

export async function hashSenha(senha: string): Promise<string> {
  const clean = senha.trim();
  if (!clean) {
    throw new Error('A senha é obrigatória.');
  }
  if (typeof globalThis.crypto?.subtle !== 'undefined') {
    const encoded = new TextEncoder().encode(clean);
    const buffer = await globalThis.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback determinístico caso WebCrypto não esteja disponível no ambiente
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash << 5) - hash + clean.charCodeAt(i);
    hash |= 0;
  }
  return `sha256_fallback_${Math.abs(hash).toString(16)}`;
}

export function translateDatabaseError(err: unknown): string {
  if (!err) return 'Não foi possível concluir a operação. Tente novamente.';
  if (typeof err === 'string') return err;

  const errorObj = err as { code?: string; message?: string; details?: string };
  const code = errorObj.code ?? '';
  const msg = `${errorObj.message ?? ''} ${errorObj.details ?? ''}`.toLowerCase();

  if (code === '42501' || msg.includes('permission denied')) {
    return 'Acesso não autorizado. Faça login com uma conta válida da equipe ou verifique suas permissões com o administrador.';
  }

  if (code === '23505' || msg.includes('duplicate key') || msg.includes('unique')) {
    if (msg.includes('uq_medico_crm_uf')) {
      return 'Já existe um médico cadastrado com este número de CRM e estado.';
    }
    if (msg.includes('medicos_usuario_id_key')) {
      return 'Este profissional já possui um cadastro médico vinculado.';
    }
    if (msg.includes('pacientes_cpf_key') || msg.includes('cpf')) {
      return 'Já existe um paciente cadastrado com este CPF.';
    }
    if (msg.includes('uq_paciente_substancia')) {
      return 'Esta substância já está registrada nas alergias deste paciente.';
    }
    if (msg.includes('prontuarios_paciente_id_key')) {
      return 'Este paciente já possui um prontuário aberto.';
    }
    if (msg.includes('uq_medico_horario')) {
      return 'Este médico já possui um atendimento agendado exatamente neste horário.';
    }
    if (msg.includes('usuarios_email_key') || msg.includes('email')) {
      return 'Já existe um usuário cadastrado com este e-mail.';
    }
    if (msg.includes('exames_codigo_tuss_key') || msg.includes('codigo_tuss')) {
      return 'Já existe um exame cadastrado com este código.';
    }
    return 'Já existe um registro com esses mesmos dados no sistema.';
  }

  if (code === '23503' || msg.includes('foreign key') || msg.includes('restrict')) {
    return 'Não foi possível remover este item porque ele está vinculado a outros atendimentos.';
  }

  if (code === '23514' || msg.includes('check constraint')) {
    return 'Um ou mais valores informados estão fora do padrão esperado. Revise os campos.';
  }

  if (msg.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }

  return errorObj.message || 'Ocorreu um erro ao processar sua solicitação.';
}
