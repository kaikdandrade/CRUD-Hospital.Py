# 🏥 MedCore — Sistema de Gestão Hospitalar (React + Vite + Tailwind CSS + Supabase)

Aplicação web hospitalar migrada de Flask/MySQL para **React 18 + TypeScript + Vite + Tailwind CSS**, integrada diretamente à API do **Supabase (PostgreSQL / PostgREST)** seguindo modelagem relacional normalizada (**1FN, 2FN e 3FN**).

---

## 🚀 Módulos e Tabelas Integradas

1. **Controle de Acesso e Usuários** (`permissoes`, `usuarios`, `usuario_permissoes` N:N)
   - Cadastro de usuários com hash SHA-256 (`senha_hash`), ativação/inativação e concessão/revogação de permissões.
2. **Corpo Clínico — 3FN** (`especialidades`, `medicos`, `medico_especialidades` N:N)
   - Relação 1:1 entre `medicos` e `usuarios` (sem redundância de nome/e-mail), unicidade de `CRM + UF` e vínculo de múltiplas especialidades com CBO e RQE.
3. **Pacientes, Alergias e Prontuário Eletrônico** (`pacientes`, `paciente_alergias`, `prontuarios`)
   - CPF de 11 dígitos, tipo sanguíneo, endereço atomizado (1FN), alergias isoladas por gravidade (`leve`, `moderada`, `grave`) e prontuário único (relação 1:1).
4. **Fluxo de Atendimento Clínico** (`agendamentos`, `consultas`, `exames`, `consulta_exames`, `prescricoes`)
   - Agenda médica com trava de conflito de horário (`uq_medico_horario`), atendimento clínico com sinais vitais atomizados, solicitação/laudo de exames padronizados (TUSS) e emissão de prescrições médicas.

---

## ⚙️ Configuração do Banco de Dados no Supabase

1. Crie um projeto no [Supabase](https://supabase.com/).
2. Abra o **SQL Editor** do Supabase e execute o script completo disponível em [`database.sql`](./database.sql).
3. Caso o **Row Level Security (RLS)** esteja habilitado nas tabelas para acesso via chave `anon`, configure as políticas de acordo com o perfil de segurança desejado.
4. Copie o arquivo `.env.example` para `.env` na raiz do projeto e preencha suas credenciais:

```env
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_SUA_CHAVE_AQUI
```

> **Modo Homologação Local:** Caso as variáveis `.env` ainda não estejam preenchidas, o sistema inicia automaticamente em **Modo Homologação Local**, simulando todas as 14 tabelas e restrições relacionais (`UNIQUE`, `CHECK`, `ON DELETE RESTRICT/CASCADE`) para validação visual imediata com `npm run dev`.

---

## 📦 Scripts Disponíveis

```bash
# Instalar dependências
npm install

# Homologação / Servidor de desenvolvimento (Vite)
npm run dev

# Executar a suíte de testes automatizados (Vitest + Testing Library)
npm run teste

# Iniciar aplicação (executa automaticamente `npm run teste` antes via prestart)
npm start

# Gerar build de produção (executa automaticamente `npm run teste` antes via prebuild)
npm run build
```
