import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth, mensagemDeErro } from '../contexts/AuthContext.jsx'
import { useFavoritos } from '../contexts/FavoritosContext.jsx'
import MeusPedidos from '../components/MeusPedidos.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { useNavigate } from 'react-router-dom'
import Header from '../components/Header.jsx'
import NavMobileBottom from '../components/NavMobileBottom.jsx'
import { formatarTelefone } from '../utils/validacoes.js'


const MENU = [
  { id: 'dados',      icon: 'person',       label: 'Meus dados' },
  { id: 'enderecos',  icon: 'location_on',  label: 'Endereço' },
  { id: 'pedidos',    icon: 'receipt_long', label: 'Pedidos' },
  { id: 'cartoes',    icon: 'credit_card',  label: 'Cartões' },
  { id: 'favoritos',  icon: 'favorite',     label: 'Favoritos' },
  { id: 'config',     icon: 'settings',     label: 'Configurações' },
]

const CAMPOS_DADOS = ['nome', 'sobrenome', 'cpf', 'genero', 'nascimento', 'telefone']

function Vazio({ icon, titulo, sub }) {
  return (
    <div className="up-fav-empty">
      <span className="material-symbols-outlined up-fav-empty-icon">{icon}</span>
      <p className="up-fav-empty-title">{titulo}</p>
      <p className="up-fav-empty-sub">{sub}</p>
    </div>
  )
}

