import { useState } from 'react'
import { Link } from 'react-router-dom'
import Header from '../components/Header.jsx'
import { useAuth, mensagemDeErro } from '../contexts/AuthContext.jsx'
import { useCart } from '../contexts/CartContext.jsx'
import { MAX_PRODUTOS, PAGAMENTOS } from '../dados/pedidos.js'
import { CarrinhoDesatualizado, criarPedido } from '../servicos/pedidos.js'
import { formatarCep, formatarPreco as fmt, formatarTelefone, soDigitos } from '../utils/validacoes.js'
import './CheckoutPage.css'

const ICONES = {
  credito:  ['credit', 'credit_card'],
  debito:   ['debit', 'payment'],
  dinheiro: ['cash', 'payments'],
}

const PayIcon = ({ id }) => {
  if (id === 'pix') {
    return <img src="https://cnt.recarga.com/landingfiles/photos/logo-pix-significa.png" alt="" className="ck-pix-img" />
  }
  const [classe, icone] = ICONES[id]
  return <span className={`material-symbols-outlined ck-pay-icon ck-pay-icon--${classe}`}>{icone}</span>
}

const ENDERECO_VAZIO = { cep: '', numero: '', rua: '', complemento: '', bairro: '', cidade: '', estado: '' }

function juntarEndereco(e) {
  return [e.rua, e.numero, e.complemento, e.bairro, `${e.cidade} - ${e.estado.toUpperCase()}`, e.cep]
    .map(p => p.trim()).filter(Boolean).join(', ')
}

function descrever(m) {
  if (m.indisponivel) return `${m.nome} não está mais disponível e saiu do carrinho.`
  return `${m.nome}: agora custa ${fmt(m.preco)} e há ${m.estoque} em estoque.`
}

