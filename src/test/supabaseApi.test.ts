import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseHospitalApi } from '../services/hospitalApi';

describe('Integração com API PostgREST do Supabase (createSupabaseHospitalApi)', () => {
  it('envia payload sanitizado ao cadastrar paciente na tabela pacientes', async () => {
    const singleMock = vi.fn().mockResolvedValue({
      data: {
        id: 10,
        nome: 'Ana Luiza Costa',
        cpf: '11122233344',
        data_nascimento: '1995-03-10',
        sexo: 'F',
        tipo_sanguineo: 'AB+',
        telefone: '11912345678',
        email: null,
        logradouro: null,
        numero: null,
        complemento: null,
        bairro: null,
        cidade: null,
        uf: null,
        cep: null,
        criado_em: '2026-12-09T10:00:00Z',
      },
      error: null,
    });
    const selectMock = vi.fn().mockReturnValue({ single: singleMock });
    const insertMock = vi.fn().mockReturnValue({ select: selectMock });
    const fromMock = vi.fn().mockReturnValue({ insert: insertMock });

    const mockClient = { from: fromMock } as unknown as SupabaseClient;
    const api = createSupabaseHospitalApi(mockClient);

    const created = await api.createPaciente({
      nome: 'Ana Luiza Costa',
      cpf: '111.222.333-44',
      data_nascimento: '1995-03-10',
      sexo: 'F',
      tipo_sanguineo: 'AB+',
      telefone: '11912345678',
      email: '',
    });

    expect(fromMock).toHaveBeenCalledWith('pacientes');
    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        cpf: '11122233344',
        tipo_sanguineo: 'AB+',
        email: null,
      })
    );
    expect(created.id).toBe(10);
  });

  it('mapeia corretamente relação 1:1 (medicos -> usuarios) e N:N (medico_especialidades) na 3FN', async () => {
    const orderMock = vi.fn().mockResolvedValue({
      data: [
        {
          id: 5,
          usuario_id: 9,
          crm: '554433',
          uf_crm: 'MG',
          telefone_consultorio: null,
          ativo: true,
          usuarios: {
            id: 9,
            nome: 'Dr. Fernando Braga',
            email: 'fernando@hospital.med.br',
            ativo: true,
          },
          medico_especialidades: [
            {
              especialidade_id: 2,
              rqe: '10203',
              especialidades: { id: 2, nome: 'Neurologia', codigo_cbo: '225112' },
            },
          ],
        },
      ],
      error: null,
    });
    const eqMock = vi.fn().mockReturnValue({ order: orderMock });
    const selectMock = vi.fn().mockReturnValue({ eq: eqMock });
    const fromMock = vi.fn().mockReturnValue({ select: selectMock });

    const mockClient = { from: fromMock } as unknown as SupabaseClient;
    const api = createSupabaseHospitalApi(mockClient);

    const medicos = await api.listMedicos();
    expect(fromMock).toHaveBeenCalledWith('medicos');
    expect(eqMock).toHaveBeenCalledWith('ativo', true);
    expect(medicos).toHaveLength(1);
    expect(medicos[0].usuario?.nome).toBe('Dr. Fernando Braga');
    expect(medicos[0].especialidades[0].rqe).toBe('10203');
    expect(medicos[0].especialidades[0].especialidade?.nome).toBe('Neurologia');
  });

  it('registra consulta clínica e atualiza status do agendamento vinculado para realizado', async () => {
    const singleConsulta = vi.fn().mockResolvedValue({
      data: {
        id: 77,
        prontuario_id: 1,
        medico_id: 1,
        agendamento_id: 42,
        queixa_principal: 'Febre alta',
      },
      error: null,
    });
    const eqAgendamento = vi.fn().mockResolvedValue({ error: null });
    const updateAgendamento = vi.fn().mockReturnValue({ eq: eqAgendamento });

    const fromMock = vi.fn((table: string) => {
      if (table === 'consultas') {
        return {
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({ single: singleConsulta }),
          }),
        };
      }
      if (table === 'agendamentos') {
        return { update: updateAgendamento };
      }
      throw new Error(`Tabela inesperada: ${table}`);
    });

    const mockClient = { from: fromMock } as unknown as SupabaseClient;
    const api = createSupabaseHospitalApi(mockClient);

    const consulta = await api.createConsulta({
      prontuario_id: 1,
      medico_id: 1,
      agendamento_id: 42,
      queixa_principal: 'Febre alta',
      temperatura_c: 38.7,
    });

    expect(consulta.id).toBe(77);
    expect(updateAgendamento).toHaveBeenCalledWith({ status: 'realizado' });
    expect(eqAgendamento).toHaveBeenCalledWith('id', 42);
  });
});
