import { CATEGORIAS } from './categorias.js'

// Só aparecem enquanto o Firebase não está configurado (ver src/firebase.js).
export const FARMACIA_EXEMPLO = {
  id: 'exemplo',
  nome: 'Pague Menos',
  logo: '/img/farmacias/paguemenos.png',
  avaliacao: '4,7',
  endereco: 'R. Monsenhor Juviniano Barreto, 52 - A - Centro',
  cidade: 'Tauá',
  uf: 'CE',
  telefone: '(85) 3257-1234',
  horario: 'Seg–Sáb 7h–22h, Dom 8h–20h',
}

export const PRODUTOS_EXEMPLO = Array.from({ length: 48 }, (_, i) => ({
  id: i + 1,
  img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSAk-HADJGkID3Pu51cerTLpBlqx16ecxfaEg&s',
  marca: 'Genérico',
  nome: 'Medicamento Genérico Nome Longo Que Pode Quebrar',
  dosagem: 'c/ 24 cápsulas',
  categoria: CATEGORIAS[i % CATEGORIAS.length].id,
  tipo: 'Genérico',
  forma: 'Cápsula',
  farmacia: FARMACIA_EXEMPLO.nome,
  farmaciaLogo: FARMACIA_EXEMPLO.logo,
  farmaciaLocal: 'Tauá, CE',
  preco: 18.30,
  precoOriginal: i % 2 === 0 ? 22.90 : null,
  receita: i % 4 === 2,
}))
