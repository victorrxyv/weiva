import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useCep } from './CepContext.jsx'
import { carregarVitrine } from '../servicos/loja.js'

const VitrineContext = createContext(null)
const VAZIA = { farmacias: [], produtos: [] }

export function VitrineProvider({ children }) {
  const { regiao } = useCep()
  const [vitrine, setVitrine] = useState({ ...VAZIA, regiao: undefined })
  const [erro, setErro] = useState(false)
  const pedido = useRef(0)

  const atualizar = useCallback(async () => {
    const atual = ++pedido.current
    setErro(false)
    try {
      const dados = await carregarVitrine(regiao)
      if (atual !== pedido.current) return // o CEP mudou no meio do caminho
      setVitrine({ ...dados, regiao })
    } catch {
      if (atual === pedido.current) setErro(true)
    }
  }, [regiao])

  // ao trocar de cidade, não mostra os produtos da anterior
  const pronta = vitrine.regiao === regiao
  const { farmacias, produtos } = pronta ? vitrine : VAZIA

  return (
    <VitrineContext.Provider value={{ farmacias, produtos, carregando: !pronta && !erro, erro: erro && !pronta, atualizar }}>
      {children}
    </VitrineContext.Provider>
  )
}

// Só lê o que já foi carregado.
export function useVitrineAtual() {
  return useContext(VitrineContext)
}

// Para as páginas da vitrine: busca de novo ao abrir a página e ao trocar o CEP.
export function useVitrine() {
  const vitrine = useVitrineAtual()
  const { atualizar } = vitrine
  useEffect(() => { atualizar() }, [atualizar])
  return vitrine
}
