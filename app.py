from flask import Flask, render_template, request, redirect
import mysql.connector

app = Flask(__name__)

def get_db():
    return mysql.connector.connect(
        host="localhost",
        user="root",
        password="",
        database="hospital",
    )

@app.route("/")
def index():
    return render_template("index.html")

# --------------------- PACIENTES ---------------------
@app.route("/pacientes")
def pacientes():
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT * FROM pacientes")
    lista = cursor.fetchall()
    return render_template("paciente.html", pacientes=lista)



@app.route("/paciente/add", methods=["POST"])
def add_paciente():
    nome = request.form['nome']
    cpf = request.form['cpf']
    nascimento = request.form['nascimento']

    db = get_db()
    cursor = db.cursor()
    cursor.execute("INSERT INTO pacientes (nome, cpf, nascimento) VALUES (%s, %s, %s)", (nome, cpf, nascimento))
    db.commit()
    return redirect("/pacientes")



@app.route("/paciente/delete/<int:id>")
def delete_paciente(id):
    db = get_db()
    cursor = db.cursor()
    cursor.execute("DELETE FROM pacientes WHERE id = %s", (id,))
    db.commit()
    return redirect("/pacientes")



@app.route("/paciente/edit/<int:id>", methods=["POST"])
def edit_paciente(id):
    nome = request.form["nome"]
    cpf = request.form["cpf"]
    nascimento = request.form["nascimento"]

    db = get_db()
    cursor = db.cursor()
    cursor.execute(
        "UPDATE pacientes SET nome=%s, cpf=%s, nascimento=%s WHERE id=%s",
        (nome, cpf, nascimento, id)
    )
    db.commit()
    return redirect("/pacientes")



# --------------------- PRONTUÁRIOS ---------------------
@app.route("/prontuario/<int:paciente_id>")
def prontuario(paciente_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("SELECT * FROM pacientes WHERE id=%s", (paciente_id,))
    paciente = cursor.fetchone()

    if not paciente:
        return "Paciente não encontrado", 404

    cursor.execute("SELECT * FROM prontuarios WHERE paciente_id=%s", (paciente_id,))
    prontuarios = cursor.fetchall()

    return render_template("prontuario.html", paciente=paciente, prontuarios=prontuarios)


@app.route("/prontuario/add/<int:paciente_id>", methods=["POST"])
def add_prontuario(paciente_id):
    descricao = request.form["descricao"]

    db = get_db()
    cursor = db.cursor()
    cursor.execute(
        "INSERT INTO prontuarios (paciente_id, descricao) VALUES (%s, %s)",
        (paciente_id, descricao)
    )
    db.commit()

    return redirect(f"/prontuario/{paciente_id}")



@app.route("/prontuario/edit/<int:id>", methods=["POST"])
def edit_pront(id):
    descricao = request.form["descricao"]
    paciente_id = request.form["paciente_id"]

    db = get_db()
    cursor = db.cursor()
    cursor.execute(
        "UPDATE prontuarios SET descricao=%s WHERE id=%s",
        (descricao, id),
    )
    db.commit()
    return redirect(f"/prontuario/{paciente_id}")


@app.route("/prontuario/delete/<int:id>/<int:paciente_id>")
def delete_pront(id, paciente_id):
    db = get_db()
    cursor = db.cursor()
    cursor.execute("DELETE FROM prontuarios WHERE id=%s", (id,))
    db.commit()
    return redirect(f"/prontuario/{paciente_id}")

if __name__ == "__main__":
    app.run(debug=True)