export default function CheckoutPage() {
  const { user, perfil, salvarPerfil } = useAuth()
  const {
    selecionados: itens, alterarQtd, removerItem, removerItens, corrigirCarrinho, entregaDe,
    subtotal, descontos, entregaTotal, total,
  } = useCart()

  const [pagamento, setPagamento] = useState('pix')
  const [telefone, setTelefone] = useState(perfil.telefone ?? '')
  const [enderecoFinal, setEnderecoFinal] = useState(perfil.endereco ?? '')
  const [enderecoAberto, setEnderecoAberto] = useState(!perfil.endereco)
  const [endereco, setEndereco] = useState(ENDERECO_VAZIO)
  const [erros, setErros] = useState([])
  const [enviando, setEnviando] = useState(false)
  const [feitos, setFeitos] = useState(0) // quantos pedidos foram enviados

  const totalItens = itens.reduce((s, i) => s + i.qtd, 0)
  const porFarmacia = [...new Set(itens.map(i => i.farmaciaId))].map(id => ({
    id, itens: itens.filter(i => i.farmaciaId === id), taxa: entregaDe(id),
  }))
  const temEntrega = porFarmacia.some(f => f.taxa > 0)

  function handleEndereco(e) {
    const { name, value } = e.target
    setEndereco(prev => ({ ...prev, [name]: name === 'cep' ? formatarCep(value) : value }))
  }

  function usarEndereco(e) {
    e.preventDefault()
    setEnderecoFinal(juntarEndereco(endereco).slice(0, 200))
    setEnderecoAberto(false)
    setErros([])
  }

  async function handleFinalize() {
    const cheio = porFarmacia.find(f => f.itens.length > MAX_PRODUTOS)
    const problema = soDigitos(telefone).length < 10 ? 'Informe seu telefone com DDD.'
      : temEntrega && (enderecoAberto || !enderecoFinal) ? 'Preencha e salve o endereço de entrega.'
      : cheio ? `Cada pedido aceita até ${MAX_PRODUTOS} produtos diferentes. Desmarque alguns de ${cheio.itens[0].farmacia} no carrinho e compre em duas vezes.`
      : ''
    if (problema) { setErros([problema]); return }

    setErros([])
    setEnviando(true)
    const cliente = { uid: user.uid, nome: [perfil.nome, perfil.sobrenome].filter(Boolean).join(' '), telefone }
    const falhas = []
    let enviados = 0
    // um pedido por farmácia; se um falhar, os outros seguem e só o que falhou fica no carrinho
    for (const f of porFarmacia) {
      try {
        await criarPedido({
          cliente, farmaciaUid: f.id, itens: f.itens, taxaEntrega: f.taxa,
          entrega: f.taxa > 0 ? 'entrega' : 'retirada', endereco: enderecoFinal, pagamento,
        })
        enviados++
        removerItens(f.itens.map(i => i.id))
      } catch (e) {
        if (e instanceof CarrinhoDesatualizado) {
          corrigirCarrinho(e.mudancas)
          falhas.push(...e.mudancas.map(descrever))
        } else {
          falhas.push(`${f.itens[0].farmacia}: ${mensagemDeErro(e)}`)
        }
      }
    }
    if (enviados) {
      // guarda para a próxima compra; se não der, o pedido já está feito
      salvarPerfil({ telefone, ...(temEntrega && { endereco: enderecoFinal }) }).catch(() => {})
      setFeitos(n => n + enviados)
    }
    setErros(falhas)
    setEnviando(false)
    window.scrollTo(0, 0)
  }

  const avisoErros = erros.length > 0 && (
    <div className="msg-erro" role="alert">
      {erros.map(e => <p key={e}>{e}</p>)}
    </div>
  )

  if (itens.length === 0) return (
    <>
      <Header showBack />
      <div className="ck-page">
        <div className="ck-left">
          <section className="ck-card ck-card-empty">
            <span className={`material-symbols-outlined ck-empty-icon ${feitos ? 'ck-ok' : ''}`}>
              {feitos ? 'check_circle' : 'shopping_cart'}
            </span>
            <p className="ck-empty-title">
              {feitos === 0 ? 'Nenhum produto selecionado' : feitos === 1 ? 'Pedido enviado!' : `${feitos} pedidos enviados!`}
            </p>
            {feitos > 0 && <p className="ck-empty-sub">Acompanhe a confirmação e o andamento na sua conta.</p>}
            {avisoErros}
            <Link to={feitos ? '/perfil?secao=pedidos' : '/'} className="ck-empty-btn">
              {feitos ? 'Ver meus pedidos' : 'Continuar comprando'}
            </Link>
          </section>
        </div>
      </div>
    </>
  )

  const linhas = (
    <>
      <div className="ck-resumo-row">
        <span>Subtotal</span>
        <span>{fmt(subtotal + descontos)}</span>
      </div>
      {descontos > 0 && (
        <div className="ck-resumo-row ck-green">
          <span>Desconto</span>
          <span>- {fmt(descontos)}</span>
        </div>
      )}
      <div className="ck-resumo-row">
        <span>Taxa de entrega</span>
        <span className={entregaTotal === 0 ? 'ck-green' : ''}>{entregaTotal === 0 ? 'Grátis' : fmt(entregaTotal)}</span>
      </div>
    </>
  )
  const confirmar = (
    <>
      <button className="ck-btn-confirmar" onClick={handleFinalize} disabled={enviando}>
        <span className="material-symbols-outlined">check_circle</span>
        {enviando ? 'Enviando…' : 'Confirmar Pedido'}
      </button>
      <p className="ck-seguranca">Você paga direto à farmácia, na entrega ou na retirada.</p>
    </>
  )

  return (
    <>
      <Header showBack />

      <div className="ck-page">
        <div className="ck-left">
          {feitos > 0 && (
            <p className="msg-ok" role="status">
              {feitos === 1 ? 'Um pedido foi enviado' : `${feitos} pedidos foram enviados`}. O que está abaixo ainda não foi.
            </p>
          )}
          {avisoErros}

          {/* PRODUTOS */}
          <section className="ck-card">
            <div className="ck-card-head">
              <div className="ck-card-title">
                <span className="material-symbols-outlined">shopping_bag</span>
                Produtos Selecionados
              </div>
              <span className="ck-badge">{totalItens} {totalItens === 1 ? 'item' : 'itens'}</span>
            </div>
            {porFarmacia.map(f => (
              <div key={f.id}>
                <p className="ck-farmacia">
                  <strong>{f.itens[0].farmacia}</strong> · {f.taxa > 0 ? 'Entrega' : 'Retirada na farmácia'}
                  {' '}<Link to="/carrinho">Mudar</Link>
                </p>
                <ul className="ck-product-list">
                  {f.itens.map(item => (
                    <li key={item.id} className="ck-product-item">
                      <img className="ck-product-img" src={item.img} alt={item.nome} />
                      <div className="ck-product-info">
                        <p className="ck-product-nome">{item.nome}</p>
                        <p className="ck-product-sub">{[item.dosagem, item.marca].filter(Boolean).join(' · ')}</p>
                        {item.receita && <p className="ck-receita">Exige receita: apresente ao receber.</p>}
                        <div className="ck-qty">
                          <button type="button" onClick={() => alterarQtd(item.id, -1)}>-</button>
                          <span>{item.qtd}</span>
                          <button type="button" onClick={() => alterarQtd(item.id, 1)}>+</button>
                        </div>
                      </div>
                      <div className="ck-product-preco">
                        <span className="ck-preco-total">{fmt(item.preco * item.qtd)}</span>
                        <span className="ck-preco-unit">{fmt(item.preco)} / un.</span>
                        <button className="ck-del" type="button" aria-label={`Remover ${item.nome}`} onClick={() => removerItem(item.id)}>
                          <span className="material-symbols-outlined">delete_outline</span>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          {/* CONTATO */}
          <section className="ck-card">
            <div className="ck-card-head">
              <div className="ck-card-title">
                <span className="material-symbols-outlined">phone_in_talk</span>
                Contato
              </div>
            </div>
            <label className="ck-field ck-contato">
              <span>Telefone / WhatsApp *</span>
              <input
                type="tel" placeholder="(85) 99999-9999" autoComplete="tel"
                value={telefone} onChange={e => setTelefone(formatarTelefone(e.target.value))}
              />
            </label>
          </section>

          {/* ENDEREÇO */}
          {temEntrega && (
            <section className="ck-card">
              <div className="ck-card-head">
                <div className="ck-card-title">
                  <span className="material-symbols-outlined">local_shipping</span>
                  Endereço de Entrega
                </div>
              </div>
              {!enderecoAberto && <p className="ck-endereco">{enderecoFinal}</p>}
              {(enderecoFinal || !enderecoAberto) && (
                <button className="ck-novo-endereco" type="button" onClick={() => setEnderecoAberto(v => !v)}>
                  <span className="material-symbols-outlined">add_location_alt</span>
                  {enderecoAberto ? 'Cancelar' : 'Usar outro endereço'}
                </button>
              )}

              {enderecoAberto && (
                <form className="ck-address-form" onSubmit={usarEndereco}>
                  <div className="ck-field-group">
                    <div className="ck-field">
                      <label>CEP *</label>
                      <input type="text" name="cep" placeholder="00000-000" pattern="\d{5}-\d{3}" title="CEP com 8 dígitos" maxLength={9} inputMode="numeric" value={endereco.cep} onChange={handleEndereco} required />
                    </div>
                    <div className="ck-field">
                      <label>Número *</label>
                      <input type="text" name="numero" placeholder="142" maxLength={10} value={endereco.numero} onChange={handleEndereco} required />
                    </div>
                  </div>
                  <div className="ck-field">
                    <label>Rua *</label>
                    <input type="text" name="rua" placeholder="Rua das Flores" maxLength={70} value={endereco.rua} onChange={handleEndereco} required />
                  </div>
                  <div className="ck-field-group">
                    <div className="ck-field">
                      <label>Complemento</label>
                      <input type="text" name="complemento" placeholder="Apto 301" maxLength={30} value={endereco.complemento} onChange={handleEndereco} />
                    </div>
                    <div className="ck-field">
                      <label>Bairro *</label>
                      <input type="text" name="bairro" placeholder="Meireles" maxLength={35} value={endereco.bairro} onChange={handleEndereco} required />
                    </div>
                  </div>
                  <div className="ck-field-group">
                    <div className="ck-field">
                      <label>Cidade *</label>
                      <input type="text" name="cidade" placeholder="Fortaleza" maxLength={30} value={endereco.cidade} onChange={handleEndereco} required />
                    </div>
                    <div className="ck-field" style={{ maxWidth: 100 }}>
                      <label>Estado *</label>
                      <input type="text" name="estado" placeholder="CE" minLength={2} maxLength={2} value={endereco.estado} onChange={handleEndereco} required />
                    </div>
                  </div>
                  <button className="ck-btn-salvar" type="submit">
                    <span className="material-symbols-outlined">save</span>
                    Salvar Endereço
                  </button>
                </form>
              )}
            </section>
          )}

          {/* PAGAMENTO */}
          <section className="ck-card">
            <div className="ck-card-head">
              <div className="ck-card-title">
                <span className="material-symbols-outlined">credit_card</span>
                Pagamento na entrega ou retirada
              </div>
            </div>
            <div className="ck-pagamento-list">
              {PAGAMENTOS.map(op => (
                <label key={op.id} className={`ck-pagamento-opt${pagamento === op.id ? ' ativo' : ''}`}>
                  <input type="radio" name="pagamento" checked={pagamento === op.id} onChange={() => setPagamento(op.id)} />
                  <div className="ck-radio-dot" />
                  <PayIcon id={op.id} />
                  <span className="ck-pay-label">{op.label}</span>
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* RESUMO DESKTOP — sticky sidebar */}
        <aside className="ck-resumo-desktop">
          <div className="ck-card">
            <div className="ck-card-head">
              <div className="ck-card-title">
                <span className="material-symbols-outlined">receipt_long</span>
                Resumo do Pedido
              </div>
              <span className="ck-badge">{totalItens} {totalItens === 1 ? 'item' : 'itens'}</span>
            </div>
            <div className="ck-resumo-rows">
              {linhas}
              <hr className="ck-hr" />
              <div className="ck-resumo-row ck-total">
                <strong>Total</strong>
                <strong className="ck-total-valor">{fmt(total)}</strong>
              </div>
            </div>
            {confirmar}
          </div>
        </aside>
      </div>

      {/* RESUMO MOBILE — sticky fixo na parte inferior */}
      <div className="ck-resumo-mobile-sticky">
        <details className="ck-resumo-mobile-details">
          <summary className="ck-resumo-mobile-summary">
            <span className="material-symbols-outlined ck-resumo-chevron">expand_less</span>
            <span className="ck-resumo-mobile-ver">Ver detalhes</span>
            <span className="ck-badge">{totalItens} {totalItens === 1 ? 'item' : 'itens'}</span>
          </summary>
          <div className="ck-resumo-mobile-body">
            <div className="ck-resumo-rows">{linhas}</div>
          </div>
        </details>
        <div className="ck-resumo-mobile-footer">
          <div className="ck-resumo-mobile-total-row">
            <strong>Total</strong>
            <strong className="ck-total-valor">{fmt(total)}</strong>
          </div>
          {confirmar}
        </div>
      </div>
    </>
  )
}
