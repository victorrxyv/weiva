import { useState } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth, mensagemDeErro } from '../contexts/AuthContext.jsx'
import { firebaseConfigurado } from '../firebase.js'
import { buscarCep, cnpjValido, formatarCep, formatarCnpj, formatarTelefone, limparCnpj, soDigitos } from '../utils/validacoes.js'

const MASCARAS = {
  cnpj: formatarCnpj,
  telefone: formatarTelefone,
  cep: formatarCep,
  uf: v => v.replace(/[^a-z]/gi, '').slice(0, 2).toUpperCase(),
}

const CAMPOS_CONSUMIDOR = [
  { name: 'nome', label: 'Nome', placeholder: 'Ex: João', autoComplete: 'name', maxLength: 80 },
  { name: 'endereco', label: 'Endereço (opcional)', placeholder: 'Ex: Rua das Flores, N° 19', required: false, maxLength: 200 },
]

const CAMPOS_FARMACIA = [
  { name: 'nome', label: 'Nome da farmácia', placeholder: 'Ex: Farmácia Central', largo: true, maxLength: 80 },
  { name: 'cnpj', label: 'CNPJ', placeholder: '00.000.000/0001-00' },
  { name: 'telefone', label: 'Telefone / WhatsApp', placeholder: '(85) 99999-9999', type: 'tel' },
  { name: 'cep', label: 'CEP', placeholder: '00000-000', inputMode: 'numeric' },
  { name: 'endereco', label: 'Endereço', placeholder: 'Rua, número, bairro', maxLength: 200 },
  { name: 'cidade', label: 'Cidade', placeholder: 'Ex: Tauá', maxLength: 80 },
  { name: 'uf', label: 'Estado', placeholder: 'CE' },
  { name: 'responsavel', label: 'Responsável técnico', placeholder: 'Nome do farmacêutico', maxLength: 80 },
  { name: 'crf', label: 'CRF', placeholder: 'Número do CRF', maxLength: 20 },
]

function Campo({ label, largo, required = true, type = 'text', ...input }) {
  return (
    <label className={`lg-campo ${largo ? 'largo' : ''}`}>
      <span>{label}</span>
      <input type={type} required={required} {...input} />
    </label>
  )
}

function validar(tipo, form) {
  if (!form.nome.trim()) return 'Preencha o nome.'
  if (tipo !== 'farmacia') return ''
  if (!cnpjValido(form.cnpj)) return 'Esse CNPJ não é válido. Confira os números.'
  if (soDigitos(form.telefone).length < 10) return 'Informe o telefone com DDD.'
  if (soDigitos(form.cep).length !== 8) return 'O CEP precisa ter 8 dígitos.'
  if (form.uf.length !== 2) return 'Informe a sigla do estado, como CE.'
  if (['endereco', 'cidade', 'responsavel', 'crf'].some(c => !form[c].trim())) return 'Preencha todos os campos.'
  return ''
}

