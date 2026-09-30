import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./AuthContext";
import { RotaProtegida } from "./RotaProtegida";

import { Home } from "./Home";
import { Login } from "./Login";
import { Cadastro } from "./Cadastro";
import { AreaAluno } from "./AreaAluno";
import { AreaProfessor } from "./AreaProfessor";

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Cadastro />} />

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
