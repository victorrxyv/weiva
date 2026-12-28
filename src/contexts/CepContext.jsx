import { createContext, useContext, useState } from 'react'

const CepContext = createContext(null)

export function CepProvider({ children }) {
  const [regiao, setRegiao] = useState(() => localStorage.getItem('cep_cidade')) // "Tauá, CE" ou null
  const [modalAberto, setModalAberto] = useState(false)

  function abrirModal() { setModalAberto(true) }
  function fecharModal() { setModalAberto(false) }
  function salvarCidade(cidade) {
    setRegiao(cidade)
    localStorage.setItem('cep_cidade', cidade)
  }

  return (
    <CepContext.Provider value={{ regiao, cidadeCep: regiao || 'Informe seu CEP', modalAberto, abrirModal, fecharModal, salvarCidade }}>
      {children}
    </CepContext.Provider>
  )
}

export function useCep() {
  return useContext(CepContext)
}
