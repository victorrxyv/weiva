import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PedidoCard from './PedidoCard.jsx'
import { useAuth, mensagemDeErro } from '../contexts/AuthContext.jsx'
import { cancelarPedido, ouvirPedidos } from '../servicos/pedidos.js'

export default function MeusPedidos({ vazio }) {
  const { user } = useAuth()
  const [pedidos, setPedidos] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => ouvirPedidos('clienteUid', user.uid, setPedidos, e => setErro(mensagemDeErro(e))), [user.uid])

  async function cancelar(p) {
    if (!window.confirm(`Cancelar o pedido em ${p.farmacia}?`)) return
    setErro('')
    try {
      await cancelarPedido(p, 'cliente')
    } catch (e) {
      setErro(e.code === 'permission-denied'
        ? 'A farmácia já aceitou esse pedido. Para cancelar, fale com ela.'
        : mensagemDeErro(e))
    }
  }

  return (
    <>
      {erro && <p className="msg-erro" role="alert">{erro}</p>}
      {!pedidos && !erro && <p className="page-sub">Carregando seus pedidos…</p>}
      {pedidos?.length === 0 && vazio}
      <div className="lista-pedidos-admin">
        {pedidos?.map(p => (
          <PedidoCard key={p.id} pedido={p} titulo={p.farmacia}>
            <div className="btn-form-admin">
              <Link to={`/farmacia?id=${p.farmaciaUid}`} className="btn-descartar-admin">Ver farmácia</Link>
              {p.status === 'novo' && (
                <button className="btn-descartar-admin" onClick={() => cancelar(p)}>Cancelar pedido</button>
              )}
            </div>
          </PedidoCard>
        ))}
      </div>
    </>
  )
}
