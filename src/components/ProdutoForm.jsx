import { useEffect, useRef, useState } from 'react'
import { mensagemDeErro } from '../contexts/AuthContext.jsx'
import { CATEGORIAS, FORMAS, TIPOS } from '../dados/categorias.js'
import { SEM_FOTO, alterarProduto, criarProduto } from '../servicos/loja.js'
import { prepararFoto } from '../utils/foto.js'
import { lerPreco } from '../utils/validacoes.js'

const paraTexto = v => v == null ? '' : v.toFixed(2).replace('.', ',')

function formInicial(p) {
  return {
    nome: p?.nome ?? '', marca: p?.marca ?? '', dosagem: p?.dosagem ?? '',
    categoria: p?.categoria ?? '', tipo: p?.tipo ?? '', forma: p?.forma ?? '',
    preco: paraTexto(p?.preco), precoOriginal: paraTexto(p?.precoOriginal), estoque: String(p?.estoque ?? ''),
    descricao: p?.descricao ?? '', anvisa: p?.anvisa ?? '', receita: p?.receita ?? false, img: p?.img ?? '',
  }
}

// Devolve { dados } prontos para gravar ou { erro }.
function validar(form) {
  const t = campo => form[campo].trim()
  const preco = lerPreco(form.preco)
  const precoOriginal = t('precoOriginal') ? lerPreco(form.precoOriginal) : null
  if (!t('nome') || !t('marca')) return { erro: 'Preencha o nome e a marca.' }
  if (!(preco > 0 && preco <= 100000)) return { erro: 'Informe o preço, como 8,90.' }
  if (precoOriginal !== null && !(precoOriginal > preco && precoOriginal <= 100000)) {
    return { erro: 'O preço antigo precisa ser maior que o preço de venda.' }
  }
  if (!/^\d{1,6}$/.test(t('estoque')) || Number(form.estoque) > 100000) {
    return { erro: 'O estoque precisa ser um número inteiro, de 0 a 100000.' }
  }
  return {
    dados: {
      nome: t('nome'), marca: t('marca'), dosagem: t('dosagem'), categoria: form.categoria,
      tipo: form.tipo, forma: form.forma, descricao: t('descricao'), anvisa: t('anvisa'),
      preco, precoOriginal, estoque: Number(form.estoque), receita: form.receita, img: form.img,
    },
  }
}

export default function ProdutoForm({ uid, produto, onFechar }) {
  const [inicial] = useState(() => formInicial(produto))
  const [form, setForm] = useState(inicial)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const dialogo = useRef(null)

  useEffect(() => { if (!dialogo.current.open) dialogo.current.showModal() }, [])

  function mudar(e) {
    const { name, type, checked, value } = e.target
    setForm(p => ({ ...p, [name]: type === 'checkbox' ? checked : value }))
  }

  async function escolherFoto(e) {
    const arquivo = e.target.files[0]
    e.target.value = ''
    if (!arquivo) return
    setErro('')
    try {
      const img = await prepararFoto(arquivo)
      setForm(p => ({ ...p, img }))
    } catch (falha) {
      setErro(falha.message)
    }
  }

  async function salvar(e) {
    e.preventDefault()
    const { dados, erro: invalido } = validar(form)
    if (invalido) { setErro(invalido); return }
    // Se o estoque não foi mexido aqui, não regrava: pode ter mudado na tabela enquanto o formulário estava aberto.
    if (produto && form.estoque === inicial.estoque) delete dados.estoque
    setErro('')
    setSalvando(true)
    try {
      await (produto ? alterarProduto(produto.id, dados) : criarProduto(uid, dados))
      onFechar()
    } catch (falha) {
      setErro(mensagemDeErro(falha))
      setSalvando(false)
    }
  }

  const texto = (name, label, extra = {}) => (
    <label className="form-group-admin">
      <span>{label}</span>
      <input type="text" name={name} value={form[name]} onChange={mudar} {...extra} />
    </label>
  )
  const lista = (name, label, opcoes, extra = {}) => (
    <label className="form-group-admin">
      <span>{label}</span>
      <select name={name} value={form[name]} onChange={mudar} {...extra}>
        <option value="">{extra.required ? 'Escolha' : 'Não se aplica'}</option>
        {opcoes.map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
      </select>
    </label>
  )

  return (
    <dialog ref={dialogo} className="produto-dialogo" aria-labelledby="produto-titulo" onClose={onFechar}>
      <form onSubmit={salvar}>
        <h2 id="produto-titulo">{produto ? 'Editar produto' : 'Novo produto'}</h2>

        <div className="produto-foto">
          <img src={form.img || SEM_FOTO} alt="" />
          <label className="btn-descartar-admin">
            {form.img ? 'Trocar foto' : 'Escolher foto'}
            <input type="file" accept="image/*" onChange={escolherFoto} />
          </label>
          {form.img && (
            <button type="button" className="lg-link" onClick={() => setForm(p => ({ ...p, img: '' }))}>Remover</button>
          )}
        </div>

        <div className="produto-campos">
          {texto('nome', 'Nome', { required: true, maxLength: 120, placeholder: 'Ex: Dipirona 500mg' })}
          {texto('marca', 'Marca / fabricante', { required: true, maxLength: 60, placeholder: 'Ex: Teuto' })}
          {texto('dosagem', 'Apresentação', { maxLength: 80, placeholder: 'Ex: c/ 20 comprimidos' })}
          {lista('categoria', 'Categoria', CATEGORIAS.map(c => [c.id, c.label]), { required: true })}
          {texto('preco', 'Preço (R$)', { required: true, inputMode: 'decimal', placeholder: '8,90' })}
          {texto('precoOriginal', 'Preço antigo, se em oferta', { inputMode: 'decimal', placeholder: '12,90' })}
          {texto('estoque', 'Estoque (unidades)', { required: true, inputMode: 'numeric', placeholder: '0' })}
          {texto('anvisa', 'Registro ANVISA', { maxLength: 20 })}
          {lista('tipo', 'Tipo de medicamento', TIPOS.map(t => [t, t]))}
          {lista('forma', 'Forma farmacêutica', FORMAS.map(f => [f, f]))}
        </div>

        <label className="form-group-admin">
          <span>Descrição</span>
          <textarea name="descricao" rows={3} maxLength={2000} value={form.descricao} onChange={mudar} />
        </label>
        <label className="produto-receita">
          <input type="checkbox" name="receita" checked={form.receita} onChange={mudar} />
          Exige receita médica
        </label>

        {erro && <p className="msg-erro" role="alert">{erro}</p>}
        <div className="btn-form-admin">
          <button className="btn-primary" type="submit" disabled={salvando}>
            <span className="material-symbols-outlined">save</span>
            {salvando ? 'Salvando…' : produto ? 'Salvar' : 'Lançar produto'}
          </button>
          <button className="btn-descartar-admin" type="button" onClick={onFechar}>Cancelar</button>
        </div>
      </form>
    </dialog>
  )
}
