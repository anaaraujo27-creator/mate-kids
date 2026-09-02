import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { RotaProtegida } from "./routes/RotaProtegida";

import { Home } from "./pages/Home";
import { Login } from "./pages/Login";
import { Cadastro } from "./pages/Cadastro";
import { AreaAluno } from "./pages/aluno/AreaAluno";
import { AreaProfessor } from "./pages/professor/AreaProfessor";

export function App() {
  return (
    // AuthProvider envolve toda a aplicação para que qualquer página
    // consiga saber quem está logado, via useAuth().
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Cadastro />} />

          {/* Rotas protegidas: só acessíveis com login */}
          <Route
            path="/aluno"
            element={
              <RotaProtegida>
                <AreaAluno />
              </RotaProtegida>
            }
          />
          <Route
            path="/professor"
            element={
              <RotaProtegida>
                <AreaProfessor />
              </RotaProtegida>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
