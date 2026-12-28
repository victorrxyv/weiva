import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Header from '../components/Header.jsx'
import ProductCard from '../components/ProductCard.jsx'
import NavMobileBottom from '../components/NavMobileBottom.jsx'
import AvisoVitrine from '../components/AvisoVitrine.jsx'
import FarmaciaCard, { FarmaciaLogo } from '../components/FarmaciaCard.jsx'
import { useVitrine } from '../contexts/VitrineContext.jsx'
import { buscarFarmacia, produtosDaFarmacia } from '../servicos/loja.js'
import { formatarCnpj, normalizar } from '../utils/validacoes.js'

const TABS = [
  { id: 'estoque', icon: 'medication', label: 'Estoque' },
  { id: 'info',    icon: 'info',       label: 'Sobre'   },
]

function Stars() {
  return (
    <span className="fp-stars">
      {[1,2,3,4,5].map(n => (
        <span key={n} className="material-symbols-outlined fp-star" style={{ fontVariationSettings: `'FILL' 1` }}>
          star
        </span>
      ))}
    </span>
  )
}

export default function FarmaciaPage() {
  const [params] = useSearchParams()
  const id = params.get('id')
  return id ? <PerfilFarmacia key={id} id={id} /> : <ListaFarmacias />
}

function ListaFarmacias() {
  const { farmacias } = useVitrine()
  return (
    <>
      <Header showBack />
      <section className="section-bloco">
        <div className="section-header">
          <h2><span className="material-symbols-outlined">store</span> Farmácias parceiras</h2>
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

function PerfilFarmacia({ id }) {
  const [tab, setTab] = useState('estoque')
  const [busca, setBusca] = useState('')
  const [farmacia, setFarmacia] = useState(null)
  const [produtos, setProdutos] = useState([])
  const [aviso, setAviso] = useState('Carregando…')

  useEffect(() => {
    let ativo = true
    async function carregar() {
      const achada = await buscarFarmacia(id)
      const lista = achada ? await produtosDaFarmacia(achada) : []
      if (!ativo) return
      setFarmacia(achada)
      setProdutos(lista)
      setAviso(achada ? '' : 'Farmácia não encontrada.')
    }
    carregar().catch(() => ativo && setAviso('Não deu para carregar a farmácia. Tente de novo.'))
    return () => { ativo = false }
  }, [id])

  if (!farmacia) return (
    <>
      <Header showBack />
      <p className="aviso-pagina">{aviso}</p>
      <NavMobileBottom />
    </>
  )

  const achados = produtos.filter(p => normalizar(`${p.nome} ${p.marca}`).includes(normalizar(busca)))

  return (
    <>
      <Header showBack />

      {/* ── HERO (fundo branco, estilo referência) ── */}
      <div className="fp-hero">
        <div className="fp-hero-inner">
          <div className="fp-logo-wrap">
            <FarmaciaLogo nome={farmacia.nome} logo={farmacia.logo} />
          </div>
          <div className="fp-hero-info">
            <div className="fp-nome-row">
              <h1>{farmacia.nome}</h1>
            </div>
            {farmacia.avaliacao && (
              <div className="fp-rating-row">
                <Stars />
                <span className="fp-rating-num">{farmacia.avaliacao}</span>
              </div>
            )}
            <div className="fp-meta-row">
              <span className="fp-meta-item">
                <span className="material-symbols-outlined">location_on</span>
                {farmacia.cidade}, {farmacia.uf}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── TABS ── */}
      <div className="fp-tabs-bar">
        <div className="fp-tabs">
          {TABS.map(t => (
            <button
              key={t.id}
              className={`fp-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <span className="material-symbols-outlined">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── CONTENT ── */}
      <div className="fp-content">

        {tab === 'estoque' && (
          <>
            <div className="fp-search-bar">
              <span className="material-symbols-outlined">search</span>
              <input type="search" placeholder="Buscar produtos no estoque" value={busca} onChange={e => setBusca(e.target.value)} />
            </div>
            <section className="fp-section">
              <h2>
                <span className="material-symbols-outlined">shopping_bag_speed</span>
                Produtos
              </h2>
              <div className="list-grid-wrap">
                {achados.map(p => <ProductCard key={p.id} {...p} />)}
              </div>
              {achados.length === 0 && <p className="aviso-pagina">Nenhum produto encontrado.</p>}
            </section>
          </>
        )}

        {tab === 'info' && (
          <div className="fp-info-panel">

            {/* Informações */}
            <div className="fp-info-card">
              <h3 className="fp-info-card-title">
                <span className="material-symbols-outlined">info</span>
                Informações
              </h3>
              <div className="fp-info-row">
                <span className="material-symbols-outlined fp-info-icon">location_on</span>
                <div>
                  <p className="fp-info-label">ENDEREÇO</p>
                  <p className="fp-info-val">{farmacia.endereco}, {farmacia.cidade} - {farmacia.uf}</p>
                </div>
              </div>
              <div className="fp-info-row">
                <span className="material-symbols-outlined fp-info-icon">phone_in_talk</span>
                <div>
                  <p className="fp-info-label">WHATSAPP</p>
                  <p className="fp-info-val red">{farmacia.telefone}</p>
                </div>
              </div>
              {farmacia.cnpj && (
                <div className="fp-info-row">
                  <span className="material-symbols-outlined fp-info-icon">badge</span>
                  <div>
                    <p className="fp-info-label">CNPJ E RESPONSÁVEL TÉCNICO</p>
                    <p className="fp-info-val">{formatarCnpj(farmacia.cnpj)}</p>
                    <p className="fp-info-val">{farmacia.responsavel} · CRF {farmacia.crf}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Horários */}
            {farmacia.horario && (
              <div className="fp-info-card">
                <h3 className="fp-info-card-title">
                  <span className="material-symbols-outlined">schedule</span>
                  Horário de funcionamento
                </h3>
                <p className="fp-info-val">{farmacia.horario}</p>
              </div>
            )}

          </div>
        )}
      </div>

      <NavMobileBottom />
    </>
  )
}
