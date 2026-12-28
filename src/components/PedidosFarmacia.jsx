import { useState } from 'react'
import PedidoCard from './PedidoCard.jsx'
import { mensagemDeErro } from '../contexts/AuthContext.jsx'
import { emAberto, statusDe } from '../dados/pedidos.js'
import { avancarPedido, cancelarPedido } from '../servicos/pedidos.js'

export default function PedidosFarmacia({ pedidos }) {
  const abertos = pedidos.filter(emAberto).reverse() // quem pediu primeiro é atendido primeiro
  const finalizados = pedidos.filter(p => !emAberto(p))

  return (
    <section className="secao ativa">
      <div className="page-header">
        <div>
          <h1>Pedidos</h1>
          <p className="page-sub">{abertos.length} em aberto</p>
        </div>
      </div>
      {pedidos.length === 0 && <div className="table-wrap"><p className="sem-resultado">Nenhum pedido ainda.</p></div>}
      <div className="lista-pedidos-admin">
        {abertos.map(p => <Pedido key={p.id} pedido={p} />)}
      </div>
      {finalizados.length > 0 && (
        <>
          <p className="s-heading">Finalizados</p>
          <div className="lista-pedidos-admin">
            {finalizados.map(p => <Pedido key={p.id} pedido={p} />)}
          </div>
        </>
      )}
    </section>
  )
}

function Pedido({ pedido: p }) {
  const [cancelando, setCancelando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const { proximo, acao } = statusDe(p)

  async function executar(tarefa) {
    setErro('')
    setEnviando(true)
    try { await tarefa() } catch (e) { setErro(mensagemDeErro(e)) }
    setEnviando(false)
  }

  function cancelar(e) {
    e.preventDefault()
    if (motivo.trim()) executar(() => cancelarPedido(p, 'farmacia', motivo.trim()))
  }

  return (
    <PedidoCard pedido={p} titulo={p.clienteNome} dados={[['Telefone', p.clienteTelefone]]}>
      {erro && <p className="msg-erro" role="alert">{erro}</p>}
      {proximo && (cancelando ? (
        <form onSubmit={cancelar}>
          <label className="form-group-admin">
            <span>Motivo (o cliente vai ler)</span>
            <textarea
              rows={2} maxLength={300} required autoFocus value={motivo} onChange={e => setMotivo(e.target.value)}
              placeholder="Ex: Não entregamos nesse endereço."
            />
          </label>
          <div className="btn-form-admin">
            <button className="btn-primary" type="submit" disabled={enviando}>Cancelar pedido</button>
            <button className="btn-descartar-admin" type="button" onClick={() => setCancelando(false)}>Voltar</button>
          </div>
        </form>
      ) : (
        <div className="btn-form-admin">
          <button className="btn-primary" disabled={enviando} onClick={() => executar(() => avancarPedido(p.id, proximo))}>
            <span className="material-symbols-outlined">check</span>
            {acao}
          </button>
          <button className="btn-descartar-admin" onClick={() => setCancelando(true)}>
            {p.status === 'novo' ? 'Recusar' : 'Cancelar pedido'}
          </button>
        </div>
      ))}
    </PedidoCard>
  )
}
