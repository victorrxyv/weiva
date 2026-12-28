import { collection, doc, onSnapshot, query, runTransaction, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import { db } from '../firebase.js'
import { buscarFarmacia } from './loja.js'

// O carrinho está desatualizado. "mudancas" traz, por produto, os dados novos ou { indisponivel: true }.
export class CarrinhoDesatualizado extends Error {
  constructor(mudancas) {
    super('carrinho desatualizado')
    this.mudancas = mudancas
  }
}

const centavos = v => Math.round(v * 100) / 100

// Cria o pedido e baixa o estoque de uma vez: ou grava tudo, ou nada.
export async function criarPedido({ cliente, farmaciaUid, itens, entrega, taxaEntrega, endereco, pagamento }) {
  const farmacia = await buscarFarmacia(farmaciaUid)
  if (farmacia?.status !== 'aprovada') {
    throw new CarrinhoDesatualizado(itens.map(i => ({ id: i.id, nome: i.nome, indisponivel: true })))
  }
  const pedidoRef = doc(collection(db, 'pedidos'))

  await runTransaction(db, async tx => {
    const refs = itens.map(i => doc(db, 'produtos', i.id))
    const atuais = (await Promise.all(refs.map(r => tx.get(r)))).map(s => s.data())

    const mudancas = itens.flatMap((i, n) => {
      const p = atuais[n]
      if (!p?.ativo || p.estoque === 0) return [{ id: i.id, nome: i.nome, indisponivel: true }]
      if (p.estoque < i.qtd || p.preco !== i.preco) {
        return [{ id: i.id, nome: i.nome, preco: p.preco, precoOriginal: p.precoOriginal, estoque: p.estoque }]
      }
      return []
    })
    if (mudancas.length) throw new CarrinhoDesatualizado(mudancas)

    const subtotal = centavos(itens.reduce((s, i) => s + i.preco * i.qtd, 0))
    tx.set(pedidoRef, {
      clienteUid: cliente.uid, clienteNome: cliente.nome, clienteTelefone: cliente.telefone,
      farmaciaUid, farmacia: farmacia.nome,
      itens: Object.fromEntries(itens.map((i, n) => {
        const { nome, marca, dosagem, receita, preco } = atuais[n]
        return [i.id, { nome, marca, dosagem, receita, preco, qtd: i.qtd }]
      })),
      subtotal, taxaEntrega, total: centavos(subtotal + taxaEntrega),
      entrega, endereco: entrega === 'entrega' ? endereco : '', pagamento,
      status: 'novo', criadoEm: serverTimestamp(),
    })
    itens.forEach((i, n) => tx.update(refs[n], { estoque: atuais[n].estoque - i.qtd, ultimoPedido: pedidoRef.id }))
  })
  return pedidoRef.id
}

// Cancela e devolve as unidades ao estoque dos produtos que ainda existem.
export function cancelarPedido(pedido, canceladoPor, motivo = '') {
  const pedidoRef = doc(db, 'pedidos', pedido.id)
  return runTransaction(db, async tx => {
    const ids = Object.keys(pedido.itens)
    const produtos = await Promise.all(ids.map(id => tx.get(doc(db, 'produtos', id))))
    tx.update(pedidoRef, { status: 'cancelado', canceladoPor, canceladoEm: serverTimestamp(), motivo })
    produtos.filter(p => p.exists()).forEach(p => tx.update(p.ref, {
      estoque: p.data().estoque + pedido.itens[p.id].qtd, ultimoCancelamento: pedido.id,
    }))
  })
}

export const avancarPedido = (id, status) => updateDoc(doc(db, 'pedidos', id), { status })

// campo: 'clienteUid' ou 'farmaciaUid'
export function ouvirPedidos(campo, uid, aoMudar, aoFalhar) {
  return onSnapshot(
    query(collection(db, 'pedidos'), where(campo, '==', uid)),
    s => aoMudar(s.docs
      .map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))
      .sort((a, b) => b.criadoEm.toMillis() - a.criadoEm.toMillis())),
    aoFalhar,
  )
}
