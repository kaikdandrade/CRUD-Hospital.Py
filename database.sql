-- ============================================================================
-- 1. CONTROLE DE ACESSO E USUÁRIOS
-- ============================================================================

CREATE TABLE permissoes (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(50) NOT NULL UNIQUE,
    descricao TEXT
);

CREATE TABLE usuarios (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Tabela associativa (N:N): um usuário pode possuir múltiplas permissões
CREATE TABLE usuario_permissoes (
    usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    permissao_id INT NOT NULL REFERENCES permissoes(id) ON DELETE CASCADE,
    concedida_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (usuario_id, permissao_id)
);

-- ============================================================================
-- 2. CORPO CLÍNICO (MÉDICOS E ESPECIALIDADES)
-- ============================================================================

CREATE TABLE especialidades (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(100) NOT NULL UNIQUE,
    codigo_cbo VARCHAR(10),
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

-- Relação 1:1 com usuarios (nome e email ficam apenas em usuarios)
CREATE TABLE medicos (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id INT NOT NULL UNIQUE REFERENCES usuarios(id) ON DELETE RESTRICT,
    crm VARCHAR(20) NOT NULL,
    uf_crm CHAR(2) NOT NULL,
    telefone_consultorio VARCHAR(20),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_medico_crm_uf UNIQUE (crm, uf_crm)
);

-- Tabela associativa (N:N): um médico pode atuar em mais de uma especialidade
CREATE TABLE medico_especialidades (
    medico_id INT NOT NULL REFERENCES medicos(id) ON DELETE CASCADE,
    especialidade_id INT NOT NULL REFERENCES especialidades(id) ON DELETE RESTRICT,
    rqe VARCHAR(20),
    PRIMARY KEY (medico_id, especialidade_id)
);

-- ============================================================================
-- 3. PACIENTES E PRONTUÁRIOS
-- ============================================================================

CREATE TABLE pacientes (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    cpf CHAR(11) NOT NULL UNIQUE,
    data_nascimento DATE NOT NULL,
    sexo CHAR(1) NOT NULL CHECK (sexo IN ('M', 'F', 'O')),
    tipo_sanguineo VARCHAR(3) CHECK (tipo_sanguineo IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
    telefone VARCHAR(20) NOT NULL,
    email VARCHAR(150),
    logradouro VARCHAR(150),
    numero VARCHAR(20),
    complemento VARCHAR(80),
    bairro VARCHAR(80),
    cidade VARCHAR(80),
    uf CHAR(2),
    cep CHAR(8),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE paciente_alergias (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    paciente_id INT NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE,
    substancia VARCHAR(120) NOT NULL,
    reacao VARCHAR(200),
    gravidade VARCHAR(20) NOT NULL DEFAULT 'moderada' CHECK (gravidade IN ('leve', 'moderada', 'grave')),
    CONSTRAINT uq_paciente_substancia UNIQUE (paciente_id, substancia)
);

-- Relação 1:1 com pacientes
CREATE TABLE prontuarios (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    paciente_id INT NOT NULL UNIQUE REFERENCES pacientes(id) ON DELETE RESTRICT,
    historico_familiar TEXT,
    doencas_cronicas TEXT,
    observacoes_gerais TEXT,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 4. FLUXO DE ATENDIMENTO (AGENDAMENTOS, CONSULTAS, EXAMES E PRESCRIÇÕES)
-- ============================================================================

CREATE TABLE agendamentos (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    paciente_id INT NOT NULL REFERENCES pacientes(id) ON DELETE RESTRICT,
    medico_id INT NOT NULL REFERENCES medicos(id) ON DELETE RESTRICT,
    data_hora TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'agendado' CHECK (status IN ('agendado', 'confirmado', 'cancelado', 'realizado', 'faltou')),
    observacoes TEXT,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_medico_horario UNIQUE (medico_id, data_hora)
);

CREATE TABLE consultas (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    prontuario_id INT NOT NULL REFERENCES prontuarios(id) ON DELETE RESTRICT,
    medico_id INT NOT NULL REFERENCES medicos(id) ON DELETE RESTRICT,
    agendamento_id INT UNIQUE REFERENCES agendamentos(id) ON DELETE SET NULL,
    data_atendimento TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    pressao_sistolica SMALLINT CHECK (pressao_sistolica > 0),
    pressao_diastolica SMALLINT CHECK (pressao_diastolica > 0),
    frequencia_cardiaca SMALLINT CHECK (frequencia_cardiaca > 0),
    temperatura_c NUMERIC(4,1),
    saturacao_o2 SMALLINT CHECK (saturacao_o2 BETWEEN 0 AND 100),
    peso_kg NUMERIC(5,2) CHECK (peso_kg > 0),
    queixa_principal TEXT NOT NULL,
    anamnese TEXT,
    diagnostico TEXT,
    cid10 VARCHAR(10),
    conduta TEXT
);

CREATE TABLE exames (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(150) NOT NULL UNIQUE,
    codigo_tuss VARCHAR(20) UNIQUE,
    descricao TEXT,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE consulta_exames (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    consulta_id INT NOT NULL REFERENCES consultas(id) ON DELETE RESTRICT,
    exame_id INT NOT NULL REFERENCES exames(id) ON DELETE RESTRICT,
    data_solicitacao TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_resultado TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL DEFAULT 'solicitado' CHECK (status IN ('solicitado', 'coletado', 'realizado', 'cancelado')),
    resultado TEXT,
    arquivo_url VARCHAR(500)
);

CREATE TABLE prescricoes (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    consulta_id INT NOT NULL REFERENCES consultas(id) ON DELETE RESTRICT,
    medicamento VARCHAR(150) NOT NULL,
    dosagem VARCHAR(80) NOT NULL,
    via_administracao VARCHAR(50) NOT NULL,
    posologia TEXT NOT NULL,
    duracao_dias SMALLINT CHECK (duracao_dias > 0),
    observacoes TEXT
);

-- ============================================================================
-- 5. ÍNDICES PARA CHAVES ESTRANGEIRAS E BUSCAS FREQUENTES
-- ============================================================================

CREATE INDEX idx_agendamentos_paciente ON agendamentos(paciente_id);
CREATE INDEX idx_agendamentos_medico_data ON agendamentos(medico_id, data_hora);
CREATE INDEX idx_consultas_prontuario ON consultas(prontuario_id);
CREATE INDEX idx_consultas_medico ON consultas(medico_id);
CREATE INDEX idx_consulta_exames_consulta ON consulta_exames(consulta_id);
CREATE INDEX idx_consulta_exames_exame ON consulta_exames(exame_id);
CREATE INDEX idx_prescricoes_consulta ON prescricoes(consulta_id);

-- ============================================================================
-- 6. SEGURANÇA: BLOQUEIO DE ACESSO ANÔNIMO E ROW LEVEL SECURITY (RLS)
-- ============================================================================
-- Garante que visitantes não autenticados (role anon) NÃO consigam ler,
-- inserir, alterar ou excluir nenhum dado clínico via API REST.
-- Apenas usuários autenticados via Supabase Auth (role authenticated) têm acesso.

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE especialidades ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE medicos ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE pacientes ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE exames ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE;

-- Revoga qualquer privilégio aberto para a role pública anônima
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM anon;

-- Concede privilégios apenas para usuários autenticados (sujeitos às políticas RLS abaixo)
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Protege senha_hash: não permite leitura direta da coluna de hash pela API
REVOKE SELECT (senha_hash) ON public.usuarios FROM anon, authenticated;

-- Habilita Row Level Security (RLS) em TODAS as tabelas
ALTER TABLE permissoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuario_permissoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE especialidades ENABLE ROW LEVEL SECURITY;
ALTER TABLE medicos ENABLE ROW LEVEL SECURITY;
ALTER TABLE medico_especialidades ENABLE ROW LEVEL SECURITY;
ALTER TABLE pacientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE paciente_alergias ENABLE ROW LEVEL SECURITY;
ALTER TABLE prontuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE agendamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultas ENABLE ROW LEVEL SECURITY;
ALTER TABLE exames ENABLE ROW LEVEL SECURITY;
ALTER TABLE consulta_exames ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescricoes ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso exclusivo para usuários autenticados (auth.uid() IS NOT NULL)
DO $$
DECLARE
    tbl TEXT;
    tabelas TEXT[] := ARRAY[
        'permissoes', 'usuarios', 'usuario_permissoes',
        'especialidades', 'medicos', 'medico_especialidades',
        'pacientes', 'paciente_alergias', 'prontuarios',
        'agendamentos', 'consultas', 'exames',
        'consulta_exames', 'prescricoes'
    ];
BEGIN
    FOREACH tbl IN ARRAY tabelas LOOP
        EXECUTE format('DROP POLICY IF EXISTS "Acesso autenticado %I" ON public.%I;', tbl, tbl);
        EXECUTE format(
            'CREATE POLICY "Acesso autenticado %I" ON public.%I FOR ALL TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);',
            tbl, tbl
        );
    END LOOP;
END $$;
