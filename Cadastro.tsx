import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";

export function Cadastro() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [role, setRole] = useState<"ALUNO" | "PROFESSOR">("ALUNO");
  const [erro, setErro] = useState<string | null>(null);
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);

    try {
      await api.cadastrar({ nome, email, senha, role });
      navigate("/login");
    } catch (err) {
      setErro((err as Error).message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="formulario-cadastro">
      <h1>Criar conta</h1>

      <input placeholder="Nome" value={nome} onChange={(e) => setNome(e.target.value)} />
      <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input
        type="password"
        placeholder="Senha"
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
      />

      <div className="seletor-role">
        <label>
          <input
            type="radio"
            checked={role === "ALUNO"}
            onChange={() => setRole("ALUNO")}
          />
          Sou aluno
        </label>
        <label>
          <input
            type="radio"
            checked={role === "PROFESSOR"}
            onChange={() => setRole("PROFESSOR")}
          />
          Sou professor
        </label>
      </div>

      {erro && <p className="erro">{erro}</p>}
      <button type="submit">Cadastrar</button>
    </form>
  );
}
