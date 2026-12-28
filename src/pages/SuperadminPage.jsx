import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PainelLayout from '../components/PainelLayout.jsx'
import { mensagemDeErro } from '../contexts/AuthContext.jsx'
import { analisarFarmacia, ouvirFarmacias } from '../servicos/loja.js'
import { formatarCep, formatarCnpj, normalizar } from '../utils/validacoes.js'

const SECOES = {
  pendente: { icon: 'pending_actions', label: 'Pedidos', vazio: 'Nenhum pedido esperando análise.' },
  aprovada: { icon: 'verified', label: 'Aprovadas', vazio: 'Nenhuma farmácia aprovada ainda.' },
  recusada: { icon: 'block', label: 'Recusadas', vazio: 'Nenhuma farmácia recusada.' },
}

export default function SuperadminPage() {
  const [status, setStatus] = useState('pendente')
  const [farmacias, setFarmacias] = useState(null)
  const [busca, setBusca] = useState('')
  const [erro, setErro] = useState('')

  useEffect(() => ouvirFarmacias(setFarmacias, e => setErro(mensagemDeErro(e))), [])

  if (!farmacias) return <p className="aviso-pagina">{erro || 'Carregando as farmácias…'}</p>

  const doStatus = farmacias.filter(f => f.status === status)
  if (status === 'pendente') doStatus.reverse() // quem pediu primeiro é analisado primeiro
  const lista = doStatus.filter(f => normalizar(`${f.nome} ${f.cidade} ${f.cnpj} ${formatarCnpj(f.cnpj)}`).includes(normalizar(busca)))
  const nav = Object.entries(SECOES).map(([id, s]) => ({
    ...s, id, chip: id === 'pendente' ? farmacias.filter(f => f.status === id).length : 0,
  }))

  async function analisar(...args) {
    setErro('')
    try { await analisarFarmacia(...args) } catch (e) { setErro(mensagemDeErro(e)) }
  }

  return (
    <PainelLayout subtitulo="Superadmin" nav={nav} secao={status} onSecao={setStatus}>
      <section className="secao ativa">
        <div className="page-header">
          <div>
            <h1>{SECOES[status].label}</h1>
            <p className="page-sub">{doStatus.length} {doStatus.length === 1 ? 'farmácia' : 'farmácias'}</p>
          </div>
          <div className="search-wrap">
            <span className="material-symbols-outlined">search</span>
            <input
              className="search-input" type="text" placeholder="Nome, cidade ou CNPJ"
              value={busca} onChange={e => setBusca(e.target.value)}
            />
          </div>
        </div>

        {erro && <p className="msg-erro" role="alert">{erro}</p>}

        <div className="lista-pedidos-admin">
          {lista.map(f => <Analise key={`${f.id}-${f.status}`} farmacia={f} onAnalisar={analisar} />)}
        </div>
        {lista.length === 0 && (
          <div className="table-wrap">
            <p className="sem-resultado">{doStatus.length ? 'Nenhuma farmácia encontrada.' : SECOES[status].vazio}</p>
          </div>
        )}
      </section>
    </PainelLayout>
  )
}

function Analise({ farmacia: f, onAnalisar }) {
  const [recusando, setRecusando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const aprovada = f.status === 'aprovada'
  const dados = [
    ['CNPJ', formatarCnpj(f.cnpj)],
    ['Responsável técnico', `${f.responsavel} · CRF ${f.crf}`],
    ['Telefone', f.telefone],
    ['Endereço', `${f.endereco}, ${f.cidade} - ${f.uf}, ${formatarCep(f.cep)}`],
    ['Cadastro', f.criadoEm?.toDate().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })],
    ['Motivo da recusa', f.motivo],
  ].filter(([, valor]) => valor)

  function recusar(e) {
    e.preventDefault()
    if (motivo.trim()) onAnalisar(f.id, 'recusada', motivo.trim())
  }

  return (
    <article className="analise-card">
      <h2>{f.nome}</h2>
      <dl>
        {dados.map(([rotulo, valor]) => <div key={rotulo}><dt>{rotulo}</dt><dd>{valor}</dd></div>)}
      </dl>

      {recusando ? (
        <form onSubmit={recusar}>
          <label className="form-group-admin">
            <span>Motivo (a farmácia vai ler)</span>
            <textarea
              rows={2} maxLength={300} required autoFocus value={motivo} onChange={e => setMotivo(e.target.value)}
              placeholder="Ex: O CRF informado não confere com o responsável técnico."
            />
          </label>
          <div className="btn-form-admin">
            <button className="btn-primary" type="submit">{aprovada ? 'Suspender farmácia' : 'Recusar pedido'}</button>
            <button className="btn-descartar-admin" type="button" onClick={() => setRecusando(false)}>Cancelar</button>
          </div>
        </form>
      ) : (
        <div className="btn-form-admin">
          {!aprovada && (
            <button className="btn-primary" onClick={() => onAnalisar(f.id, 'aprovada')}>
              <span className="material-symbols-outlined">check</span>
              Aprovar
            </button>
          )}
          {f.status !== 'recusada' && (
            <button className="btn-descartar-admin" onClick={() => setRecusando(true)}>{aprovada ? 'Suspender' : 'Recusar'}</button>
          )}
          {aprovada && <Link to={`/farmacia?id=${f.id}`} className="btn-descartar-admin">Ver na vitrine</Link>}
        </div>
      )}
    </article>
  )
}
