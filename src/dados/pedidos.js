export const TAXA_ENTREGA = 5.90 // o mesmo valor está em firestore.rules
export const MAX_PRODUTOS = 8 // produtos diferentes por pedido; limite de firestore.rules

export const PAGAMENTOS = [
  { id: 'pix',      label: 'PIX' },
  { id: 'credito',  label: 'Cartão de crédito' },
  { id: 'debito',   label: 'Cartão de débito' },
  { id: 'dinheiro', label: 'Dinheiro' },
]

const STATUS = {
  novo:       { label: 'Aguardando confirmação', classe: 'badge-pendente', proximo: 'preparando', acao: 'Aceitar pedido' },
  preparando: { label: 'Em preparo', classe: 'badge-caminho', proximo: 'caminho', acao: 'Saiu para entrega' },
  caminho:    { label: 'A caminho', classe: 'badge-caminho', proximo: 'entregue', acao: 'Marcar como entregue' },
  entregue:   { label: 'Entregue', classe: 'badge-entregue' },
  cancelado:  { label: 'Cancelado', classe: 'badge-cancelado' },
}
const RETIRADA = {
  preparando: { acao: 'Pronto para retirar' },
  caminho:    { label: 'Pronto para retirar', acao: 'Marcar como retirado' },
  entregue:   { label: 'Retirado' },
}

export const statusDe = p => ({ ...STATUS[p.status], ...(p.entrega === 'retirada' ? RETIRADA[p.status] : null) })
export const emAberto = p => Boolean(STATUS[p.status].proximo)
export const numeroDe = p => `#${p.id.slice(0, 6).toUpperCase()}`
export const pagamentoDe = p => PAGAMENTOS.find(o => o.id === p.pagamento).label
export const itensDe = p => Object.entries(p.itens).map(([id, item]) => ({ id, ...item }))
export const dataDe = p => p.criadoEm?.toDate().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) ?? ''
