import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PainelLayout from '../components/PainelLayout.jsx'
import PedidosFarmacia from '../components/PedidosFarmacia.jsx'
import ProdutoForm from '../components/ProdutoForm.jsx'
import { useAuth, mensagemDeErro } from '../contexts/AuthContext.jsx'
import { labelCategoria } from '../dados/categorias.js'
import {
  SEM_FOTO, alterarProduto, excluirProduto, ouvirMeusProdutos, ouvirMinhaFarmacia, precisaAnalise,
  salvarMinhaFarmacia, somarEstoque,
} from '../servicos/loja.js'
import { ouvirPedidos } from '../servicos/pedidos.js'
import {
  cnpjValido, formatarCep, formatarCnpj, formatarPreco, formatarTelefone, limparCnpj, normalizar, soDigitos,
} from '../utils/validacoes.js'

const ESTOQUE_BAIXO = 5

const CAMPOS_PERFIL = [
  { name: 'nome', label: 'Nome da farmácia', maxLength: 80 },
  { name: 'cnpj', label: 'CNPJ' },
  { name: 'telefone', label: 'Telefone / WhatsApp', type: 'tel' },
  { name: 'cep', label: 'CEP', inputMode: 'numeric' },
  { name: 'endereco', label: 'Endereço', maxLength: 200 },
  { name: 'cidade', label: 'Cidade', maxLength: 80 },
  { name: 'uf', label: 'Estado (sigla)', maxLength: 2 },
  { name: 'responsavel', label: 'Responsável técnico', maxLength: 80 },
  { name: 'crf', label: 'CRF', maxLength: 20 },
  { name: 'horario', label: 'Horário de funcionamento', maxLength: 200, required: false, placeholder: 'Ex: Seg–Sex 8h–20h, Sáb 8h–14h' },
]
const MASCARAS = { cnpj: formatarCnpj, telefone: formatarTelefone, cep: formatarCep, uf: v => v.toUpperCase() }

export default function AdminPage() {
  const { user } = useAuth()
  const [secao, setSecao] = useState('dashboard')
  const [farmacia, setFarmacia] = useState(null)
  const [produtos, setProdutos] = useState(null)
  const [pedidos, setPedidos] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    const falhou = e => setErro(mensagemDeErro(e))
    const parar = [
      ouvirMinhaFarmacia(user.uid, setFarmacia, falhou),
      ouvirMeusProdutos(user.uid, setProdutos, falhou),
      ouvirPedidos('farmaciaUid', user.uid, setPedidos, falhou),
    ]
    return () => parar.forEach(p => p())
  }, [user.uid])

  if (!farmacia || !produtos || !pedidos) return <p className="aviso-pagina">{erro || 'Carregando o painel…'}</p>

  // sem aprovação, só dá para ver a situação, corrigir os dados e terminar os pedidos que já existem
  const aprovada = farmacia.status === 'aprovada'
  const nav = [
    { id: 'dashboard', icon: 'dashboard', label: 'Dashboard' },
    { id: 'produtos', icon: 'inventory_2', label: 'Produtos', chip: produtos.length },
    { id: 'pedidos', icon: 'receipt_long', label: 'Pedidos', chip: pedidos.filter(p => p.status === 'novo').length },
    { id: 'perfil', icon: 'manage_accounts', label: 'Perfil da farmácia' },
  ].filter(item => aprovada || item.id === 'perfil' || (item.id === 'pedidos' && pedidos.length > 0))
  const atual = nav.some(item => item.id === secao) ? secao : 'perfil'

  return (
    <PainelLayout
      subtitulo={farmacia.nome} nav={nav} secao={atual} onSecao={setSecao}
      atalho={aprovada && (
        <Link to={`/farmacia?id=${user.uid}`} className="nav-item" style={{ textDecoration: 'none' }}>
          <span className="material-symbols-outlined">storefront</span>
          Ver minha vitrine
        </Link>
      )}
    >
      {!aprovada && atual === 'perfil' && <Situacao farmacia={farmacia} />}
      {atual === 'dashboard' && <Dashboard produtos={produtos} />}
      {atual === 'produtos' && <Produtos uid={user.uid} produtos={produtos} />}
      {atual === 'pedidos' && <PedidosFarmacia pedidos={pedidos} />}
      {atual === 'perfil' && <Perfil uid={user.uid} farmacia={farmacia} />}
    </PainelLayout>
  )
}

function Situacao({ farmacia }) {
  const recusada = farmacia.status === 'recusada'
  return (
    <div className={`situacao ${recusada ? 'recusada' : ''}`} role="status">
      <span className="material-symbols-outlined">{recusada ? 'error' : 'hourglass_top'}</span>
      <div>
        <h2>{recusada ? 'Cadastro não aprovado' : 'Cadastro em análise'}</h2>
        {recusada && <p><strong>Motivo:</strong> {farmacia.motivo}</p>}
        <p>
          {recusada
            ? 'Corrija os dados abaixo e reenvie para uma nova análise.'
            : 'A Weiva está conferindo os dados abaixo. Depois da aprovação, sua farmácia aparece na vitrine e você pode lançar produtos.'}
        </p>
      </div>
    </div>
  )
}

