import { Link } from 'react-router-dom'
import Header from '../components/Header.jsx'
import Carousel from '../components/Carousel.jsx'
import ProductCard from '../components/ProductCard.jsx'
import NavMobileBottom from '../components/NavMobileBottom.jsx'
import AvisoVitrine from '../components/AvisoVitrine.jsx'
import FarmaciaCard from '../components/FarmaciaCard.jsx'
import { useVitrine } from '../contexts/VitrineContext.jsx'

export default function HomePage() {
  const { farmacias, produtos } = useVitrine()

  return (
    <>
      <Header />
      <Carousel />

      <section className="section-bloco">
        <div className="section-header">
          <h2><span className="material-symbols-outlined">shopping_bag_speed</span> Destaques</h2>
          <Link to="/categoria">Ver todas</Link>
        </div>
        <div className="list-grid-wrap">
          {produtos.slice(0, 10).map(p => <ProductCard key={p.id} {...p} />)}
        </div>
        {produtos.length === 0 && <AvisoVitrine />}
      </section>

      <section className="section-bloco">
        <div className="section-header">
          <h2><span className="material-symbols-outlined">store</span> Farmácias parceiras</h2>
          <Link to="/farmacia">Ver todas</Link>
        </div>
        <div className="list-grid-wrap farmacias-list">
          {farmacias.map(f => <FarmaciaCard key={f.id} {...f} />)}
        </div>
        {farmacias.length === 0 && <AvisoVitrine oque="farmácias" />}
      </section>

      <NavMobileBottom />
    </>
  )
}
