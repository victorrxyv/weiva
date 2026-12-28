// "grupo" faz o produto aparecer também na categoria maior (analgésico → medicamentos).
export const CATEGORIAS = [
  { id: 'medicamentos', label: 'Medicamentos',   icon: 'medication' },
  { id: 'analgesicos',  label: 'Analgésicos',    icon: 'pill', grupo: 'medicamentos' },
  { id: 'antibioticos', label: 'Antibióticos',   icon: 'vaccines', grupo: 'medicamentos' },
  { id: 'vitaminas',    label: 'Vitaminas',      icon: 'nutrition' },
  { id: 'cosmeticos',   label: 'Cosméticos',     icon: 'face' },
  { id: 'beleza',       label: 'Dermo e Beleza', icon: 'spa' },
  { id: 'higiene',      label: 'Higiene',        icon: 'sanitizer' },
  { id: 'bebe',         label: 'Bebê',           icon: 'child_care' },
  { id: 'vida',         label: 'Vida Saudável',  icon: 'fitness_center' },
]

export const TIPOS = ['Genérico', 'Similar', 'Referência']
export const FORMAS = ['Comprimido', 'Cápsula', 'Líquido', 'Pomada', 'Injetável']

export function labelCategoria(id) {
  return CATEGORIAS.find(c => c.id === id)?.label ?? id
}

export function naCategoria(produto, cat) {
  if (cat === 'todos') return true
  if (cat === 'ofertas') return Boolean(produto.precoOriginal)
  return produto.categoria === cat || CATEGORIAS.find(c => c.id === produto.categoria)?.grupo === cat
}