function Dashboard({ produtos }) {
  const acabando = produtos.filter(p => p.estoque <= ESTOQUE_BAIXO).sort((a, b) => a.estoque - b.estoque)
  const cards = [
    { cor: 's-green', icon: 'storefront', label: 'Produtos à venda', valor: produtos.filter(p => p.ativo && p.estoque > 0).length },
    { cor: 's-blue', icon: 'inventory_2', label: 'Unidades em estoque', valor: produtos.reduce((s, p) => s + p.estoque, 0) },
    { cor: 's-red', icon: 'production_quantity_limits', label: 'Esgotados', valor: produtos.filter(p => p.estoque === 0).length },
  ]

  return (
    <section className="secao ativa">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-sub">Situação do seu estoque</p>
        </div>
      </div>

      <div className="cards-dashboard">
        {cards.map(c => (
          <div key={c.label} className={`stat-card ${c.cor}`}>
            <div className="stat-icon-row">
              <div className="stat-icon"><span className="material-symbols-outlined">{c.icon}</span></div>
            </div>
            <p className="stat-label">{c.label}</p>
            <p className="stat-value">{c.valor}</p>
          </div>
        ))}
      </div>

      <p className="s-heading">Estoque acabando</p>
      <div className="lista-pedidos-admin">
        {acabando.map(p => (
          <div key={p.id} className="pedido-card-admin">
            <div className="pedido-info">
              <div className="pedido-titulo">{p.nome}</div>
              <div className="pedido-sub">{p.marca}{p.dosagem && ` · ${p.dosagem}`}</div>
            </div>
            <SeloEstoque estoque={p.estoque} />
          </div>
        ))}
        {acabando.length === 0 && <p className="page-sub">Nenhum produto com {ESTOQUE_BAIXO} unidades ou menos.</p>}
      </div>
    </section>
  )
}

function SeloEstoque({ estoque }) {
  if (estoque === 0) return <span className="badge badge-cancelado">Esgotado</span>
  return <span className="badge badge-pendente">{estoque} {estoque === 1 ? 'unidade' : 'unidades'}</span>
}

