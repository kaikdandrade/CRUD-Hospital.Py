import { describe, expect, it } from 'vitest';
import {
  formatCep,
  formatCpf,
  hashSenha,
  sanitizeAndValidateConsulta,
  sanitizeAndValidatePaciente,
  sanitizeAndValidatePrescricao,
  translateDatabaseError,
} from '../utils/validators';

describe('Validações e Sanitização do Modelo SQL', () => {
  it('sanitiza CPF (CHAR(11)), CEP (CHAR(8)) e converte campos opcionais vazios para null', () => {
    const clean = sanitizeAndValidatePaciente({
      nome: '  João Pedro Souza  ',
      cpf: '123.456.789-01',
      data_nascimento: '1985-08-20',
      sexo: 'M',
      tipo_sanguineo: '',
      telefone: '(11) 98888-7777',
      email: '   ',
      cep: '01310-100',
      uf: 'sp',
    });

    expect(clean.nome).toBe('João Pedro Souza');
    expect(clean.cpf).toBe('12345678901');
    expect(clean.tipo_sanguineo).toBeNull();
    expect(clean.email).toBeNull();
    expect(clean.cep).toBe('01310100');
    expect(clean.uf).toBe('SP');
    expect(formatCpf(clean.cpf)).toBe('123.456.789-01');
    expect(formatCep(clean.cep)).toBe('01310-100');
  });

  it('rejeita CPF inválido ou tipo sanguíneo fora da restrição CHECK', () => {
    expect(() =>
      sanitizeAndValidatePaciente({
        nome: 'Teste',
        cpf: '12345',
        data_nascimento: '1990-01-01',
        sexo: 'F',
        telefone: '11999999999',
      })
    ).toThrow(/11 dígitos/);

    expect(() =>
      sanitizeAndValidatePaciente({
        nome: 'Teste',
        cpf: '12345678901',
        data_nascimento: '1990-01-01',
        sexo: 'F',
        // @ts-expect-error testando violação de domínio em runtime
        tipo_sanguineo: 'X+',
        telefone: '11999999999',
      })
    ).toThrow(/Tipo sanguíneo inválido/);
  });

  it('valida sinais vitais atomizados (CHECK > 0 e SpO2 entre 0 e 100) em consultas', () => {
    const ok = sanitizeAndValidateConsulta({
      prontuario_id: 1,
      medico_id: 1,
      pressao_sistolica: 120,
      pressao_diastolica: 80,
      frequencia_cardiaca: 70,
      saturacao_o2: 99,
      peso_kg: 72.5,
      queixa_principal: 'Dor torácica atípica',
      cid10: 'r07',
    });
    expect(ok.cid10).toBe('R07');
    expect(ok.saturacao_o2).toBe(99);

    expect(() =>
      sanitizeAndValidateConsulta({
        prontuario_id: 1,
        medico_id: 1,
        saturacao_o2: 105,
        queixa_principal: 'Falta de ar',
      })
    ).toThrow(/entre 0 e 100/);

    expect(() =>
      sanitizeAndValidateConsulta({
        prontuario_id: 1,
        medico_id: 1,
        pressao_sistolica: 0,
        queixa_principal: 'Tontura',
      })
    ).toThrow(/maior que zero/);
  });

  it('valida duração positiva em prescrições e gera hash de senha não plano', async () => {
    expect(() =>
      sanitizeAndValidatePrescricao({
        consulta_id: 1,
        medicamento: 'Dipirona',
        dosagem: '500mg',
        via_administracao: 'VO',
        posologia: '6/6h',
        duracao_dias: 0,
      })
    ).toThrow(/maior que zero/);

    const hash = await hashSenha('SenhaForte@2026');
    expect(hash).not.toBe('SenhaForte@2026');
    expect(hash.length).toBeGreaterThanOrEqual(16);
  });

  it('traduz erros do banco de dados para mensagens humanas e claras', () => {
    expect(
      translateDatabaseError({ code: '23505', message: 'duplicate key value violates unique constraint "uq_medico_horario"' })
    ).toContain('exatamente neste horário');

    expect(
      translateDatabaseError({ code: '23503', message: 'update or delete violates foreign key constraint' })
    ).toContain('vinculado a outros atendimentos');

    expect(
      translateDatabaseError({ code: '42501', message: 'permission denied for table pacientes' })
    ).toContain('Acesso não autorizado');
  });
});
