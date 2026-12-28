import { Link } from 'react-router-dom'

export function FarmaciaLogo({ nome, logo }) {
  return logo ? <img src={logo} alt={nome} /> : <span className="farmacia-inicial">{nome.charAt(0).toUpperCase()}</span>
}

export default function FarmaciaCard({ id, nome, logo, avaliacao, cidade, uf }) {
  return (
    <Link to={`/farmacia?id=${id}`} className="farmacia-card">
      <div className="farmacia-logo-wrap"><FarmaciaLogo nome={nome} logo={logo} /></div>
      <p className="farmacia-nome">{nome}</p>
      {avaliacao ? (
        <div className="farmacia-avaliacao">
          {[...Array(5)].map((_, i) => (
            <span key={i} className="star"><i className="fa-solid fa-star" /></span>
          ))}
          <p>{avaliacao}</p>
        </div>
      ) : (
        <p className="farmacia-local">{cidade}, {uf}</p>
      )}
    </Link>
  )
}
