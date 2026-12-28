import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import Header from '../components/Header.jsx'
import { useCart } from '../contexts/CartContext.jsx'
import { useFavoritos } from '../contexts/FavoritosContext.jsx'
import { useVitrineAtual } from '../contexts/VitrineContext.jsx'
import { FarmaciaLogo } from '../components/FarmaciaCard.jsx'
import { firebaseConfigurado } from '../firebase.js'
import { buscarProduto } from '../servicos/loja.js'
import { PRODUTOS_EXEMPLO } from '../dados/exemplos.js'

export default function ProductPage() {
  const { state } = useLocation()
  const [params] = useSearchParams()
  const id = params.get('id')
  const naVitrine = useVitrineAtual().produtos.find(p => p.id === id)
  const [doBanco, setDoBanco] = useState(null)
  const [aviso, setAviso] = useState('Carregando…')

  // busca sempre, mesmo já tendo o produto na vitrine, para mostrar preço e estoque atuais
  useEffect(() => {
    if (!id || !firebaseConfigurado) { setAviso('Produto não encontrado.'); return }
    let ativo = true
    setDoBanco(null)
    setAviso('Carregando…')
    buscarProduto(id)
      .then(p => {
        if (!ativo) return
        setDoBanco(p ?? 'removido')
        if (!p) setAviso('Esse produto não está mais disponível.')
      })
      .catch(() => ativo && setAviso('Não deu para carregar o produto. Tente de novo.'))
    return () => { ativo = false }
  }, [id])

  const produto = doBanco === 'removido' ? null
    : doBanco ?? naVitrine ?? state?.produto ?? (firebaseConfigurado ? null : PRODUTOS_EXEMPLO[0])

  if (!produto) return <><Header showBack /><p className="aviso-pagina">{aviso}</p></>
  return <DetalheProduto key={produto.id} produto={produto} />
}

