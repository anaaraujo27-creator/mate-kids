import { useAuth } from "../../contexts/AuthContext";

export function AreaProfessor() {
  const { usuario } = useAuth();

  return (
    <div className="area-professor">
      <h1>Painel do professor {usuario?.nome}</h1>
    </div>
  );
}
