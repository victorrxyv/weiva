const LADO_MAXIMO = 500
const TAMANHO_MAXIMO = 190000 // as regras do Firestore aceitam até 200 mil caracteres

function abrirComImg(arquivo) {
  return new Promise((ok, falha) => {
    const url = URL.createObjectURL(arquivo)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); ok(img) }
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('imagem')) }
    img.src = url
  })
}

// Reduz a foto e devolve um JPEG em base64, que cabe no próprio documento do produto.
export async function prepararFoto(arquivo) {
  let origem
  try {
    origem = await createImageBitmap(arquivo).catch(() => abrirComImg(arquivo))
  } catch {
    throw new Error('Não deu para abrir essa foto. Use JPG ou PNG.')
  }
  const escala = Math.min(1, LADO_MAXIMO / Math.max(origem.width, origem.height))
  const tela = document.createElement('canvas')
  tela.width = Math.max(1, Math.round(origem.width * escala))
  tela.height = Math.max(1, Math.round(origem.height * escala))
  const ctx = tela.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, tela.width, tela.height)
  ctx.drawImage(origem, 0, 0, tela.width, tela.height)
  for (const qualidade of [0.8, 0.6, 0.4]) {
    const jpeg = tela.toDataURL('image/jpeg', qualidade)
    if (jpeg.length <= TAMANHO_MAXIMO) return jpeg
  }
  throw new Error('A foto ficou grande demais. Tente outra.')
}
