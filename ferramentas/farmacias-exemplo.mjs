// Cadastra duas farmácias de exemplo em Tauá e, quando o superadmin aprovar, lança os produtos delas.
// Passa pelo mesmo caminho do site, com as mesmas regras. Se parar no meio, é só rodar de novo:
// o que já existe fica como está, menos a foto, que é trocada pela atual.
//   npm run exemplos                  projeto do .env.local
//   npm run exemplos seu@email        o mesmo, sem perguntar o e-mail
//   npm run exemplos -- --emulador    emulador local
import { readFile } from 'node:fs/promises'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword } from 'firebase/auth'
import {
  addDoc, collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, onSnapshot, query,
  serverTimestamp, updateDoc, where, writeBatch,
} from 'firebase/firestore'

const emulador = process.argv.includes('--emulador')
process.loadEnvFile(emulador ? '.env.emulador' : '.env.local')
const config = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
}

const AVISO = 'Produto de exemplo, só para demonstração.'
const FOTO = `data:image/jpeg;base64,${await readFile(new URL('./foto-exemplo.jpg', import.meta.url), 'base64')}`
const FARMACIAS = [
  {
    nome: 'Farmácia Exemplo do Centro', cnpj: '11222333000262', telefone: '(88) 0000-0001',
    endereco: 'Endereço de exemplo, s/n, Centro', horario: 'Seg–Sáb 7h–22h, Dom 8h–20h',
    produtos: [
      { nome: 'Dipirona Monoidratada 500mg', dosagem: 'c/ 20 comprimidos', categoria: 'analgesicos', forma: 'Comprimido', preco: 8.9, precoOriginal: 12.9, estoque: 40 },
      { nome: 'Paracetamol 750mg', dosagem: 'c/ 20 comprimidos', categoria: 'analgesicos', forma: 'Comprimido', preco: 11.5, estoque: 35 },
      { nome: 'Amoxicilina 500mg', dosagem: 'c/ 21 cápsulas', categoria: 'antibioticos', forma: 'Cápsula', preco: 28.9, precoOriginal: 36.9, estoque: 12, receita: true },
      { nome: 'Losartana Potássica 50mg', dosagem: 'c/ 30 comprimidos', categoria: 'medicamentos', forma: 'Comprimido', preco: 9.9, estoque: 25, receita: true },
      { nome: 'Vitamina C 1g Efervescente', marca: 'Exemplo', dosagem: 'c/ 30 comprimidos', categoria: 'vitaminas', forma: 'Comprimido', preco: 19.9, precoOriginal: 24.9, estoque: 30 },
      { nome: 'Protetor Solar Corporal FPS 50', marca: 'Exemplo', dosagem: '200 ml', categoria: 'cosmeticos', preco: 39.9, estoque: 15 },
      { nome: 'Fralda Descartável Tamanho M', marca: 'Exemplo', dosagem: 'c/ 40 unidades', categoria: 'bebe', preco: 44.9, precoOriginal: 52.9, estoque: 18 },
    ],
  },
  {
    nome: 'Drogaria Exemplo do Sertão', cnpj: '11222333000343', telefone: '(88) 0000-0002',
    endereco: 'Endereço de exemplo, s/n, Centro', horario: 'Todos os dias, 7h–21h',
    produtos: [
      { nome: 'Ibuprofeno 400mg', dosagem: 'c/ 10 cápsulas', categoria: 'analgesicos', forma: 'Cápsula', preco: 14.9, estoque: 28 },
      { nome: 'Dipirona Gotas 500mg/ml', dosagem: '20 ml', categoria: 'analgesicos', forma: 'Líquido', preco: 6.9, estoque: 32 },
      { nome: 'Azitromicina 500mg', dosagem: 'c/ 3 comprimidos', categoria: 'antibioticos', forma: 'Comprimido', preco: 17.9, estoque: 10, receita: true },
      { nome: 'Vitamina D 2.000 UI', marca: 'Exemplo', dosagem: 'c/ 30 cápsulas', categoria: 'vitaminas', forma: 'Cápsula', preco: 27.9, precoOriginal: 34.9, estoque: 22 },
      { nome: 'Hidratante Corporal', marca: 'Exemplo', dosagem: '400 ml', categoria: 'beleza', preco: 22.9, estoque: 16 },
      { nome: 'Sabonete Líquido Antisséptico', marca: 'Exemplo', dosagem: '250 ml', categoria: 'higiene', preco: 13.9, precoOriginal: 17.9, estoque: 26 },
      { nome: 'Whey Protein Baunilha', marca: 'Exemplo', dosagem: '900 g', categoria: 'vida', preco: 89.9, precoOriginal: 109.9, estoque: 8 },
    ],
  },
]

