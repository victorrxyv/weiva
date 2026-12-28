import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'

export default function RotaProtegida({ tipo, children }) {
  const { user, perfil, painel, carregando, erro } = useAuth()
  const local = useLocation()

  if (carregando) return <p className="aviso-pagina">Carregando…</p>
  if (user && erro) return <p className="aviso-pagina">{erro}</p>
  if (!perfil) return <Navigate to="/login" replace state={{ de: local.pathname }} />
  if (tipo && perfil.tipo !== tipo) {
    return <Navigate to={painel ?? '/'} replace />
  }
  return children
}
