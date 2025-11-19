# 🏥 Sistema de CRUD para Hospital

Este projeto é um **sistema simples de gerenciamento hospitalar** utilizando:

- **Python (Flask)**
- **MySQL**
- **HTML + CSS + JavaScript**

O sistema permite o CRUD completo de:

- **Pacientes** (cadastrar, listar, editar e deletar)
- **Prontuários** (adicionar, listar, editar e deletar)

Ideal como trabalho acadêmico, protótipo ou estudo de CRUD com Flask + MySQL.

---

## 🚀 Funcionalidades

### 👤 Pacientes
- Cadastro de pacientes
- Edição dos dados
- Exclusão
- Listagem completa

### 📄 Prontuários
- Adicionar prontuário para um paciente
- Editar prontuário
- Remover prontuário
- Exibir todos os prontuários do paciente

---

## 📂 Estrutura do Projeto

```
hospital-crud/
│
├── app.py                  # Arquivo principal Flask
├── static/
│   ├── style.css           # CSS da aplicação
│   └── script.js           # JS opcional
│
├── templates/
│   ├── index.html
│   ├── pacientes.html
│   ├── editar_paciente.html
│   ├── prontuario.html
│   └── layout.html         # Template base
│
└── README.md               # Este arquivo
```

---

## 🛠️ Tecnologias Utilizadas

- **Python 3**
- **Flask**
- **MySQL** (mysql-connector-python)
- **HTML5**
- **CSS3**
- **JavaScript**

---

## 🗄️ Banco de Dados (MySQL)

Crie o banco de dados com:
```sql
CREATE DATABASE hospital;
USE hospital;

CREATE TABLE pacientes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    cpf VARCHAR(20) NOT NULL,
    nascimento DATE NOT NULL
);

CREATE TABLE prontuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    paciente_id INT NOT NULL,
    descricao TEXT NOT NULL,
    FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE
);
```

---

## 📦 Instalação

### 1️⃣ Clone o projeto
```
git clone https://github.com/seuuser/hospital-crud.git
cd hospital-crud
```

### 2️⃣ Instale as dependências
```
pip install flask mysql-connector-python
```

### 3️⃣ Configure o MySQL em `app.py`

No trecho:
```python
def get_db():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="SUA_SENHA",
        database="hospital"
    )
```

### 4️⃣ Execute o projeto
```
python app.py
```

Acesse no navegador:
👉 http://127.0.0.1:5000

---

## 🧪 Como Usar

1. Vá até **/pacientes** para cadastrar e gerenciar pacientes.
2. Clique em **Prontuário** para acessar os prontuários do paciente.
3. Insira, edite e exclua prontuários facilmente.

---

## 🤝 Contribuição

Sinta-se à vontade para melhorar o design, adicionar autenticação, criar API REST ou converter para Django.

---

## 📜 Licença

Uso livre para estudos, trabalhos acadêmicos e projetos pessoais.

---

Se quiser, posso criar um **README mais completo**, com screenshots, gifs, badges ou instruções avançadas!