let mudo = false // enquanto a senha é digitada
const perguntas = createInterface({
  input: process.stdin,
  output: new Writable({ write(texto, _, pronto) { if (!mudo) process.stdout.write(texto); pronto() } }),
  terminal: process.stdin.isTTY,
})
// repete a pergunta até a resposta servir
async function perguntar(texto, serve, dica, esconder = false) {
  for (;;) {
    if (esconder) process.stdout.write(texto)
    mudo = esconder
    const resposta = await perguntas.question(esconder ? '' : texto)
    mudo = false
    if (esconder) console.log()
    if (serve(resposta)) return resposta
    console.log(dica)
  }
}
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const email = process.argv.slice(2).find(a => EMAIL.test(a)) ?? (await perguntar(
  'Seu e-mail completo, com @ (ex: voce@gmail.com): ',
  r => EMAIL.test(r.trim()),
  'Faltou uma parte do e-mail. Digite inteiro, como voce@gmail.com.',
)).trim()
const [usuario, dominio] = email.split('@')

const contas = FARMACIAS.map(({ produtos, ...farmacia }, i) => {
  const app = initializeApp(config, `farmacia${i + 1}`)
  const conta = { farmacia, produtos, auth: getAuth(app), db: getFirestore(app), email: `${usuario}+farmacia${i + 1}@${dominio}` }
  if (emulador) {
    connectAuthEmulator(conta.auth, 'http://127.0.0.1:19199', { disableWarnings: true })
    connectFirestoreEmulator(conta.db, '127.0.0.1', 18180)
  }
  return conta
})

// na primeira vez cria as contas; depois, entra nelas
async function entrar() {
  for (;;) {
    const senha = await perguntar(
      'Senha das duas farmácias (se for a primeira vez, crie uma; não aparece na tela): ',
      r => r.length >= 6,
      'A senha precisa ter pelo menos 6 caracteres.',
      true,
    )
    try {
      // uma de cada vez: com a senha errada, para na primeira e não cria a outra
      for (const { auth, email } of contas) {
        await createUserWithEmailAndPassword(auth, email, senha).catch(e => {
          if (e.code !== 'auth/email-already-in-use') throw e
          return signInWithEmailAndPassword(auth, email, senha)
        })
      }
      return
    } catch (e) {
      if (!['auth/invalid-credential', 'auth/wrong-password'].includes(e.code)) throw e
      console.log('Essa não é a senha usada quando as farmácias foram criadas. Tente de novo.')
    }
  }
}

async function montar({ farmacia, produtos, auth, db, email }) {
  const { uid } = auth.currentUser
  const ref = doc(db, 'farmacias', uid)
  if (!(await getDoc(ref)).exists()) {
    const criadoEm = serverTimestamp()
    const lote = writeBatch(db)
    lote.set(doc(db, 'usuarios', uid), { tipo: 'farmacia', nome: farmacia.nome, criadoEm })
    lote.set(ref, {
      ...farmacia, cep: '63660000', cidade: 'Tauá', cidadeBusca: 'taua', uf: 'CE',
      responsavel: 'Responsável de exemplo', crf: 'CE 00000', status: 'pendente', motivo: '', criadoEm,
    })
    await lote.commit()
  }
  console.log(`${farmacia.nome}: login ${email}`)

  await new Promise((aprovada, falhou) => {
    let avisou = false
    const parar = onSnapshot(ref, s => {
      const { status } = s.data()
      if (status === 'aprovada') { parar(); aprovada() }
      else if (!avisou) { avisou = true; console.log(`${farmacia.nome}: esperando você aprovar em /superadmin…`) }
    }, falhou)
  })

  const lista = collection(db, 'produtos')
  const docs = (await getDocs(query(lista, where('farmaciaUid', '==', uid)))).docs
  for (const p of produtos) {
    const existente = docs.find(d => d.data().nome === p.nome)
    if (!existente) {
      await addDoc(lista, {
        marca: 'Genérico', tipo: p.marca ? '' : 'Genérico', forma: '', precoOriginal: null, receita: false, ...p,
        descricao: AVISO, anvisa: '', img: FOTO,
        farmaciaUid: uid, ativo: true, criadoEm: serverTimestamp(),
      })
    } else if (existente.data().img !== FOTO) {
      await updateDoc(existente.ref, { img: FOTO })
    }
  }
  console.log(`${farmacia.nome}: ${produtos.length} produtos na vitrine`)
}

try {
  await entrar()
  perguntas.close()
  await Promise.all(contas.map(montar))
  console.log('Pronto.')
  process.exit(0)
} catch (e) {
  console.error(`Não deu certo: ${e.code ?? e.message}`)
  process.exit(1)
}
