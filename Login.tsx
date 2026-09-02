import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const { entrar } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);

    try {
      await entrar(email, senha);
      navigate("/aluno"); // em um projeto completo, redireciona conforme o role
    } catch (err) {
      setErro((err as Error).message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="formulario-login">
      <h1>Entrar</h1>
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        type="password"
        placeholder="Senha"
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
      />
      {erro && <p className="erro">{erro}</p>}
      <button type="submit">Entrar</button>
    </form>
  );
}
