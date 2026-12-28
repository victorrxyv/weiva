import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Header from '../components/Header.jsx'
import ProductCard from '../components/ProductCard.jsx'
import NavMobileBottom from '../components/NavMobileBottom.jsx'
import AvisoVitrine from '../components/AvisoVitrine.jsx'
import { useVitrine } from '../contexts/VitrineContext.jsx'
import { CATEGORIAS, FORMAS, TIPOS, naCategoria } from '../dados/categorias.js'

const CHIPS = [
  { id: 'todos',   label: 'Todos',   icon: 'dashboard' },
  { id: 'ofertas', label: 'Ofertas', icon: 'local_fire_department' },
  ...CATEGORIAS,
]

const ORDENAR = ['Mais recentes', 'Menor preço', 'Maior preço']

const FAIXAS = {
  'Todos': [0, Infinity],
  'Até R$ 20': [0, 20],
  'R$ 20 – R$ 50': [20, 50],
  'R$ 50 – R$ 100': [50, 100],
  'Acima de R$ 100': [100, Infinity],
}

export default function CategoriaPage() {
  const [searchParams] = useSearchParams()
  const chipAtivo = searchParams.get('cat') || 'todos'
  const { farmacias, produtos } = useVitrine()
  const [ordenar, setOrdenar]             = useState(ORDENAR[0])
  const [filtroAberto, setFiltroAberto]   = useState(false)
  const [tipoFiltro, setTipoFiltro]       = useState('Todos')
  const [formaFiltro, setFormaFiltro]     = useState('Todos')
  const [farmaciasFiltro, setFarmaciasFiltro] = useState([])
  const [precoFiltro, setPrecoFiltro]     = useState('Todos')
  const [apenasDesconto, setApenasDesconto] = useState(false)
  const navigate = useNavigate()

  const toggleFarmacia = (id) => {
    setFarmaciasFiltro(prev =>
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    )
  }

  const [precoMin, precoMax] = FAIXAS[precoFiltro]
  const produtosFiltrados = produtos.filter(p =>
    naCategoria(p, chipAtivo)
    && (tipoFiltro === 'Todos' || p.tipo === tipoFiltro)
    && (formaFiltro === 'Todos' || p.forma === formaFiltro)
    && (farmaciasFiltro.length === 0 || farmaciasFiltro.includes(p.farmaciaUid))
    && p.preco >= precoMin && p.preco <= precoMax
    && (!apenasDesconto || p.precoOriginal)
  )
  if (ordenar === 'Menor preço') produtosFiltrados.sort((a, b) => a.preco - b.preco)
  if (ordenar === 'Maior preço') produtosFiltrados.sort((a, b) => b.preco - a.preco)

  const temFiltroAtivo = tipoFiltro !== 'Todos' || formaFiltro !== 'Todos' || farmaciasFiltro.length > 0 || precoFiltro !== 'Todos' || apenasDesconto

  const limparFiltros = () => {
    setTipoFiltro('Todos')
    setFormaFiltro('Todos')
    setFarmaciasFiltro([])
    setPrecoFiltro('Todos')
    setApenasDesconto(false)
  }

  return (
    <>
      <Header showBack />

      <div className="cat-page">

        {/* CHIPS */}
        <div className="cat-chips-bar">
          {CHIPS.map(c => (
            <button
              key={c.id}
              className={`cat-chip ${chipAtivo === c.id ? 'ativo' : ''}`}
              onClick={() => navigate(`/categoria?cat=${c.id}`, { replace: true })}
            >
              <span className="material-symbols-outlined">{c.icon}</span>
              {c.label}
            </button>
          ))}
        </div>

        {/* TOOLBAR */}
        <div className="cat-toolbar">
          <p className="cat-count">
            <span>{produtosFiltrados.length}</span> produtos encontrados
          </p>
          {/* Em mobile, os controles ficam na linha de baixo */}
          <div className="cat-toolbar-right">
            <button className="btn-filtro" onClick={() => setFiltroAberto(true)}>
              <span className="material-symbols-outlined">tune</span>
              Filtros
              {temFiltroAtivo && (
                <span className="filtro-badge">!</span>
              )}
            </button>
            <select className="select-ordenar" value={ordenar} onChange={e => setOrdenar(e.target.value)}>
              {ORDENAR.map(o => <option key={o}>{o}</option>)}
            </select>
          </div>
        </div>

        {/* GRID */}
        <div className="cat-grid">
          {produtosFiltrados.map(p => (
            <ProductCard key={p.id} {...p} />
          ))}
          {produtos.length === 0 && <AvisoVitrine />}
          {produtos.length > 0 && produtosFiltrados.length === 0 && (
            <div className="cat-vazio">
              <span className="material-symbols-outlined">search_off</span>
              <p>Nenhum produto encontrado</p>
            </div>
          )}
        </div>
      </div>

      {/* DRAWER FILTROS */}
      {filtroAberto && (
        <div className="filtro-overlay" onClick={() => setFiltroAberto(false)}>
          <div className="filtro-drawer" onClick={e => e.stopPropagation()}>
            <div className="filtro-header">
              <h3>Filtros</h3>
              <button onClick={() => setFiltroAberto(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* FARMÁCIAS */}
            <div className="filtro-secao">
              <h4>Farmácias</h4>
              <div className="filtro-farmacias-grid">
                {farmacias.map(f => (
                  <label
                    key={f.id}
                    className={`filtro-farmacia-chip ${farmaciasFiltro.includes(f.id) ? 'ativo' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={farmaciasFiltro.includes(f.id)}
                      onChange={() => toggleFarmacia(f.id)}
                    />
                    {f.nome}
                  </label>
                ))}
              </div>
            </div>

            {/* DESCONTO */}
            <div className="filtro-secao">
              <label className="filtro-desconto-toggle">
                <span className="filtro-desconto-texto">
                  <span className="material-symbols-outlined">local_offer</span>
                  Somente com desconto
                </span>
                <div
                  className={`toggle-switch ${apenasDesconto ? 'ativo' : ''}`}
                  onClick={() => setApenasDesconto(!apenasDesconto)}
                >
                  <div className="toggle-knob" />
                </div>
              </label>
            </div>

            {/* FAIXA DE PREÇO */}
            <div className="filtro-secao">
              <h4>Faixa de preço</h4>
              {Object.keys(FAIXAS).map(p => (
                <label key={p} className={`filtro-label ${precoFiltro === p ? 'ativo' : ''}`}>
                  <input
                    type="radio" name="preco"
                    checked={precoFiltro === p}
                    onChange={() => setPrecoFiltro(p)}
                  />
                  {p}
                </label>
              ))}
            </div>

            {/* TIPO DE MEDICAMENTO */}
            <div className="filtro-secao">
              <h4>Tipo de medicamento</h4>
              {['Todos', ...TIPOS].map(t => (
                <label key={t} className={`filtro-label ${tipoFiltro === t ? 'ativo' : ''}`}>
                  <input
                    type="radio" name="tipo"
                    checked={tipoFiltro === t}
                    onChange={() => setTipoFiltro(t)}
                  />
                  {t}
                </label>
              ))}
            </div>

            {/* FORMA FARMACÊUTICA */}
            <div className="filtro-secao">
              <h4>Forma farmacêutica</h4>
              {['Todos', ...FORMAS].map(f => (
                <label key={f} className={`filtro-label ${formaFiltro === f ? 'ativo' : ''}`}>
                  <input
                    type="radio" name="forma"
                    checked={formaFiltro === f}
                    onChange={() => setFormaFiltro(f)}
                  />
                  {f}
                </label>
              ))}
            </div>

            <div className="filtro-acoes">
              <button className="filtro-limpar" onClick={limparFiltros}>
                Limpar filtros
              </button>
              <button className="filtro-aplicar" onClick={() => setFiltroAberto(false)}>
                Aplicar
              </button>
            </div>
          </div>
        </div>
      )}

      <NavMobileBottom />
    </>
  )
}
