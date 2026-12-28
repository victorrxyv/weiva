// Transforma em superadmin uma conta já cadastrada no emulador local. Não alcança o projeto real.
const email = process.argv[2]
if (!email) {
  console.error('Uso: npm run emulador:superadmin -- seu@email')
  process.exit(1)
}
const headers = { Authorization: 'Bearer owner', 'content-type': 'application/json' }
const contas = await fetch('http://127.0.0.1:19199/identitytoolkit.googleapis.com/v1/projects/demo-weiva/accounts:lookup', {
  method: 'POST', headers, body: JSON.stringify({ email: [email] }),
}).then(r => r.json())
const uid = contas.users?.[0]?.localId
if (!uid) {
  console.error(`Não achei ${email} no emulador. Cadastre-se primeiro como consumidor.`)
  process.exit(1)
}
const documento = `http://127.0.0.1:18180/v1/projects/demo-weiva/databases/(default)/documents/usuarios/${uid}`
const res = await fetch(`${documento}?updateMask.fieldPaths=tipo&currentDocument.exists=true`, {
  method: 'PATCH', headers, body: JSON.stringify({ fields: { tipo: { stringValue: 'superadmin' } } }),
})
if (!res.ok) {
  console.error('Não deu para alterar a conta:', await res.text())
  process.exit(1)
}
console.log(`${email} agora é superadmin no emulador.`)
