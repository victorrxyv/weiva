import { useCep } from '../contexts/CepContext.jsx'
import { useVitrineAtual } from '../contexts/VitrineContext.jsx'

// Mostrado no lugar da lista quando ela está vazia.
export default function AvisoVitrine({ oque = 'produtos' }) {
  const { carregando, erro, atualizar } = useVitrineAtual()
  const { regiao, abrirModal } = useCep()

  if (carregando) return <div className="cat-vazio"><p>Carregando {oque}…</p></div>
  if (erro) return (
    <div className="cat-vazio">
      <span className="material-symbols-outlined">wifi_off</span>
      <p>Não deu para carregar os {oque}.</p>
      <button className="btn-primary" onClick={atualizar}>Tentar de novo</button>
    </div>
  )
  return (
    <div className="cat-vazio">
      <span className="material-symbols-outlined">search_off</span>
      <p>Ainda não há {oque} {regiao ? `em ${regiao}` : 'cadastrados'}</p>
      {regiao && <button className="btn-primary" onClick={abrirModal}>Trocar CEP</button>}
    </div>
  )
}
