import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";

export function Cadastro() {
  const [nome, setNome] = useState("");
  const [nomeUsuario, setNomeUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [role, setRole] = useState<"ALUNO" | "PROFESSOR">("ALUNO");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);

    try {
      await api.cadastrar({
        nome,
        nomeUsuario,
        senha,
        role,
      });

      navigate("/login");
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível criar a conta."
      );
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="pagina-auth">
      <form
      onSubmit={handleSubmit}
      className="formulario-cadastro"
    >
      <h1>Criar conta</h1>

      <p>
        Crie sua conta no <strong>Mate Kids</strong> para começar a
        aprender matemática de um jeito divertido!
      </p>

      <label>
        Nome
        <input
          type="text"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Digite seu nome"
          required
        />
      </label>

      <label>
        Usuário
        <input
          type="text"
          value={nomeUsuario}
          onChange={(e) => setNomeUsuario(e.target.value)}
          placeholder="Digite seu usuário"
          autoComplete="username"
          minLength={3}
          maxLength={30}
          pattern="[A-Za-z][A-Za-z0-9._\-]{2,29}"
          required
        />
      </label>

      <label>
        Senha
        <input
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          placeholder="Digite sua senha"
          minLength={6}
          required
        />
      </label>

      <div className="seletor-role">
        <label>
          <input
            type="radio"
            name="role"
            checked={role === "ALUNO"}
            onChange={() => setRole("ALUNO")}
          />
          Sou aluno
        </label>

        <label>
          <input
            type="radio"
            name="role"
            checked={role === "PROFESSOR"}
            onChange={() => setRole("PROFESSOR")}
          />
          Sou professor
        </label>
      </div>

      {erro && <p className="erro">{erro}</p>}

      <button type="submit" disabled={carregando}>
        {carregando ? "Criando conta..." : "Cadastrar"}
      </button>

      <p style={{ textAlign: "center" }}>
        Já possui uma conta?
      </p>

      <button
        type="button"
        onClick={() => navigate("/login")}
      >
        Já tenho uma conta → Entrar
      </button>

      <button
        type="button"
        onClick={() => navigate("/")}
      >
        ← Voltar para o início
      </button>
      </form>
    </div>
  );
}
