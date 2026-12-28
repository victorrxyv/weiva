import { Link } from 'react-router-dom'
import Header from '../components/Header.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useCart } from '../contexts/CartContext.jsx'
import { TAXA_ENTREGA } from '../dados/pedidos.js'
import NavMobileBottom from '../components/NavMobileBottom.jsx'
import './CartPage.css'

function fmt(v) {
  return `R$ ${v.toFixed(2).replace('.', ',')}`
}

export default function CartPage() {
  const {
    cartItems, selecionados, alterarItens, alterarQtd, removerItem, entregaDe, setEntrega,
    totalItens, subtotal, descontos, entregaTotal, total,
  } = useCart()
  const { painel } = useAuth() // só farmácia e superadmin têm painel

  function toggleItem(item) {
    alterarItens([item.id], { selecionado: !item.selecionado })
  }

  function toggleAll(farmItems) {
    alterarItens(farmItems.map(i => i.id), { selecionado: !farmItems.every(i => i.selecionado) })
  }

  const itemsByFarmacia = [...new Set(cartItems.map(i => i.farmaciaId))].map(id => {
    const items = cartItems.filter(i => i.farmaciaId === id)
    const { farmacia, farmaciaLocal, farmaciaLogo } = items[0]
    return { id, nome: farmacia, local: farmaciaLocal, logo: farmaciaLogo, items }
  })

  const isEmpty = cartItems.length === 0

  const selectedTotalItens = selecionados.reduce((s, i) => s + i.qtd, 0)

  const ResumoConteudo = () => (
    <>
      <p className="cp-resumo-titulo">Resumo do pedido</p>
      <div className="cp-resumo-body">
        <div className="cp-resumo-row">
          <span>Subtotal ({selectedTotalItens} {selectedTotalItens === 1 ? 'item' : 'itens'})</span>
          <span>{fmt(subtotal + descontos)}</span>
        </div>
        {descontos > 0 && (
          <div className="cp-resumo-row cp-desconto">
            <span>Descontos</span>
            <span>- {fmt(descontos)}</span>
          </div>
        )}
        <div className="cp-resumo-row">
          <span>Entrega</span>
          <span>{entregaTotal === 0 ? 'Gratis' : fmt(entregaTotal)}</span>
        </div>
        <hr className="cp-resumo-divider" />
        <div className="cp-resumo-row cp-total">
          <strong>Total</strong>
          <strong>{fmt(total)}</strong>
        </div>
      </div>
      <div className="cp-resumo-footer">
        {selectedTotalItens === 0 && (
          <p className="cp-aviso">Selecione ao menos um produto</p>
        )}
        {painel ? (
          <p className="cp-aviso">Para comprar, entre com uma conta de consumidor.</p>
        ) : (
          <Link to="/checkout" style={{ display: 'block' }} onClick={e => selectedTotalItens === 0 && e.preventDefault()}>
            <button className="cp-btn-checkout" disabled={selectedTotalItens === 0}>
              <span className="material-symbols-outlined">lock</span>
              Finalizar compra
            </button>
          </Link>
        )}
      </div>
    </>
  )

  if (isEmpty) {
    return (
      <>
        <Header showBack />
        <div className="cp-vazio">
          <span className="material-symbols-outlined">shopping_cart</span>
          <h2>Seu carrinho esta vazio</h2>
          <p>Adicione produtos para continuar</p>
          <Link to="/" className="cp-btn-home">Explorar produtos</Link>
        </div>
        <NavMobileBottom />
      </>
    )
  }

  return (
    <>
      <Header showBack />

      <div className="cp-layout">
        <h1 className="cp-titulo">
          Meu Carrinho
          <span className="cp-badge">{totalItens} {totalItens === 1 ? 'item' : 'itens'}</span>
        </h1>

        <div className="cp-items-col">
          {itemsByFarmacia.map((farm, fIdx) => {
            const allSelected  = farm.items.every(i => i.selecionado)
            const someSelected = farm.items.some(i => i.selecionado)

            return (
              <div key={farm.id}>
                {fIdx > 0 && <div className="cp-sep">outro pedido</div>}

                <div className="cp-card cp-grupo">
                  <div className="cp-farm-header">
                    <label className="cp-check-label">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        ref={el => { if (el) el.indeterminate = someSelected && !allSelected }}
                        onChange={() => toggleAll(farm.items)}
                      />
                      <span className="cp-check-box" />
                    </label>
                    {farm.logo
                      ? <img className="cp-farm-logo" src={farm.logo} alt={farm.nome} />
                      : <div className="cp-farm-logo cp-farm-logo-fallback">{farm.nome.charAt(0)}</div>
                    }
                    <div>
                      <p className="cp-farm-nome">{farm.nome}</p>
                      <p className="cp-farm-loc">
                        <span className="material-symbols-outlined">location_on</span>
                        {farm.local}
                      </p>
                    </div>
                  </div>

                  {farm.items.map(item => {
                    const isSelected = item.selecionado
                    return (
                      <div key={item.id} className={`cp-item${!isSelected ? ' cp-desmarcado' : ''}`}>
                        <label className="cp-check-label cp-check-item">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleItem(item)}
                          />
                          <span className="cp-check-box" />
                        </label>

                        <img className="cp-img" src={item.img} alt={item.nome} />

                        <div className="cp-info">
                          <p className="cp-marca">{item.marca}</p>
                          <p className="cp-nome">{item.nome}</p>
                          <p className="cp-dosagem">{item.dosagem}</p>
                          <div className="cp-bottom">
                            <div className="cp-preco-wrap">
                              {item.precoOriginal && <del className="cp-preco-orig">{fmt(item.precoOriginal)}</del>}
                              <strong className="cp-preco">{fmt(item.preco * item.qtd)}</strong>
                              {item.precoOriginal && (
                                <span className="cp-off">
                                  {Math.round((1 - item.preco / item.precoOriginal) * 100)}% OFF
                                </span>
                              )}
                            </div>
                            <div className="cp-acoes">
                              <div className="cp-qtd">
                                <button onClick={() => alterarQtd(item.id, -1)}>-</button>
                                <span>{item.qtd}</span>
                                <button onClick={() => alterarQtd(item.id, 1)}>+</button>
                              </div>
                              <button className="cp-del" onClick={() => removerItem(item.id)}>
                                <span className="material-symbols-outlined">delete</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}

                  <div className="cp-entrega">
                    <p className="cp-entrega-label">Entrega</p>
                    <div className="cp-entrega-opts">
                      {[
                        { valor: TAXA_ENTREGA, icon: 'local_shipping', titulo: 'Entrega', sub: 'Receba no seu endereço', preco: fmt(TAXA_ENTREGA), pago: true },
                        { valor: 0, icon: 'storefront', titulo: 'Retirada na farmacia', sub: 'Sua conta mostra quando estiver pronto', preco: 'Gratis', pago: false },
                      ].map(op => (
                        <label
                          key={op.valor}
                          className={`cp-entrega-opt${entregaDe(farm.id) === op.valor ? ' ativo' : ''}`}
                          onClick={() => setEntrega(farm.id, op.valor)}
                        >
                          <input type="radio" name={`entrega${farm.id}`} readOnly checked={entregaDe(farm.id) === op.valor} />
                          <div className="cp-radio-dot" />
                          <span className="material-symbols-outlined cp-entrega-icon">{op.icon}</span>
                          <div className="cp-entrega-texto">
                            <p className="cp-entrega-titulo">{op.titulo}</p>
                            <p className="cp-entrega-sub">{op.sub}</p>
                          </div>
                          <span className={`cp-entrega-preco${op.pago ? ' pago' : ''}`}>{op.preco}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Resumo desktop - dentro do grid */}
        <aside className="cp-resumo-desktop">
          <div className="cp-card cp-resumo-card">
            <ResumoConteudo />
          </div>
        </aside>
      </div>

      {/* Resumo mobile - FORA do grid, fixo no bottom */}
      <div className="cp-resumo-mobile">
        <ResumoConteudo />
      </div>

      <NavMobileBottom />
    </>
  )
}