function DetalheProduto({ produto: PRODUTO }) {
  const [qtd, setQtd] = useState(1)
  const [adicionado, setAdicionado] = useState(false)
  const { toggleFavorito, isFavorito } = useFavoritos()
  const favoritado = isFavorito(PRODUTO.id)
  const { addItem, comprarAgora } = useCart()

  const desconto = PRODUTO.precoOriginal
    ? Math.round((1 - PRODUTO.preco / PRODUTO.precoOriginal) * 100)
    : null

  const esgotado = PRODUTO.estoque === 0
  const detalhes = [
    ['Fabricante', PRODUTO.marca],
    ['Apresentação', PRODUTO.dosagem],
    ['Tipo', PRODUTO.tipo],
    ['Forma', PRODUTO.forma],
    ['Registro ANVISA', PRODUTO.anvisa],
  ].filter(([, valor]) => valor)

  function handleAddCart() {
    addItem(PRODUTO, qtd)
    setAdicionado(true)
    setTimeout(() => setAdicionado(false), 2000)
  }

  return (
    <>
      <Header showBack />

      <main className="product-page">
        {/* GALERIA */}
        <section className="galeria" aria-label="Imagens do produto">
          <figure className="galeria-main">
            <img src={PRODUTO.img} alt={PRODUTO.nome} />
          {desconto && <mark className="galeria-badge" aria-label={`Desconto de ${desconto}%`}>-{desconto}%</mark>}
          </figure>
        </section>

        {/* PAINEL */}
        <div className="painel">

          {/* PREÇO */}
          <section className="card preco-card">
            <div className="div-btn-fav">
              <button
                className={`btn-fav ${favoritado ? 'ativo' : ''}`}
                onClick={() => toggleFavorito(PRODUTO)}
                aria-pressed={favoritado}
                aria-label="Favoritar produto"
              >
                <span className="material-symbols-outlined">favorite</span>
              </button>
            </div>

            <p className="prod-marca-prod">{PRODUTO.marca}</p>
            <h1 className="prod-nome">{PRODUTO.nome}</h1>
            <p className="prod-dosagem-prod">{PRODUTO.dosagem}</p>
            <hr />

            {PRODUTO.receita && (
              <div className="badge-receita-prod">
                <p>
                  <em>
                    <span className="material-symbols-outlined">info</span>
                    {' '}Necessita de receita
                  </em>
                </p>
                <p>É obrigatório o envio da receita digital e/ou a entrega da receita física original. Sem a receita, o pedido não poderá ser entregue.</p>
              </div>
            )}

            {desconto && (
              <div className="badge-oferta">
                <span className="material-symbols-outlined">local_fire_department</span>
                <p>Oferta do dia</p>
              </div>
            )}

            {PRODUTO.precoOriginal && (
              <del className="preco-old">R$ {PRODUTO.precoOriginal.toFixed(2).replace('.', ',')}</del>
            )}
            <div className="preco-main">
              <strong className="preco-valor">R$ {PRODUTO.preco.toFixed(2).replace('.', ',')}</strong>
              {desconto && <span className="preco-desconto">{desconto}% OFF</span>}
            </div>

            <div className="qtd-section">
              <span>Quantidade:</span>
              <div className="qtd-ctrl">
                <button onClick={() => setQtd(v => Math.max(1, v - 1))}>−</button>
                <span className="qtd-val">{qtd}</span>
                <button onClick={() => setQtd(v => Math.min(v + 1, PRODUTO.estoque || Infinity))}>+</button>
              </div>
              {PRODUTO.estoque !== undefined && (
                <span className={esgotado ? 'prod-esgotado' : 'prod-disponivel'}>
                  {esgotado ? 'Esgotado' : `${PRODUTO.estoque} em estoque`}
                </span>
              )}
            </div>

            <div className="btn-group">
              <Link to="/checkout" onClick={e => esgotado ? e.preventDefault() : comprarAgora(PRODUTO, qtd)}>
                <button className="btn-checkout-prod" disabled={esgotado}>
                  <span className="material-symbols-outlined">bolt</span>
                  Comprar agora
                </button>
              </Link>
              <button className={`btn-comprar${adicionado ? ' adicionado' : ''}`} onClick={handleAddCart} disabled={esgotado}>
                <span className="material-symbols-outlined">{adicionado ? 'check_circle' : 'shopping_bag'}</span>
                {adicionado ? '✔ Adicionado' : 'Adicionar ao carrinho'}
              </button>
            </div>

            {/* VENDIDO POR */}
            <div className="vendido-por-wrap">
              <p className="vendido-por-label">Vendido por</p>
              <div className="vendido-por-row">
                <div className="vendido-por-info">
                  <div className="vendido-logo"><FarmaciaLogo nome={PRODUTO.farmacia} logo={PRODUTO.farmaciaLogo} /></div>
                  <div>
                    <p className="vendido-nome">{PRODUTO.farmacia}</p>
                    <p className="vendido-loc">
                      <span className="material-symbols-outlined">location_on</span>
                      {PRODUTO.farmaciaLocal}
                    </p>
                  </div>
                </div>
              </div>
              <Link to={`/farmacia?id=${PRODUTO.farmaciaUid ?? 'exemplo'}`}>
                <button className="btn-ver-farmacia">
                  <span className="material-symbols-outlined">storefront</span>
                  Ver farmácia
                </button>
              </Link>
            </div>

            {/* FORMAS DE PAGAMENTO */}
            <div className="pagamento-wrap">
              <p className="pagamento-label">Formas de pagamento, na entrega ou retirada</p>
              <div className="pagamento-metodo">
                <span className="material-symbols-outlined pagamento-icon">credit_card</span>
                <span>Cartões de crédito e débito</span>
              </div>
              <div className="pagamento-bandeiras">
                <img src="https://www.maquinadecartao.com/img/1/elo-logo-bandeira-de-maquininha-de-cartao-david-tech.webp" alt="Elo" />
                <img src="https://investidorsardinha.r7.com/wp-content/uploads/2020/08/bandeiras-de-cartao-de-credito-como-funcionam-e-principais-375x211.png" alt="Visa" />
                <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/1280px-Mastercard-logo.svg.png" alt="Mastercard" />
              </div>
              <div className="pagamento-metodo" style={{ marginTop: '10px' }}>
                <span className="material-symbols-outlined pagamento-icon">qr_code_2</span>
                <span>PIX</span>
              </div>
              <div className="pagamento-bandeiras">
                <img src="https://cnt.recarga.com/landingfiles/photos/logo-pix-significa.png" alt="PIX" />
              </div>
              <div className="pagamento-metodo" style={{ marginTop: '10px' }}>
                <span className="material-symbols-outlined pagamento-icon">payments</span>
                <span>Dinheiro</span>
              </div>
            </div>
          </section>

          {/* DESCRIÇÃO */}
          <section className="card desc-card">
            <h3>Descrição</h3>
            {PRODUTO.descricao && <p className="prod-descricao">{PRODUTO.descricao}</p>}
            <ul>
              {detalhes.map(([rotulo, valor]) => <li key={rotulo}>{rotulo}: {valor}</li>)}
            </ul>
          </section>
        </div>
      </main>

    </>
  )
}
