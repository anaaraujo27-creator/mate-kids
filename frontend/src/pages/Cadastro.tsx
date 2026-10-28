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
    <div className="pagina-cadastro">
      <div className="decoracao matematica-1">+</div>
      <div className="decoracao matematica-2">×</div>
      <div className="decoracao matematica-3">÷</div>
      <div className="decoracao matematica-4">−</div>
      <div className="estrela estrela-1">★</div>
      <div className="estrela estrela-2">★</div>
      <div className="bolinha bolinha-1" />
      <div className="bolinha bolinha-2" />
      <div className="bolinha bolinha-3" />

      <div className="cadastro-conteudo">
        <img
          src="/logo-mate-kids-completa.png"
          alt="Mate Kids"
          className="logo-cadastro"
        />

        <p className="slogan-cadastro">
          Aprender matemática pode ser divertido!
        </p>

        <form onSubmit={handleSubmit} className="formulario-cadastro">
          <div className="icone-cadastro">👤</div>

          <h1>Criar conta</h1>

          <p className="descricao-cadastro">
            Junte-se ao Mate Kids e comece sua jornada na matemática!
          </p>

          <label>
            Nome completo
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Digite seu nome completo"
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

          <div className="escolha-role">
            <span>Você é:</span>

            <div className="opcoes-role">
              <label className={role === "ALUNO" ? "role-selecionado" : ""}>
                <input
                  type="radio"
                  name="role"
                  checked={role === "ALUNO"}
                  onChange={() => setRole("ALUNO")}
                />
                <span>🎓</span>
                Aluno
              </label>

              <label
                className={role === "PROFESSOR" ? "role-selecionado" : ""}
              >
                <input
                  type="radio"
                  name="role"
                  checked={role === "PROFESSOR"}
                  onChange={() => setRole("PROFESSOR")}
                />
                <span>👩‍🏫</span>
                Professor
              </label>
            </div>
          </div>

          {erro && <p className="erro">{erro}</p>}

          <button
            type="submit"
            className="botao-cadastro"
            disabled={carregando}
          >
            {carregando ? "Criando conta..." : "Criar conta →"}
          </button>

          <p className="ja-tem-conta">
            Já tem uma conta?
            <button type="button" onClick={() => navigate("/login")}>
              Entrar
            </button>
          </p>

          <button
            type="button"
            className="voltar-inicio"
            onClick={() => navigate("/")}
          >
            ← Voltar para o início
          </button>
        </form>
      </div>
    </div>
  );
}
