import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';
import { AuthProvider } from '../contexts/AuthContext';

function renderAt(route: string) {
  return render(
    <MemoryRouter
      initialEntries={[route]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Fluxos de Interface MedCore Saúde', () => {
  it('renderiza o Painel de Atendimento com indicadores e próximos agendamentos', async () => {
    renderAt('/');

    expect(screen.getByText('Painel de Atendimento')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Pacientes Ativos')).toBeInTheDocument();
      expect(screen.getByText('Médicos em Atividade')).toBeInTheDocument();
      expect(screen.getByText('Próximos Pacientes Agendados')).toBeInTheDocument();
    });
  });

  it('permite sair do sistema e exibe a tela de login restrita', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByLabelText('Sair do sistema'));

    await waitFor(() => {
      expect(screen.getByText('Entrar no sistema')).toBeInTheDocument();
      expect(screen.getByLabelText('E-mail profissional')).toBeInTheDocument();
    });
  });

  it('permite cadastrar novo paciente e desativa paciente preservando histórico vinculado', async () => {
    const user = userEvent.setup();
    renderAt('/pacientes');

    await waitFor(() => {
      expect(screen.getByText('Carlos Eduardo Nascimento')).toBeInTheDocument();
    });

    await user.click(screen.getByLabelText('Excluir Carlos Eduardo Nascimento'));
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/desativado com sucesso/i);
      expect(screen.queryByText('Carlos Eduardo Nascimento')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Novo Paciente/i }));
    await user.type(screen.getByLabelText(/Nome Completo/i), 'Mariana Alves Ribeiro');
    await user.type(screen.getByLabelText(/CPF \(11 dígitos\)/i), '741.852.963-00');
    await user.type(screen.getByLabelText(/Data de Nascimento/i), '1999-04-15');
    await user.type(screen.getByLabelText(/Telefone \*/i), '(11) 96655-4433');

    await user.click(screen.getByRole('button', { name: /Cadastrar Paciente/i }));

    await waitFor(() => {
      expect(screen.getByText('Mariana Alves Ribeiro')).toBeInTheDocument();
      expect(screen.getByText('741.852.963-00')).toBeInTheDocument();
    });
  });

  it('mantém dados do paciente desativado visíveis nos atendimentos vinculados', async () => {
    const user = userEvent.setup();
    renderAt('/pacientes');

    await waitFor(() => {
      expect(screen.getByText('Carlos Eduardo Nascimento')).toBeInTheDocument();
    });

    await user.click(screen.getByLabelText('Excluir Carlos Eduardo Nascimento'));
    await waitFor(() => {
      expect(screen.queryByText('Carlos Eduardo Nascimento')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('link', { name: /Atendimentos/i }));
    await waitFor(() => {
      expect(screen.getByText('Carlos Eduardo Nascimento')).toBeInTheDocument();
    });
  });

  it('abre histórico clínico e registra nova alergia para paciente', async () => {
    const user = userEvent.setup();
    renderAt('/pacientes/2/prontuario');

    await waitFor(() => {
      expect(screen.getByText('Beatriz Ferreira Lima')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Nova Substância/i), 'Ibuprofeno');
    await user.click(screen.getByRole('button', { name: /Registrar Alergia/i }));

    await waitFor(() => {
      expect(screen.getByText('Ibuprofeno')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Doenças Crônicas/i), 'Rinite alérgica sazonal');
    await user.click(screen.getByRole('button', { name: /Abrir Prontuário Eletrônico/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/Prontuário eletrônico salvo com sucesso/i);
    });
  });

  it('registra novo atendimento clínico com sinais vitais', async () => {
    const user = userEvent.setup();
    renderAt('/consultas');

    await waitFor(() => {
      expect(screen.getByText(/Registrar Novo Atendimento Clínico/i)).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText(/^Paciente \*/i), '2');
    await user.selectOptions(screen.getByLabelText(/Médico Atendente/i), '1');
    await user.type(screen.getByLabelText(/PA Sistólica/i), '118');
    await user.type(screen.getByLabelText(/PA Diastólica/i), '76');
    await user.type(screen.getByLabelText(/Queixa Principal/i), 'Dor de garganta e coriza há 2 dias');

    await user.click(screen.getByRole('button', { name: /Salvar Consulta/i }));

    await waitFor(() => {
      expect(screen.getByText(/Dor de garganta e coriza há 2 dias/i)).toBeInTheDocument();
    });
  });

  it('gerencia corpo clínico e especialidades médicas', async () => {
    const user = userEvent.setup();
    renderAt('/corpo-clinico');

    await waitFor(() => {
      expect(screen.getAllByText('Dra. Helena Vasconcelos').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/Cardiologia \(RQE 58210\)/)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Nome da Especialidade/i), 'Dermatologia');
    await user.type(screen.getByLabelText(/Código CBO/i), '225135');
    await user.click(screen.getByRole('button', { name: /Adicionar Especialidade/i }));

    await waitFor(() => {
      expect(screen.getByText('Dermatologia')).toBeInTheDocument();
    });
  });
});
