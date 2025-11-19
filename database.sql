CREATE DATABASE hospital;
USE hospital;

CREATE TABLE
    pacientes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nome VARCHAR(100) NOT NULL,
        cpf VARCHAR(20) NOT NULL UNIQUE,
        nascimento DATE NOT NULL
    );

CREATE TABLE
    prontuarios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        paciente_id INT NOT NULL,
        descricao TEXT NOT NULL,
        data TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (paciente_id) REFERENCES pacientes (id) ON DELETE CASCADE
    );