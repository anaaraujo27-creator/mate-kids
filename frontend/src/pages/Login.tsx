import { useState, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export function Login() {
  const [identificador, setIdentificador] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const { entrar } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);

    try {
      const usuario = await entrar(identificador, senha);
      navigate(usuario.role === "PROFESSOR" ? "/professor" : "/aluno");
    } catch (err) {
      setErro((err as Error).message);
    }
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-purple-50 to-blue-50 flex items-center justify-center p-6">
      <div className="w-full max-w-4xl mx-auto grid md:grid-cols-2 bg-white rounded-3xl shadow-xl overflow-hidden">

        {/* Lado da apresentação */}
        <div className="hidden md:flex flex-col justify-center items-center text-center p-10 bg-gradient-to-br from-purple-600 to-blue-500 text-white">
          <img
            src="/logo-mate-kids-completa.png"
            alt="Mate Kids"
            className="w-72 mb-8 rounded-2xl"
          />

          <h2 className="text-3xl font-bold mb-4">
            Que bom ter você de volta! 💜
          </h2>

          <p className="text-lg leading-relaxed max-w-md">
            Continue aprendendo matemática através de jogos,
            desafios e dicas que ajudam você a descobrir a resposta.
          </p>

          <div className="flex gap-4 mt-8 text-3xl">
            <span>➕</span>
            <span>➖</span>
            <span>✖️</span>
            <span>➗</span>
          </div>
        </div>

        {/* Formulário */}
        <div className="p-8 md:p-12 flex flex-col justify-center">
          <div className="md:hidden flex justify-center mb-6">
            <img
              src="/logo-mate-kids-completa.png"
              alt="Mate Kids"
              className="w-56"
            />
          </div>

          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-800">
              Entrar
            </h1>

            <p className="text-slate-500 mt-2">
              Acesse sua conta do Mate Kids
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Usuário ou e-mail antigo
              </label>

              <input
                type="text"
                autoComplete="username"
                placeholder="Digite seu usuário ou e-mail antigo"
                value={identificador}
                onChange={(e) => setIdentificador(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-300 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Senha
              </label>

              <input
                type="password"
                placeholder="Digite sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl border border-slate-300 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition"
              />
            </div>

            {erro && (
              <div className="bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 text-sm">
                {erro}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-purple-600 text-white font-bold text-lg hover:bg-purple-700 transition shadow-md"
            >
              Entrar 🚀
            </button>
          </form>

          <div className="text-center mt-7 space-y-3">
            <p className="text-slate-500">
              Ainda não tem uma conta?
            </p>

            <Link
              to="/cadastro"
              className="text-purple-600 font-semibold hover:underline"
            >
              Criar minha conta
            </Link>

            <div>
              <Link
                to="/"
                className="text-sm text-slate-500 hover:text-purple-600"
              >
                ← Voltar para o início
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
