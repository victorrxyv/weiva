import { dataDe, itensDe, numeroDe, pagamentoDe, statusDe } from '../dados/pedidos.js'
import { formatarPreco } from '../utils/validacoes.js'

// Pedido na lista da farmácia e na do consumidor. "dados" são pares [rótulo, valor]; "children", os botões.
export default function PedidoCard({ pedido: p, titulo, dados = [], children }) {
  const status = statusDe(p)
  const linhas = [
    ...dados,
    [p.entrega === 'entrega' ? 'Entregar em' : 'Entrega', p.endereco || 'Retirada na farmácia'],
    ['Pagamento', `${pagamentoDe(p)}, ${p.entrega === 'entrega' ? 'na entrega' : 'na retirada'}`],
    ['Cancelado', p.status === 'cancelado' && [`Pel${p.canceladoPor === 'cliente' ? 'o cliente' : 'a farmácia'}`, p.motivo].filter(Boolean).join(': ')],
  ].filter(([, valor]) => valor)

  return (
    <article className="analise-card pedido-detalhe">
      <header>
        <div>
          <h2>{titulo}</h2>
          <p className="page-sub">{numeroDe(p)} · {dataDe(p)}</p>
        </div>
        <span className={`badge badge-status ${status.classe}`}>{status.label}</span>
      </header>
      <ul>
        {itensDe(p).map(i => (
          <li key={i.id}>
            <span>
              {i.qtd}x {i.nome}{i.dosagem && ` · ${i.dosagem}`}
              {i.receita && <strong className="pedido-receita"> Exige receita</strong>}
            </span>
            <span>{formatarPreco(i.preco * i.qtd)}</span>
          </li>
        ))}
        {p.taxaEntrega > 0 && <li><span>Taxa de entrega</span><span>{formatarPreco(p.taxaEntrega)}</span></li>}
        <li className="pedido-soma"><span>Total</span><span>{formatarPreco(p.total)}</span></li>
      </ul>
      <dl>
        {linhas.map(([rotulo, valor]) => <div key={rotulo}><dt>{rotulo}</dt><dd>{valor}</dd></div>)}
      </dl>
      {children}
    </article>
  )
}
