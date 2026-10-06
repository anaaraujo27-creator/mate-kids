import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { RotaProtegida } from "./routes/RotaProtegida";

import { Home } from "./pages/Home";
import { Login } from "./pages/Login";
import { Cadastro } from "./pages/Cadastro";
import { Progresso } from "./pages/Progresso";

import { AreaAluno } from "./pages/aluno/AreaAluno";
import { AreaProfessor } from "./pages/professor/AreaProfessor";

import { MinhasTurmas } from "./pages/professor/MinhasTurmas";
import { DetalheTurma } from "./pages/professor/DetalheTurma";

import { MinhasTurmasAluno } from "./pages/aluno/MinhasTurmasAluno";

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Página inicial */}
          <Route path="/" element={<Home />} />

          {/* Autenticação */}
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Cadastro />} />

          {/* Área do aluno */}
          <Route
            path="/aluno"
            element={
              <RotaProtegida perfil="ALUNO">
                <AreaAluno />
              </RotaProtegida>
            }
          />

          <Route path="/aluno/turmas" element={<RotaProtegida perfil="ALUNO"><MinhasTurmasAluno /></RotaProtegida>} />

          {/* Progresso do aluno */}
          <Route
            path="/progresso"
            element={
              <RotaProtegida perfil="ALUNO">
                <Progresso />
              </RotaProtegida>
            }
          />

          {/* Área do professor */}
          <Route
            path="/professor"
            element={
              <RotaProtegida perfil="PROFESSOR">
                <AreaProfessor />
              </RotaProtegida>
            }
          />
          <Route path="/professor/turmas" element={<RotaProtegida perfil="PROFESSOR"><MinhasTurmas /></RotaProtegida>} />
          <Route path="/professor/turmas/:id" element={<RotaProtegida perfil="PROFESSOR"><DetalheTurma /></RotaProtegida>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