function Produtos({ uid, produtos }) {
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState(null) // null, 'novo' ou o produto
  const [erro, setErro] = useState('')

  const filtrados = produtos.filter(p => normalizar(`${p.nome} ${p.marca}`).includes(normalizar(busca)))

  async function executar(acao) {
    setErro('')
    try { await acao() } catch (e) { setErro(mensagemDeErro(e)) }
  }

  function excluir(p) {
    if (window.confirm(`Excluir "${p.nome}"? Não dá para desfazer.`)) executar(() => excluirProduto(p.id))
  }

  return (
    <section className="secao ativa">
      <div className="page-header">
        <div>
          <h1>Produtos</h1>
          <p className="page-sub">{produtos.length} {produtos.length === 1 ? 'produto cadastrado' : 'produtos cadastrados'}</p>
        </div>
        <button className="btn-primary" onClick={() => setEditando('novo')}>
          <span className="material-symbols-outlined">add</span>
          Adicionar produto
        </button>
      </div>

      {erro && <p className="msg-erro" role="alert">{erro}</p>}

      <div className="table-wrap">
        <div className="table-toolbar">
          <span className="table-toolbar-title">Catálogo de produtos</span>
          <div className="search-wrap">
            <span className="material-symbols-outlined">search</span>
            <input
              className="search-input" type="text"
              placeholder="Buscar produto..."
              value={busca} onChange={e => setBusca(e.target.value)}
            />
          </div>
        </div>

        {filtrados.length === 0 ? (
          <p className="sem-resultado">
            {produtos.length ? 'Nenhum produto encontrado.' : 'Você ainda não lançou nenhum produto.'}
          </p>
        ) : (
          <table className="tabela tabela-produtos">
            <thead>
              <tr>
                <th>Nome</th><th>Categoria</th>
                <th>Preço</th><th>Estoque</th><th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map(p => (
                <tr key={p.id} className={p.ativo ? '' : 'pausado'}>
                  <td className="td-name">
                    <div className="td-produto">
                      <img src={p.img || SEM_FOTO} alt="" />
                      <div>
                        {p.nome}
                        <p className="page-sub">{p.marca}{p.dosagem && ` · ${p.dosagem}`}</p>
                        {!p.ativo && <span className="tag">Pausado</span>}
                      </div>
                    </div>
                  </td>
                  <td><span className="tag">{labelCategoria(p.categoria)}</span></td>
                  <td>
                    {p.precoOriginal && <del>{formatarPreco(p.precoOriginal)}</del>} {formatarPreco(p.preco)}
                  </td>
                  <td>
                    <div className="estoque-ctrl">
                      <button
                        className="btn-icon" aria-label={`Tirar 1 de ${p.nome}`} disabled={p.estoque === 0}
                        onClick={() => executar(() => somarEstoque(p.id, -1))}
                      ><span className="material-symbols-outlined">remove</span></button>
                      <strong className={p.estoque <= ESTOQUE_BAIXO ? 'baixo' : ''}>{p.estoque}</strong>
                      <button
                        className="btn-icon" aria-label={`Somar 1 em ${p.nome}`}
                        onClick={() => executar(() => somarEstoque(p.id, 1))}
                      ><span className="material-symbols-outlined">add</span></button>
                    </div>
                  </td>
                  <td className="td-acoes">
                    <button className="btn-icon" title="Editar" aria-label={`Editar ${p.nome}`} onClick={() => setEditando(p)}>
                      <span className="material-symbols-outlined">edit</span>
                    </button>
                    <button
                      className="btn-icon" title={p.ativo ? 'Pausar venda' : 'Voltar a vender'}
                      aria-label={`${p.ativo ? 'Pausar' : 'Voltar a vender'} ${p.nome}`}
                      onClick={() => executar(() => alterarProduto(p.id, { ativo: !p.ativo }))}
                    >
                      <span className="material-symbols-outlined">{p.ativo ? 'visibility' : 'visibility_off'}</span>
                    </button>
                    <button className="btn-icon deletar" title="Excluir" aria-label={`Excluir ${p.nome}`} onClick={() => excluir(p)}>
                      <span className="material-symbols-outlined">delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editando && (
        <ProdutoForm uid={uid} produto={editando === 'novo' ? null : editando} onFechar={() => setEditando(null)} />
      )}
    </section>
  )
}

function Perfil({ uid, farmacia }) {
  const inicial = () => Object.fromEntries(
    CAMPOS_PERFIL.map(({ name }) => [name, MASCARAS[name]?.(farmacia[name]) ?? farmacia[name] ?? ''])
  )
  const [form, setForm] = useState(inicial)
  const [resultado, setResultado] = useState(null) // { ok, msg }

  function mudar(e) {
    const { name, value } = e.target
    setResultado(null)
    setForm(p => ({ ...p, [name]: MASCARAS[name]?.(value) ?? value }))
  }

  async function salvar(e) {
    e.preventDefault()
    const dados = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]))
    dados.cep = soDigitos(dados.cep)
    dados.cnpj = limparCnpj(dados.cnpj)
    const invalido = CAMPOS_PERFIL.some(c => c.required !== false && !dados[c.name]) ? 'Preencha todos os campos.'
      : !cnpjValido(dados.cnpj) ? 'Esse CNPJ não é válido. Confira os números.'
      : soDigitos(dados.telefone).length < 10 ? 'Informe o telefone com DDD.'
      : dados.cep.length !== 8 ? 'O CEP precisa ter 8 dígitos.'
      : !/^[A-Z]{2}$/.test(dados.uf) ? 'Informe a sigla do estado, como CE.' : ''
    if (invalido) { setResultado({ ok: false, msg: invalido }); return }
    const analise = precisaAnalise(farmacia, dados)
    if (analise && farmacia.status === 'aprovada' && !window.confirm(
      'Mudar nome, CNPJ, responsável técnico ou CRF pede uma nova análise, e a farmácia sai da vitrine até ser aprovada. Continuar?'
    )) return
    try {
      await salvarMinhaFarmacia(uid, farmacia, dados)
      setResultado({ ok: true, msg: analise ? 'Dados enviados para análise.' : 'Alterações salvas.' })
    } catch (falha) {
      setResultado({ ok: false, msg: mensagemDeErro(falha) })
    }
  }

  return (
    <section className="secao ativa">
      <div className="page-header">
        <h1>Perfil da farmácia</h1>
      </div>
      <form className="form-perfil-admin" onSubmit={salvar}>
        {CAMPOS_PERFIL.map(({ name, label, required = true, type = 'text', ...input }) => (
          <label className="form-group-admin" key={name}>
            <span>{label}</span>
            <input type={type} name={name} required={required} value={form[name]} onChange={mudar} {...input} />
          </label>
        ))}
        {resultado && <p className={resultado.ok ? 'msg-ok' : 'msg-erro'} role="status">{resultado.msg}</p>}
        <div className="btn-form-admin">
          <button className="btn-primary" type="submit">
            <span className="material-symbols-outlined">save</span>
            {farmacia.status === 'recusada' ? 'Reenviar para análise' : 'Salvar'}
          </button>
          <button className="btn-descartar-admin" type="button" onClick={() => { setForm(inicial()); setResultado(null) }}>Descartar</button>
        </div>
      </form>
    </section>
  )
}
