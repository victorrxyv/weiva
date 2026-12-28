# Weiva — React + Vite

Marketplace de farmácias por região. Front em React + Vite; contas, farmácias e produtos ficam no Firebase (Authentication e Firestore).

```
npm install
npm run dev
```

Sem o Firebase configurado, o site abre com produtos de exemplo e o login avisa que ainda não foi configurado.

## Contas

- **Consumidor**: compra, acompanha os pedidos e edita os próprios dados em `/perfil`.
- **Farmácia**: o cadastro entra como pedido, em análise. Depois de aprovada, usa o painel `/admin` para lançar produtos, controlar o estoque, atender os pedidos e editar o perfil público. Mudar nome, CNPJ, responsável técnico ou CRF pede uma nova análise.
- **Superadmin**: em `/superadmin`, aprova, recusa (com motivo) ou suspende as farmácias.

O tipo é escolhido no cadastro e não muda depois. A vitrine mostra as farmácias aprovadas da cidade do CEP informado; sem CEP, mostra todas as aprovadas.

### Pedidos

O checkout cria um pedido por farmácia e baixa o estoque na mesma gravação. O pagamento é feito direto à farmácia, na entrega ou na retirada: o site não cobra. A farmácia aceita, prepara e entrega; o consumidor pode cancelar até ela aceitar. Cancelar devolve as unidades ao estoque.

A taxa de entrega (R$ 5,90) e o limite de 8 produtos diferentes por pedido ficam em `src/dados/pedidos.js` e em `firestore.rules`. Se mudar um, mude o outro.

### Criar o superadmin

Por segurança, não existe cadastro de superadmin no site. Cadastre-se como consumidor e, no Console do Firebase, em **Firestore Database → usuarios**, abra o documento da sua conta e troque o campo `tipo` de `consumidor` para `superadmin`. O id do documento é o UID que aparece em **Authentication → Usuários**.

## Configurar o Firebase

1. Crie um projeto em https://console.firebase.google.com e, nele, um app **Web**.
2. Em **Authentication → Método de login**, ative **E-mail/senha** e **Google**.
3. Em **Authentication → Configurações → Domínios autorizados**, inclua o endereço do site publicado.
4. Crie o **Firestore Database** em modo de produção e publique o conteúdo de `firestore.rules` na aba **Regras**.
5. Copie `.env.example` para `.env.local` e preencha com os dados do app Web.
6. Na Vercel, cadastre as mesmas variáveis em **Settings → Environment Variables** e publique de novo.

As fotos dos produtos são reduzidas e gravadas no próprio Firestore, sem usar o Storage.

## Testar sem projeto real

Com o Java instalado, em dois terminais:

```
npx firebase-tools emulators:start --project demo-weiva
npm run dev:emulador
```

Para virar superadmin no emulador, cadastre-se como consumidor e rode `npm run emulador:superadmin -- seu@email`.

Os dados do emulador somem quando ele é desligado.
