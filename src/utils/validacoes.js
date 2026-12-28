export const soDigitos = v => String(v ?? '').replace(/\D/g, '')

export function normalizar(texto) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

export function formatarPreco(v) {
  return `R$ ${v.toFixed(2).replace('.', ',')}`
}

// Aceita "8,90", "8.90" e "1.234,56"; "1.234" é ambíguo e volta NaN.
export function lerPreco(texto) {
  let s = String(texto).replace(/[R$\s]/g, '')
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
  return /^\d+(\.\d{1,2})?$/.test(s) ? Number(s) : NaN
}

export function formatarCep(v) {
  const d = soDigitos(v).slice(0, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}

export function formatarTelefone(v) {
  const d = soDigitos(v).slice(0, 11)
  if (d.length <= 2) return d
  const meio = d.length > 10 ? 7 : 6
  return `(${d.slice(0, 2)}) ${d.slice(2, meio)}${d.length > 6 ? `-${d.slice(meio)}` : ''}`
}

// Desde julho de 2026 o CNPJ pode ter letras nas 12 primeiras posições.
export const limparCnpj = v => String(v ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14)

export function formatarCnpj(v) {
  const c = limparCnpj(v)
  let s = c.slice(0, 2)
  if (c.length > 2) s += `.${c.slice(2, 5)}`
  if (c.length > 5) s += `.${c.slice(5, 8)}`
  if (c.length > 8) s += `/${c.slice(8, 12)}`
  if (c.length > 12) s += `-${c.slice(12)}`
  return s
}

function digitoCnpj(base) {
  let soma = 0
  let peso = 2
  for (let i = base.length - 1; i >= 0; i--) {
    soma += (base.charCodeAt(i) - 48) * peso
    peso = peso === 9 ? 2 : peso + 1
  }
  const resto = soma % 11
  return resto < 2 ? 0 : 11 - resto
}

export function cnpjValido(v) {
  const c = limparCnpj(v)
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1+$/.test(c)) return false
  const base = c.slice(0, 12)
  const d1 = digitoCnpj(base)
  return c.slice(12) === `${d1}${digitoCnpj(base + d1)}`
}

export async function buscarCep(cep) {
  const res = await fetch(`https://viacep.com.br/ws/${soDigitos(cep)}/json/`)
  const d = await res.json()
  if (d.erro) return null
  return { cidade: d.localidade, uf: d.uf, endereco: [d.logradouro, d.bairro].filter(Boolean).join(', ') }
}