export default function UsuarioPage() {
  const { user, perfil, salvarPerfil, sair } = useAuth()
  const [params]                    = useSearchParams()
  const secaoPedida                 = MENU.find(m => m.id === params.get('secao'))?.id // ex: /perfil?secao=pedidos
  const [secao, setSecao]           = useState(secaoPedida ?? 'dados')
  const [mobileSub, setMobileSub]   = useState(secaoPedida ?? null) // null = lista mobile principal
  const [form, setForm]             = useState(() =>
    Object.fromEntries([...CAMPOS_DADOS, 'endereco'].map(c => [c, perfil[c] ?? '']))
  )
  const [salvo, setSalvo]           = useState(null) // { ok, msg }
  const navigate = useNavigate()

  const { favoritos } = useFavoritos()

  function handleChange(e) {
    const { name, value } = e.target
    setSalvo(null)
    setForm(p => ({ ...p, [name]: name === 'telefone' ? formatarTelefone(value) : value }))
  }

  async function salvar(e, campos) {
    e.preventDefault()
    try {
      await salvarPerfil(Object.fromEntries(campos.map(c => [c, form[c].trim()])))
      setSalvo({ ok: true, msg: 'Alterações salvas.' })
    } catch (erro) {
      setSalvo({ ok: false, msg: mensagemDeErro(erro) })
    }
  }

  async function virarParceiro() {
    await sair()
    navigate('/login?cadastro=farmacia')
  }

  const avisoSalvar = salvo && <p className={salvo.ok ? 'msg-ok' : 'msg-erro'} role="status">{salvo.msg}</p>

  /* ─── painel de conteúdo (shared desktop + mobile-sub) ─── */
  function conteudo(s) {
    if (s === 'dados') return (
      <div className="up-content-inner">
        <h2 className="up-content-title">Meus dados</h2>
        <form className="up-dados-form" onSubmit={e => salvar(e, CAMPOS_DADOS)}>
          <div className="up-row2">
            <div className="up-field"><label>NOME</label><input type="text" name="nome" required maxLength={80} value={form.nome} onChange={handleChange} /></div>
            <div className="up-field"><label>SOBRENOME</label><input type="text" name="sobrenome" maxLength={80} value={form.sobrenome} onChange={handleChange} /></div>
          </div>
          <div className="up-field"><label>E-MAIL</label><input type="email" value={user.email} readOnly /></div>
          <div className="up-row2">
            <div className="up-field"><label>CPF</label><input type="text" name="cpf" maxLength={14} inputMode="numeric" value={form.cpf} onChange={handleChange} /></div>
            <div className="up-field">
              <label>GÊNERO</label>
              <select name="genero" value={form.genero} onChange={handleChange}>
                <option value="">Selecionar</option>
                <option>Masculino</option><option>Feminino</option>
                <option>Outro</option><option>Prefiro não informar</option>
              </select>
            </div>
          </div>
          <div className="up-row2">
            <div className="up-field"><label>DATA DE NASCIMENTO</label><input type="date" name="nascimento" value={form.nascimento} onChange={handleChange} /></div>
            <div className="up-field"><label>TELEFONE / WHATSAPP</label><input type="tel" name="telefone" value={form.telefone} onChange={handleChange} /></div>
          </div>
          {avisoSalvar}
          <button className="up-salvar" type="submit">Salvar alterações</button>
        </form>
      </div>
    )

    if (s === 'enderecos') return (
      <div className="up-content-inner">
        <h2 className="up-content-title">Endereço</h2>
        <form className="up-dados-form" onSubmit={e => salvar(e, ['endereco'])}>
          <div className="up-field"><label>ENDEREÇO DE ENTREGA</label><input type="text" name="endereco" placeholder="Rua, número, bairro, cidade" maxLength={200} value={form.endereco} onChange={handleChange} /></div>
          {avisoSalvar}
          <button className="up-salvar" type="submit">Salvar endereço</button>
        </form>
      </div>
    )

    if (s === 'pedidos') return (
      <div className="up-content-inner">
        <h2 className="up-content-title">Pedidos</h2>
        <MeusPedidos vazio={<Vazio icon="receipt_long" titulo="Nenhum pedido ainda" sub="Suas compras vão aparecer aqui." />} />
      </div>
    )

    if (s === 'cartoes') return (
      <div className="up-content-inner">
        <h2 className="up-content-title">Cartões</h2>
        <Vazio icon="credit_card" titulo="Nenhum cartão salvo" sub="O pagamento é feito direto à farmácia, na entrega ou na retirada." />
      </div>
    )


    if (s === 'favoritos') return (
      <div className="up-content-inner">
        <h2 className="up-content-title">Favoritos</h2>
        {favoritos.length === 0 ? (
          <div className="up-fav-empty">
            <span className="material-symbols-outlined up-fav-empty-icon">favorite_border</span>
            <p className="up-fav-empty-title">Nenhum favorito ainda</p>
            <p className="up-fav-empty-sub">Toque no coração de qualquer produto para salvá-lo aqui.</p>
            <Link to="/categoria" className="up-fav-btn">Explorar produtos</Link>
          </div>
        ) : (
          <div className="up-fav-grid">
            {favoritos.map(p => (
              <ProductCard key={p.id} {...p} />
            ))}
          </div>
        )}
      </div>
    )

    if (s === 'config') return (
      <div className="up-content-inner">
        <h2 className="up-content-title">Configurações</h2>
        {[
          { icon: 'notifications', label: 'Notificações por e-mail',     desc: 'Receba atualizações dos seus pedidos' },
          { icon: 'sms',           label: 'Notificações por SMS',        desc: 'Alertas sobre entrega e promoções' },
          { icon: 'local_offer',   label: 'Ofertas personalizadas',      desc: 'Promoções baseadas no seu histórico' },
        ].map((c, i) => (
          <div key={i} className="up-config-row">
            <span className="material-symbols-outlined up-item-icon">{c.icon}</span>
            <div className="up-config-text">
              <p className="up-config-label">{c.label}</p>
              <p className="up-config-desc">{c.desc}</p>
            </div>
            <label className="toggle-switch">
              <input type="checkbox" defaultChecked={i === 0} />
              <span className="toggle-slider" />
            </label>
          </div>
        ))}
      </div>
    )

    if (s === 'parceiro') {
      const BENEFICIOS = [
        { icon: 'trending_up',    titulo: 'Mais vendas',       desc: 'Aumente seu alcance local e venda para clientes que ainda não conhecem sua farmácia.' },
        { icon: 'local_shipping', titulo: 'Entregas rápidas',  desc: 'Infraestrutura de entrega já pronta. Você foca em vender, a gente cuida do resto.' },
        { icon: 'payments',       titulo: 'Repasse rápido',    desc: 'Receba o valor das suas vendas em até 2 dias úteis, direto na conta da farmácia.' },
        { icon: 'bar_chart',      titulo: 'Relatórios',        desc: 'Acompanhe vendas, pedidos e desempenho em tempo real pelo painel administrativo.' },
      ]

      return (
        <div className="up-content-inner">
          <div className="parceiro-hero">
            <img src="/img/weiva/icon.png" alt="Weiva" className="parceiro-hero-icon" />
            <h1>Cadastre sua farmácia na Weiva!</h1>
            <p>Leve seus produtos a milhares de clientes na região. Rápido, simples e sem burocracia.</p>
          </div>
          <div className="parceiro-beneficios">
            {BENEFICIOS.map((b, i) => (
              <div key={i} className="parceiro-card">
                <div className="parceiro-card-icon">
                  <span className="material-symbols-outlined">{b.icon}</span>
                </div>
                <div>
                  <p className="parceiro-card-titulo">{b.titulo}</p>
                  <p className="parceiro-card-desc">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="parceiro-cta">
            <button className="parceiro-btn" onClick={virarParceiro}>
              <span className="material-symbols-outlined">storefront</span>
              Quero ser parceiro
            </button>
            <p className="parceiro-cta-sub">A farmácia tem uma conta própria, com outro e-mail. Você vai sair desta conta para criar a nova.</p>
          </div>
        </div>
      )
    }

    return null
  }

  /* ─── MOBILE: lista principal ─── */
  const mobileLista = () => (
    <>
      <header className="perfil-header-top">
        <button className="perfil-back" onClick={() => navigate(-1)}>
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1>Conta</h1>
      </header>
      <div className="perfil-hero">
        <div className="perfil-avatar-wrap">
          <img src="/img/weiva/default-avatar.jpg" alt="avatar" className="perfil-avatar" />
        </div>
        <p className="perfil-nome">{perfil.nome}</p>
      </div>
      <div className="perfil-lista">
        <p className="perfil-grupo-label">MINHA CONTA</p>
        {MENU.map(m => (
          <button key={m.id} className="perfil-item" onClick={() => { setSalvo(null); setMobileSub(m.id) }}>
            <span className="material-symbols-outlined perfil-item-icon">{m.icon}</span>
            <span className="perfil-item-label">{m.label}</span>
            <span className="material-symbols-outlined perfil-chevron">chevron_right</span>
          </button>
        ))}
        <p className="perfil-grupo-label">NEGÓCIOS</p>
        <button className="perfil-item destaque" onClick={() => setMobileSub('parceiro')}>
          <span className="material-symbols-outlined perfil-item-icon">storefront</span>
          <span className="perfil-item-label">Seja um parceiro</span>
          <span className="material-symbols-outlined perfil-chevron">chevron_right</span>
        </button>
        <div className="perfil-divisor" />
        <button className="perfil-item sair" onClick={sair}>
          <span className="material-symbols-outlined perfil-item-icon">logout</span>
          <span className="perfil-item-label">Sair</span>
          <span className="material-symbols-outlined perfil-chevron">chevron_right</span>
        </button>
      </div>
      <NavMobileBottom />
    </>
  )

  /* ─── MOBILE: subpágina ─── */
  const mobileSubpagina = () => (
    <>
      <header className="perfil-header-top">
        <button className="perfil-back" onClick={() => setMobileSub(null)}>
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1>{MENU.find(m => m.id === mobileSub)?.label ?? 'Conta'}</h1>
      </header>
      <div className="up-mobile-sub-wrap">{conteudo(mobileSub)}</div>
      <NavMobileBottom />
    </>
  )

  return (
    <>
      {/* ══════════ DESKTOP ══════════ */}
      <div className="up-desktop">
        <Header />

        {/* Topo: avatar + nome + editar foto */}
        <div className="up-top-bar">
          <div className="up-top-inner">
            <img src="/img/weiva/default-avatar.jpg" alt="avatar" className="up-top-avatar" />
            <p className="up-top-nome">{perfil.nome}</p>
            <button className="up-editar-foto-btn">
              <span className="material-symbols-outlined">edit</span>
              Editar foto
            </button>
          </div>
        </div>

        {/* Layout 2 colunas */}
        <div className="up-layout">

          {/* SIDEBAR */}
          <aside className="up-sidebar">
            {MENU.map(m => (
              <button
                key={m.id}
                className={`up-sidebar-item ${secao === m.id ? 'ativo' : ''}`}
                onClick={() => { setSalvo(null); setSecao(m.id) }}
              >
                <span className="material-symbols-outlined">{m.icon}</span>
                {m.label}
              </button>
            ))}
            <hr className="up-sidebar-hr" />
            <button className="up-sidebar-item destaque" onClick={() => setSecao('parceiro')}>
              <span className="material-symbols-outlined">storefront</span>
              Seja um parceiro
            </button>
            <hr className="up-sidebar-hr" />
            <button className="up-sidebar-item sair" onClick={sair}>
              <span className="material-symbols-outlined">logout</span>
              Sair
            </button>
          </aside>

          {/* CONTEÚDO */}
          <main className="up-main">
            {conteudo(secao)}
          </main>
        </div>
      </div>

      {/* ══════════ MOBILE ══════════ */}
      <div className="up-mobile">
        {mobileSub ? mobileSubpagina() : mobileLista()}
      </div>
    </>
  )
}
