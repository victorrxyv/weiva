import { useAuth } from '../contexts/AuthContext.jsx'

// Barra lateral dos painéis da farmácia e do superadmin.
export default function PainelLayout({ subtitulo, nav, secao, onSecao, atalho, children }) {
  const { sair } = useAuth()

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <img src="/img/weiva/icon.png" alt="Weiva" />
          <div>
            <p className="brand-name">Weiva Admin</p>
            <p className="brand-sub">{subtitulo}</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-label">Principal</p>
          {nav.map(item => (
            <button
              key={item.id}
              className={`nav-item ${secao === item.id ? 'ativo' : ''}`}
              onClick={() => onSecao(item.id)}
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              {item.label}
              {item.chip > 0 && <span className="nav-chip">{item.chip}</span>}
            </button>
          ))}

          <p className="nav-label" style={{ marginTop: 16 }}>Conta</p>
          {atalho}
          <button className="nav-item sair" onClick={sair}>
            <span className="material-symbols-outlined">logout</span>
            Sair
          </button>
        </nav>
      </aside>

      <main className="admin-conteudo">{children}</main>
    </div>
  )
}
