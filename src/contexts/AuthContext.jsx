import { createContext, useContext, useEffect, useState } from 'react'
import {
  GoogleAuthProvider, createUserWithEmailAndPassword, onAuthStateChanged,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut,
} from 'firebase/auth'
import { doc, onSnapshot, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { auth, db, firebaseConfigurado } from '../firebase.js'
import { normalizar } from '../utils/validacoes.js'

const AuthContext = createContext(null)

// quem não está aqui é consumidor e usa /perfil
const PAINEIS = { farmacia: '/admin', superadmin: '/superadmin' }

const MENSAGENS = {
  'auth/email-already-in-use': 'Já existe uma conta com esse e-mail. Clique em "Acessar" para entrar.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/invalid-email': 'Esse e-mail não é válido.',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/password-does-not-meet-requirements': 'Essa senha é fraca. Use uma mais longa, com letras e números.',
  'auth/user-disabled': 'Essa conta foi desativada.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos e tente de novo.',
  'auth/network-request-failed': 'Sem conexão. Verifique a internet e tente de novo.',
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere os pop-ups e tente de novo.',
  'auth/account-exists-with-different-credential': 'Esse e-mail já tem conta com senha. Entre com e-mail e senha.',
  'auth/operation-not-allowed': 'Esse tipo de login ainda não foi ativado no Firebase.',
  'auth/configuration-not-found': 'O login ainda não foi ativado no Firebase.',
  'permission-denied': 'O banco recusou a operação. Confira os dados e tente de novo.',
  unavailable: 'Sem conexão com o servidor. Tente de novo.',
}

export function mensagemDeErro(erro) {
  return MENSAGENS[erro?.code] ?? 'Algo deu errado. Tente de novo.'
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [perfil, setPerfil] = useState(null) // documento de usuarios/{uid}
  const [carregando, setCarregando] = useState(firebaseConfigurado)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (!auth) return
    let pararPerfil = () => {}
    const pararAuth = onAuthStateChanged(auth, u => {
      pararPerfil()
      setUser(u)
      setPerfil(null)
      setErro('')
      setCarregando(Boolean(u))
      if (!u) return
      pararPerfil = onSnapshot(
        doc(db, 'usuarios', u.uid),
        { includeMetadataChanges: true },
        snap => {
          if (snap.metadata.hasPendingWrites) return // espera o servidor aceitar
          const semServidor = !snap.exists() && snap.metadata.fromCache
          setErro(semServidor ? MENSAGENS.unavailable : '')
          setPerfil(snap.exists() ? snap.data() : null)
          setCarregando(false)
        },
        e => { setErro(mensagemDeErro(e)); setCarregando(false) },
      )
    })
    return () => { pararPerfil(); pararAuth() }
  }, [])

  const entrar = (email, senha) => signInWithEmailAndPassword(auth, email, senha)
  const entrarComGoogle = () => signInWithPopup(auth, new GoogleAuthProvider())
  // não conta a quem pergunta se o e-mail tem cadastro
  const recuperarSenha = email => sendPasswordResetEmail(auth, email)
    .catch(e => { if (e.code !== 'auth/user-not-found') throw e })
  const sair = () => signOut(auth)

  // Se a conta já existe sem perfil (primeiro acesso pelo Google ou cadastro interrompido),
  // só grava o que falta.
  async function cadastrar({ tipo, email, senha, conta, farmacia }) {
    if (!auth.currentUser) await createUserWithEmailAndPassword(auth, email, senha)
    const { uid } = auth.currentUser
    const criadoEm = serverTimestamp()
    const lote = writeBatch(db)
    lote.set(doc(db, 'usuarios', uid), { ...conta, tipo, criadoEm })
    if (tipo === 'farmacia') {
      lote.set(doc(db, 'farmacias', uid), {
        ...farmacia, cidadeBusca: normalizar(farmacia.cidade), status: 'pendente', motivo: '', criadoEm,
      })
    }
    await lote.commit()
    setPerfil({ ...conta, tipo })
  }

  const salvarPerfil = dados => updateDoc(doc(db, 'usuarios', user.uid), dados)

  return (
    <AuthContext.Provider value={{
      user, perfil, carregando, erro, painel: PAINEIS[perfil?.tipo],
      entrar, entrarComGoogle, recuperarSenha, sair, cadastrar, salvarPerfil,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