export default function LoginPage() {
  const { user, perfil, carregando, erro: erroConta, painel, entrar, entrarComGoogle, recuperarSenha, sair, cadastrar } = useAuth()
  const { state } = useLocation()
  const [params, setParams] = useSearchParams()
  const [animating, setAnimating] = useState(false)
  const [enviando, setEnviando] = useState('') // '', 'novo' ou 'completar'
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [form, setForm] = useState({
    nome: '', email: '', senha: '', endereco: '', cnpj: '', telefone: '',
    cep: '', cidade: '', uf: '', responsavel: '', crf: '',
  })

  // conta criada, mas ainda sem perfil: falta dizer se é consumidor ou farmácia
  const completando = Boolean(user) && !perfil && !carregando && !erroConta && enviando !== 'novo'
  const isLogin = !completando && !params.has('cadastro')
  const tipo = params.get('cadastro') === 'farmacia' ? 'farmacia' : 'consumidor'

  function irPara(cadastro) {
    setErro('')
    setAviso('')
    setParams(cadastro ? { cadastro } : {}, { replace: true, state })
  }

  function toggleForm() {
    setAnimating(true)
    setTimeout(() => {
      irPara(isLogin ? 'consumidor' : null)
      setAnimating(false)
    }, 300)
  }

  async function handleChange(e) {
    const { name } = e.target
    const value = MASCARAS[name]?.(e.target.value) ?? e.target.value
    setForm(prev => ({ ...prev, [name]: value }))
    if (name !== 'cep' || value.length !== 9 || value === form.cep) return
    const achado = await buscarCep(value).catch(() => null) // sem resposta, a pessoa digita
    if (achado) setForm(prev => prev.cep === value
      ? { ...prev, cidade: achado.cidade, uf: achado.uf, endereco: prev.endereco || achado.endereco }
      : prev)
  }

  async function executar(acao) {
    setErro('')
    setAviso('')
    if (!firebaseConfigurado) {
      setErro('O login ainda não foi configurado neste site.')
      return
    }
    setEnviando(completando ? 'completar' : 'novo')
    try {
      await acao()
    } catch (e) {
      const cancelou = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)
      if (!cancelou) setErro(mensagemDeErro(e))
    } finally {
      setEnviando('')
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    const email = form.email.trim()
    if (isLogin) return executar(() => entrar(email, form.senha))

    const invalido = validar(tipo, form)
    if (invalido) { setErro(invalido); return }
    const t = campo => form[campo].trim()
    return executar(() => cadastrar({
      tipo,
      email,
      senha: form.senha,
      conta: tipo === 'farmacia' ? { nome: t('nome') } : { nome: t('nome'), endereco: t('endereco') },
      farmacia: tipo === 'farmacia' && {
        nome: t('nome'), cnpj: limparCnpj(form.cnpj), telefone: form.telefone, cep: soDigitos(form.cep),
        endereco: t('endereco'), cidade: t('cidade'), uf: form.uf, responsavel: t('responsavel'), crf: t('crf'),
      },
    }))
  }

  function esqueciSenha() {
    if (!form.email.trim()) { setErro('Digite seu e-mail acima e clique de novo.'); return }
    executar(async () => {
      await recuperarSenha(form.email.trim())
      setAviso('Se existir uma conta com esse e-mail, enviamos um link para criar outra senha.')
    })
  }

  if (perfil && !enviando) {
    return <Navigate to={state?.de ?? painel ?? '/'} replace />
  }

  const campos = tipo === 'farmacia' ? CAMPOS_FARMACIA : CAMPOS_CONSUMIDOR
  const titulo = completando ? 'Complete seu cadastro' : isLogin ? 'Conectar à Weiva!' : 'Cadastre-se na Weiva!'
  const pedido = !isLogin && tipo === 'farmacia'
  const textoBotao = pedido ? 'Enviar para análise' : completando ? 'Concluir cadastro' : isLogin ? 'Entrar' : 'Cadastrar'

  return (
    <main className="login-main">
      {/* LEFT */}
      <div className="container-left">
        <img src="/img/weiva/logo.png" alt="logo" />
        <h1>O seu caminho para uma <br /> saúde <span>conectada!</span></h1>
        <div className="descr-container">
          <div className="desc">
            <span><i className="fa-solid fa-bag-shopping" /></span>
            <h3><em>Milhares de produtos</em><br />das melhores marcas.</h3>
          </div>
          <div className="desc">
            <span><i className="fa-solid fa-tags" /></span>
            <h3><em>Promoções exclusivas!</em><br />melhores preços.</h3>
          </div>
          <div className="desc">
            <span><i className="fa-solid fa-truck-fast" /></span>
            <h3><em>Mais agilidade</em><br />nas entregas.</h3>
          </div>
          <div className="desc">
            <span><i className="fa-solid fa-user-shield" /></span>
            <h3><em>Segurança garantida</em><br />em todas as etapas.</h3>
          </div>
        </div>
      </div>

      {/* RIGHT */}
      <div className="container-right">
        <div className={`form-box ${animating ? 'fade' : ''} ${pedido ? 'larga' : ''}`}>
          <h1>{titulo}</h1>

          {!isLogin && (
            <div className="lg-tipos" role="group" aria-label="Tipo de conta">
              {[['consumidor', 'person', 'Consumidor'], ['farmacia', 'storefront', 'Farmácia']].map(([id, icon, label]) => (
                <button
                  key={id} type="button" aria-pressed={tipo === id}
                  className={`lg-tipo ${tipo === id ? 'ativo' : ''}`}
                  onClick={() => irPara(id)}
                >
                  <span className="material-symbols-outlined">{icon}</span>
                  {label}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="lg-campos">
              {!isLogin && campos.map(c => (
                <Campo key={c.name} {...c} value={form[c.name]} onChange={handleChange} />
              ))}
              {!completando && (
                <>
                  <Campo
                    label="Email" type="email" name="email" placeholder="Ex: joao@gmail.com" autoComplete="email"
                    value={form.email} onChange={handleChange}
                  />
                  <Campo
                    label="Senha" type="password" name="senha" placeholder="********" minLength={isLogin ? undefined : 6}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    value={form.senha} onChange={handleChange}
                  />
                </>
              )}
            </div>

            {pedido && <p className="lg-nota">A Weiva confere os dados antes de liberar a farmácia na vitrine.</p>}
            {isLogin && <button className="lg-link" type="button" onClick={esqueciSenha}>Esqueci minha senha</button>}
            {(erro || erroConta) && <p className="msg-erro" role="alert">{erro || erroConta}</p>}
            {aviso && <p className="msg-ok" role="status">{aviso}</p>}

            <button className="login" type="submit" disabled={Boolean(enviando) || carregando}>
              {enviando ? 'Aguarde…' : textoBotao}
            </button>

            {!completando && (
              <>
                <div className="divider">
                  <div className="line" /><p>OU</p><div className="line" />
                </div>

                <button className="gglogin" type="button" disabled={Boolean(enviando)} onClick={() => executar(entrarComGoogle)}>
                  <img src="/img/weiva/google.webp" alt="" />
                  Continuar com Google
                </button>
              </>
            )}
          </form>

          <div className="toggle">
            {completando ? (
              <><p>Quer usar outra conta?</p> <a onClick={sair}>Sair</a></>
            ) : isLogin ? (
              <><p>Não tem uma conta?</p> <a onClick={toggleForm}>Cadastrar</a></>
            ) : (
              <><p>Já tem uma conta?</p> <a onClick={toggleForm}>Acessar</a></>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
