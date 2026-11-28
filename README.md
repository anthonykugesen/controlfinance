<div align="center">

![HTML5](https://img.shields.io/badge/html5-%23E34F26.svg?style=for-the-badge&logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E)
![Firebase](https://img.shields.io/badge/firebase-%23039BE5.svg?style=for-the-badge&logo=firebase)
![Chart.js](https://img.shields.io/badge/chart.js-F5788D.svg?style=for-the-badge&logo=chart.js&logoColor=white)

</div>

# ControlFinance v3.0.0

**ControlFinance** é uma aplicação web (SPA) de controle financeiro pessoal, com visual fintech sóbrio, modo escuro e claro, e dados isolados por usuário na nuvem.

Este projeto nasceu como um laboratório de estudos focado em explorar as capacidades das IAs generativas na arquitetura e escrita de software, aplicando na prática o conceito de *"vibe coding"*. Todo o código-fonte — interface com Tailwind CSS, autenticação e banco de dados com Firebase, cálculos de metas e projeções, e visualizações em Chart.js — foi arquitetado e gerado por iterações em linguagem natural.

> Existe um **Modo Demonstrativo (Offline)** que carrega dados fictícios apenas na memória do navegador, sem ler nem gravar nada na nuvem. É a forma mais rápida de conhecer o app.

---

## 🚀 O que há de novo na Versão 3.0.0

- **Migração de Supabase para Firebase:** autenticação com Firebase Auth (e-mail/senha e Google) e dados no Cloud Firestore, com regras de segurança por `uid` e validação de campos.
- **Nova organização do código:** HTML, CSS e JavaScript separados em arquivos próprios, com JavaScript em módulo ES.
- **Contas e carteiras:** conta corrente, carteira, corretora e cartão de crédito, com saldo por conta, saldo consolidado e filtro por conta.
- **Caixinhas (metas de curto e médio prazo):** reserva de emergência, IPVA e seguro, viagem. Barra de progresso, prazo opcional, ações de guardar e resgatar, com opção de registrar a movimentação.
- **Recorrência e parcelamento:** lançamentos mensais por até 24 meses e compras parceladas em até 48 vezes, identificados na tabela como `Recorrente 3/12` ou `Parcela 2/6`.
- **Projeção de Caixa:** tela própria com a estimativa de saldo do mês atual e dos próximos 3 ou 6 meses, alerta de meses com saldo negativo e detalhamento por mês.
- **Pendências e vencimentos:** destaque de lançamentos próximos do vencimento ou vencidos, com filtro rápido de pendentes.
- **Desfazer exclusão:** barra de desfazer por 6 segundos ao excluir.
- **Importação segura:** verificador de arquivo, confirmação e controle contra importar o mesmo arquivo duas vezes.
- **Botão Info em cada módulo:** explica como funciona cada tela e cada função.
- **Modelos de importação:** planilha modelo (`.xlsx`), CSV de exemplo e guia de preenchimento em linguagem simples.

---

## 📊 Principais Funcionalidades

**Autenticação e segurança**
- Login e cadastro com e-mail e senha, e login com Google.
- Isolamento total dos dados por usuário (Firestore Security Rules por `uid`).
- Modo Demonstrativo (Offline) para testes sem alterar dados na nuvem.

**Visão Geral**
- Cartões de Saldo do Mês, Receitas, Despesas e Patrimônio Investido, com variação em relação ao mês anterior.
- Gráfico de despesas por categoria (rosca ou barras), maiores gastos e despesas recorrentes.
- Limites de orçamento por categoria com barras de progresso.
- Tabela de transações com filtro por mês, busca, status, indicadores de vencimento, botão de pendentes e filtro por conta.

**Transações**
- Entradas e saídas, pagas ou pendentes, com categoria e conta.
- Recorrência mensal (1 a 24 meses) e parcelamento (2 a 48 parcelas), dividindo o total ou repetindo o valor de cada parcela.
- Edição e exclusão de séries (somente um lançamento, este e os próximos, ou toda a série).

**Contas e Caixinhas**
- Saldo de cada conta (saldo inicial mais movimentações pagas) e saldo consolidado.
- Caixinhas com valor alvo, valor guardado, prazo opcional e sugestão de valor mensal.

**Investimentos**
- Cadastro de ativos (CDB, Ações, FIIs, Tesouro Direto e outros) com rentabilidade.
- Calculadora de juros compostos com gráfico comparando a evolução real dos aportes com a projeção planejada.
- Conclusão de metas com histórico de metas concluídas.

**Projeção de Caixa**
- Saldo atual, lançamentos pendentes e estimativa pelo histórico para os próximos 3 ou 6 meses.
- Alerta de saldo projetado negativo e detalhamento do que compõe cada mês.
- É uma estimativa: não prevê mudança de valores nem lançamentos ainda não cadastrados.

**Relatórios**
- Filtros por período, tipo, categoria e conta, com resumo e gráfico.
- Exportação e importação de CSV (com verificação) e impressão otimizada em PDF.

**Categorias e Configurações**
- Categorias com cor e teto de gasto mensal.
- Modo escuro e claro, troca de e-mail e senha (login por e-mail e senha) e sair.
- Backup e restauração completa em `.json`, com mesclagem pelo ID de cada registro.

---

## 🛠 Tecnologias e Arquitetura

| Camada | Tecnologia |
|---|---|
| Front-end | HTML5, CSS3 e JavaScript (Vanilla SPA, módulo ES) |
| Estilização | Tailwind CSS (via CDN) e CSS próprio com variáveis de tema |
| Gráficos | Chart.js |
| Ícones | Lucide |
| Autenticação | Firebase Authentication (e-mail/senha e Google) |
| Banco de dados | Cloud Firestore |
| Segurança | Firestore Security Rules por `uid`, com validação de tipos e tamanhos |
| Fontes | Inter e JetBrains Mono (Google Fonts) |

---

## 📁 Estrutura do Projeto

```text
.
├── controlfinance.html     # estrutura da página e imports dos CDNs
├── css/
│   └── styles.css          # tema, componentes, responsividade e impressão
├── js/
│   └── app.js              # módulo ES: Firebase, estado, telas, gráficos, CSV e backup
├── modelos/
│   ├── modelo-importacao-controlfinance.xlsx
│   ├── modelo-importacao-controlfinance.csv
│   └── como-preencher-planilha-importacao.txt
├── firestore.rules         # regras de segurança do Firestore
├── _redirects              # Netlify: abre controlfinance.html na raiz do site
└── README.md
```

> Os caminhos no HTML são relativos (`css/styles.css` e `js/app.js`). Mantenha essa organização de pastas para que nenhum arquivo deixe de ser encontrado.

---

## 🗄 Modelo de Dados (Cloud Firestore)

Todos os dados ficam sob `users/{uid}/...`, isolados por usuário.

| Coleção | Campos |
|---|---|
| `tags` | `name`, `color`, `budget` |
| `transactions` | `title`, `amount`, `date`, `type` (`INCOME` ou `EXPENSE`), `tagId`, `status` (`PAID` ou `PENDING`). Opcionais: `accountId`, `groupId`, `seq`, `total`, `kind` (`INSTALLMENT` ou `RECURRING`), `boxId` |
| `investments` | `name`, `type`, `amount`, `date`, `rate` |
| `goalHistory` | `amount`, `completedAt` |
| `accounts` | `name`, `kind`, `color`, `initialBalance` |
| `boxes` | `name`, `target`, `saved`, `color`. Opcional: `deadline` |
| `imports` | `name`, `kind` (`json` ou `csv`), `count`, `times`, `importedAt` (controle de arquivos já importados) |

Datas usam o formato `AAAA-MM-DD`. O app também guarda no `localStorage` apenas o tema (claro ou escuro) e os parâmetros da calculadora de metas.

---

## ⚙️ Como Configurar o Firebase

Para usar o app com o seu próprio projeto gratuito no Firebase:

### 1. Criar o projeto e o app Web
1. Acesse o [Firebase Console](https://console.firebase.google.com/) e clique em **Adicionar projeto**.
2. Em **Visão geral do projeto**, clique no ícone Web (`</>`) para registrar um app Web.
3. Copie o objeto `firebaseConfig` mostrado pelo console.

### 2. Ativar a autenticação
1. Vá em **Authentication > Método de login**.
2. Ative **E-mail/senha** e **Google**.
3. Em **Authentication > Configurações > Domínios autorizados**, adicione o domínio onde o app será publicado. O `localhost` já vem autorizado.

### 3. Criar o Firestore e publicar as regras
1. Vá em **Firestore Database > Criar banco de dados** (modo de produção).
2. Abra a aba **Regras**, cole o conteúdo do arquivo [`firestore.rules`](firestore.rules) e clique em **Publicar**.

> Não deixe o Firestore em modo de teste: as regras abertas expiram e deixam os dados expostos enquanto valem. As regras deste projeto liberam leitura e escrita somente ao dono dos dados e validam os campos de cada coleção.

### 4. Conectar o app
No topo de [`js/app.js`](js/app.js), substitua o objeto `firebaseConfig` pelo do seu projeto:

```js
const firebaseConfig = {
  apiKey: "SUA_API_KEY",
  authDomain: "SEU_PROJETO.firebaseapp.com",
  projectId: "SEU_PROJETO",
  storageBucket: "SEU_PROJETO.firebasestorage.app",
  messagingSenderId: "SEU_SENDER_ID",
  appId: "SEU_APP_ID"
};
```

A `apiKey` do Firebase Web não é um segredo: quem protege os dados são as Security Rules. Mesmo assim, é recomendável restringir a chave por domínio no Google Cloud Console (**APIs e serviços > Credenciais**).

---

## ▶️ Executar Localmente

O `app.js` é um módulo ES e **não carrega abrindo o HTML com duplo clique** (`file://`). Sirva a pasta por um servidor local:

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000/controlfinance.html`. Alternativas: `npx serve .` ou a extensão Live Server do VS Code.

---

## 🌐 Publicar

**Netlify:** envie a pasta (arrastando no painel ou conectando o repositório). Deixe o comando de build em branco e o diretório de publicação na raiz. O arquivo `_redirects` faz a página inicial do site abrir o `controlfinance.html`.

**GitHub Pages:** a página inicial precisa se chamar `index.html`. Renomeie `controlfinance.html` para `index.html` (os caminhos relativos continuam válidos).

Depois de publicar, lembre de autorizar o domínio em **Authentication > Domínios autorizados**.

---

## 📥 Importação de CSV e Backup

- **CSV:** use os arquivos da pasta [`modelos/`](modelos/). O formato é `titulo;valor;data;tipo;categoria;status;conta`, com data em `AAAA-MM-DD`, valor sem separador de milhar, `tipo` como `ENTRADA` ou `SAIDA` e `status` como `PAID` ou `PENDING`. O guia `como-preencher-planilha-importacao.txt` explica cada coluna em linguagem simples.
- **Verificação:** antes de importar, o app confere o arquivo, mostra novos, duplicados e ignorados, e só permite importar o mesmo arquivo uma vez. Para repetir, é preciso confirmar.
- **Backup JSON:** em **Configurações**, exporte todos os dados (categorias, transações, investimentos, contas, caixinhas e histórico de metas) e importe para mesclar pelo ID de cada registro.

## ⚠️ Aviso

Projeto de estudos. As projeções e estimativas do app são cálculos simples a partir dos seus próprios lançamentos e não constituem aconselhamento financeiro.
