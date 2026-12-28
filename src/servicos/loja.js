import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, increment, limit, onSnapshot,
  query, serverTimestamp, updateDoc, where, writeBatch,
} from 'firebase/firestore'
import { db, firebaseConfigurado } from '../firebase.js'
import { FARMACIA_EXEMPLO, PRODUTOS_EXEMPLO } from '../dados/exemplos.js'
import { normalizar } from '../utils/validacoes.js'

export const SEM_FOTO = '/img/weiva/sem-foto.svg'

const recentesPrimeiro = (a, b) => (b.criadoEm?.toMillis() ?? Infinity) - (a.criadoEm?.toMillis() ?? Infinity) || 0

function paraVitrine(produto, farmacia) {
  return {
    ...produto,
    img: produto.img || SEM_FOTO,
    farmacia: farmacia.nome,
    farmaciaLocal: `${farmacia.cidade}, ${farmacia.uf}`,
  }
}

// ── Vitrine ── farmácias da cidade informada no CEP (ou todas, sem CEP) e o que elas vendem.
export async function carregarVitrine(regiao) {
  if (!firebaseConfigurado) return { farmacias: [FARMACIA_EXEMPLO], produtos: PRODUTOS_EXEMPLO }

  const [cidade, uf] = regiao ? regiao.split(',').map(s => s.trim()) : []
  const filtro = [where('status', '==', 'aprovada')]
  if (cidade) filtro.push(where('cidadeBusca', '==', normalizar(cidade)))
  const docs = (await getDocs(query(collection(db, 'farmacias'), ...filtro, limit(90)))).docs
  const farmacias = docs.map(d => ({ id: d.id, ...d.data() })).filter(f => !uf || f.uf === uf)

  // o "in" do Firestore aceita até 30 valores por consulta
  const grupos = []
  for (let i = 0; i < farmacias.length; i += 30) grupos.push(farmacias.slice(i, i + 30))
  const respostas = await Promise.all(grupos.map(g =>
    getDocs(query(collection(db, 'produtos'), where('farmaciaUid', 'in', g.map(f => f.id)), limit(200)))
  ))
  const porId = Object.fromEntries(farmacias.map(f => [f.id, f]))
  const produtos = respostas
    .flatMap(r => r.docs.map(d => ({ id: d.id, ...d.data() })))
    .filter(p => p.ativo)
    .sort(recentesPrimeiro)
    .map(p => paraVitrine(p, porId[p.farmaciaUid]))
  return { farmacias, produtos }
}

export async function buscarFarmacia(id) {
  if (!firebaseConfigurado) return id === FARMACIA_EXEMPLO.id ? FARMACIA_EXEMPLO : null
  try {
    const snap = await getDoc(doc(db, 'farmacias', id))
    return snap.exists() ? { id, ...snap.data() } : null
  } catch (e) {
    if (e.code === 'permission-denied') return null // ainda não aprovada
    throw e
  }
}

export async function buscarProduto(id) {
  const snap = await getDoc(doc(db, 'produtos', id))
  if (!snap.exists() || !snap.data().ativo) return null
  const farmacia = await buscarFarmacia(snap.data().farmaciaUid)
  return farmacia && paraVitrine({ id, ...snap.data() }, farmacia)
}

export async function produtosDaFarmacia(farmacia) {
  if (!firebaseConfigurado) return PRODUTOS_EXEMPLO.slice(0, 6)
  const snap = await getDocs(query(collection(db, 'produtos'), where('farmaciaUid', '==', farmacia.id)))
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .filter(p => p.ativo)
    .sort(recentesPrimeiro)
    .map(p => paraVitrine(p, farmacia))
}

// ── Painel da farmácia ──
export function ouvirMinhaFarmacia(uid, aoMudar, aoFalhar) {
  return onSnapshot(doc(db, 'farmacias', uid), s => aoMudar(s.exists() ? s.data() : null), aoFalhar)
}

export function ouvirMeusProdutos(uid, aoMudar, aoFalhar) {
  return onSnapshot(
    query(collection(db, 'produtos'), where('farmaciaUid', '==', uid)),
    s => aoMudar(s.docs.map(d => ({ id: d.id, ...d.data() })).sort(recentesPrimeiro)),
    aoFalhar,
  )
}

// Dados conferidos na análise: mudar um deles manda a farmácia para nova análise.
export function precisaAnalise(atual, novo) {
  return atual.status !== 'aprovada' || ['nome', 'cnpj', 'responsavel', 'crf'].some(c => atual[c] !== novo[c])
}

export function salvarMinhaFarmacia(uid, atual, dados) {
  const analise = precisaAnalise(atual, dados) ? { status: 'pendente', motivo: '' } : {}
  const lote = writeBatch(db)
  lote.update(doc(db, 'farmacias', uid), { ...dados, ...analise, cidadeBusca: normalizar(dados.cidade) })
  lote.update(doc(db, 'usuarios', uid), { nome: dados.nome })
  return lote.commit()
}

export function criarProduto(uid, dados) {
  return addDoc(collection(db, 'produtos'), {
    ...dados, farmaciaUid: uid, ativo: true, criadoEm: serverTimestamp(),
  })
}

export const alterarProduto = (id, dados) => updateDoc(doc(db, 'produtos', id), dados)
export const somarEstoque = (id, delta) => updateDoc(doc(db, 'produtos', id), { estoque: increment(delta) })
export const excluirProduto = id => deleteDoc(doc(db, 'produtos', id))

// ── Painel do superadmin ──
export function ouvirFarmacias(aoMudar, aoFalhar) {
  return onSnapshot(
    collection(db, 'farmacias'),
    s => aoMudar(s.docs.map(d => ({ id: d.id, ...d.data() })).sort(recentesPrimeiro)),
    aoFalhar,
  )
}

export const analisarFarmacia = (id, status, motivo = '') => updateDoc(doc(db, 'farmacias', id), { status, motivo })
