import { createContext, useContext, useState } from 'react'
import { TAXA_ENTREGA } from '../dados/pedidos.js'

const CartContext = createContext(null)

// nunca menos de 1 nem mais do que a farmácia tem
const limitar = (qtd, item) => Math.max(1, Math.min(qtd, item.estoque ?? Infinity))

const paraCarrinho = (produto, qtd) => ({
  ...produto, qtd: limitar(qtd, produto), farmaciaId: produto.farmaciaUid ?? produto.farmacia, selecionado: true,
})

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState([])
  const [entregaValores, setEntregaValores] = useState({})

  // muda alguns campos dos itens com esses ids
  function alterarItens(ids, dados) {
    setCartItems(prev => prev.map(item => ids.includes(item.id) ? { ...item, ...dados } : item))
  }

  function alterarQtd(id, delta) {
    setCartItems(prev =>
      prev.map(item => item.id === id ? { ...item, qtd: limitar(item.qtd + delta, item) } : item)
    )
  }

  function removerItem(id) {
    setCartItems(prev => prev.filter(item => item.id !== id))
  }

  function setEntrega(farmaciaId, valor) {
    setEntregaValores(prev => ({ ...prev, [farmaciaId]: valor }))
  }

  function entregaDe(farmaciaId) {
    return entregaValores[farmaciaId] ?? TAXA_ENTREGA
  }

  function addItem(produto, qtd = 1) {
    setCartItems(prev => {
      const exists = prev.find(i => i.id === produto.id)
      if (exists) {
        return prev.map(i => i.id === produto.id ? { ...i, qtd: limitar(i.qtd + qtd, i), selecionado: true } : i)
      }
      return [...prev, paraCarrinho(produto, qtd)]
    })
  }

  // "Comprar agora": só esse produto vai para o checkout; o resto continua no carrinho, desmarcado
  function comprarAgora(produto, qtd) {
    setCartItems(prev => [
      ...prev.filter(i => i.id !== produto.id).map(i => ({ ...i, selecionado: false })),
      paraCarrinho(produto, qtd),
    ])
  }

  // aplica o que o servidor respondeu sobre preço e estoque
  function corrigirCarrinho(mudancas) {
    const porId = Object.fromEntries(mudancas.map(m => [m.id, m]))
    setCartItems(prev => prev
      .filter(i => !porId[i.id]?.indisponivel)
      .map(i => {
        if (!porId[i.id]) return i
        const { preco, precoOriginal, estoque } = porId[i.id]
        const novo = { ...i, preco, precoOriginal, estoque }
        return { ...novo, qtd: limitar(i.qtd, novo) }
      }))
  }

  const removerItens = ids => setCartItems(prev => prev.filter(i => !ids.includes(i.id)))

  // os valores são só do que está marcado
  const selecionados = cartItems.filter(i => i.selecionado)
  const totalItens = cartItems.reduce((s, i) => s + i.qtd, 0)
  const subtotal = selecionados.reduce((s, i) => s + i.preco * i.qtd, 0)
  const descontos = selecionados.reduce((s, i) => s + (i.precoOriginal ? (i.precoOriginal - i.preco) * i.qtd : 0), 0)
  const entregaTotal = [...new Set(selecionados.map(i => i.farmaciaId))].reduce((s, id) => s + entregaDe(id), 0)
  const total = subtotal + entregaTotal

  return (
    <CartContext.Provider value={{
      cartItems, selecionados, alterarItens, alterarQtd, removerItem, removerItens, addItem, comprarAgora,
      corrigirCarrinho, entregaDe, setEntrega,
      totalItens, subtotal, descontos, entregaTotal, total,
    }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
