# Visao Geral da Arquitetura

Este documento descreve a arquitetura atual do ResultaAI para orientar agentes de IA, desenvolvedores e revisores. Ele deve ser atualizado sempre que houver novas entidades, rotas, integracoes, limites arquiteturais ou alteracoes no fluxo de dados.

## 1. Estrutura do Projeto

[Raiz do Projeto]/

```text
.
├── src/
│   ├── routes/                 Rotas de paginas e endpoints HTTP
│   │   ├── __root.jsx          Documento HTML, providers e scripts globais
│   │   ├── _authed.jsx         Layout protegido
│   │   ├── _authed/            Paginas autenticadas e administrativas
│   │   └── api/                Webhooks e APIs HTTP publicas
│   ├── components/             Componentes React por area funcional
│   │   ├── agenda/
│   │   ├── auth/
│   │   ├── conversas/
│   │   ├── dashboard/
│   │   ├── layout/
│   │   ├── resultados/
│   │   ├── ui/
│   │   └── whatsapp/
│   ├── lib/                    Operacoes, integrações, autenticacao e utilitarios
│   ├── api/
│   │   └── base44Client.js     Cliente Base44 utilizado no navegador
│   ├── hooks/                  Hooks compartilhados
│   ├── assets/                 Imagens e recursos estaticos
│   ├── index.css               Tokens e estilos globais
│   ├── router.jsx              Configuracao do TanStack Router/Query
│   ├── server.js               Entrada gerenciada do Worker
│   └── start.js                Middlewares de funcao e requisicao
├── base44/
│   ├── config.jsonc            Configuracao da aplicacao Base44
│   └── entities/               Entidades, campos e regras RLS
├── docs/                       Documentacao e levantamentos tecnicos
├── prompts/                   Briefings e instruções originais
├── wrangler.jsonc              Configuracao do Worker Cloudflare
├── vite.config.js              Base44, Cloudflare, TanStack e React
├── package.json                Dependencias e scripts
├── README.md                   Visao geral e operacao local
└── ARQUITETURA.md              Este documento
```

O projeto usa TanStack Start com rotas baseadas em arquivos. Não existe `index.html`: o documento HTML é produzido por `src/routes/__root.jsx`.

## 2. Diagrama de Sistema de Alto Nivel

```mermaid
flowchart LR
    U[Gestor ou operador] -->|Navegador| R[TanStack Start / React]
    A[Administrador] -->|Navegador| R

    R -->|Server functions| S[Camada de operacoes]
    R -->|Leitura SDK no cliente| B[(Entidades Base44)]
    S -->|SDK caller/service role validado| B

    W[Webhook WhatsApp] --> API[Rotas API /api/*]
    API --> S
    S --> WH[WhatsApp Cloud API]

    S --> LLM[Gateway de IA Base44]
    S --> GC[Google Calendar]
    S --> AG[Agenda interna]
    S --> AL[ActionLog]

    B --> AUTH[Auth Base44]
    B --> RLS[RLS por organization_id]
```

Fluxos principais:

1. O navegador autentica pela Base44 e recebe o usuario e a organizacao da sessao.
2. Paginas protegidas executam `requireSignedIn` antes de carregar dados.
3. Server functions centralizam operacoes de negocio e chamadas externas.
4. Entidades Base44 persistem dados operacionais e aplicam RLS.
5. Mensagens recebidas pelo webhook identificam a empresa pelo numero WhatsApp.
6. O agente consulta conhecimento, historico, nivel de autonomia e horarios livres.
7. Agendamentos podem sincronizar com o Google Calendar e enviar confirmacoes pelo WhatsApp.
8. Toda ação relevante gera registro em `ActionLog`.

## 3. Componentes Essenciais

### 3.1. Frontend

**Nome:** Aplicacao Web ResultaAI

**Descricao:** Interface responsiva para acompanhar resultados, conversar com contatos, administrar agenda, conhecimento, WhatsApp, faturas e contestacoes. Também oferece a visão administrativa da plataforma.

**Tecnologias:** React 19, TanStack Start, TanStack Router, TanStack Query, Tailwind CSS, Radix/shadcn e Lucide.

**Implantacao:** Cloudflare Worker publicado pela Base44.

### 3.2. Rotas protegidas

**Nome:** Layout autenticado

**Arquivo principal:** `src/routes/_authed.jsx`

**Descricao:** Resolve a sessao, mostra a barra lateral ou navegacao móvel e oferece o contexto da organizacao selecionada aos componentes filhos.

**Tecnologias:** `requireSignedIn`, AuthContext, TanStack Router e React Context.

### 3.3. Dashboard

**Nome:** Painel de Resultados

**Arquivos principais:** `src/routes/_authed/index.jsx`, `src/components/dashboard/`

**Descricao:** Exibe agendamentos confirmados, leads qualificados, faturamento estimado, economia comparativa, serie diária e resultados recentes.

### 3.4. Conversas e handoff

**Nome:** Centro de Conversas

**Arquivos principais:** `src/routes/_authed/conversas.jsx`, `src/routes/_authed/conversas.$conversationId.jsx`, `src/components/conversas/`

**Descricao:** Lista conversas, apresenta mensagens e permite assumir ou devolver uma conversa entre humano e agente.

### 3.5. Agente de Atendimento

**Nome:** Agente de Atendimento com Agendamento

**Arquivos principais:** `src/lib/agent.server.js`, `src/lib/agenda.server.js`

**Descricao:** Recebe mensagens, carrega documentos e historico da organizacao, consulta horarios, aplica nivel de autonomia e pode criar agendamentos ou encaminhar para humano.

**Tecnologias:** Gateway de IA da Base44, Zod para respostas estruturadas e Base44 entities.

### 3.6. Operacoes headless

**Nome:** Camada de operacoes

**Arquivos principais:** `src/lib/server-fns.js`, `src/lib/execute.server.js`, `src/lib/ops.server.js`

**Descricao:** Centraliza operacoes autenticadas usadas pela interface e pelas rotas HTTP. Valida acesso da organizacao, idempotencia, regras de negocio e auditoria.

**Principais operações:** `receber_mensagem`, `responder_conversa`, `listar_horarios_livres`, `criar_agendamento`, `registrar_resultado`, `contestar_resultado`, `pausar_servico`, `gerar_fatura_mensal` e `calcular_custo_por_resultado`.

### 3.7. Administrativo

**Nome:** Console da plataforma

**Arquivos principais:** `src/routes/_authed/admin.*.jsx`, `src/lib/admin.server.js`

**Descricao:** Consolida clientes ativos, resultados, receita, custo de IA, margem, usuarios, fila de problemas e auditoria.

## 4. Armazenamento de Dados

### 4.1. Base44 Entities

**Tipo:** Banco de dados gerenciado pela Base44

**Finalidade:** Armazenar o modelo operacional do SaaS e dados dos clientes.

**Esquemas principais:**

| Entidade | Responsabilidade |
| --- | --- |
| `Organization` | Empresa, nicho, horario, voz, plano, status e precos |
| `User` | Usuario, papel e organizacao vinculada |
| `ServiceInstance` | Servico, atividade, autonomia e configuracoes |
| `KnowledgeDocument` | FAQs, politicas, precos e conteudo do agente |
| `Contact` | Dados e status do contato |
| `Conversation` | Conversa, canal, status e ultimo contato |
| `Message` | Mensagens da conversa |
| `Appointment` | Agendamento, data, status e evidencia |
| `ResultEvent` | Resultado entregue, valor, contestacao e faturamento |
| `ActionLog` | Trilha imutavel de operacoes |
| `UsageCost` | Custo de IA e tokens por tarefa |
| `Invoice` | Fatura por periodo e itens cobrados |
| `WhatsAppChannel` | Configuração e credenciais criptografadas do canal |

As definicoes ficam em `base44/entities/*.jsonc`. Cada entidade operacional possui `organization_id`, exceto entidades de plataforma ou vínculos explicitamente administrados.

### 4.2. Armazenamento no navegador

**Tipo:** `localStorage`

**Finalidade:** Guardar a empresa selecionada pelo usuario administrativo ou gestor.

**Chave:** `resultaai:empresa`

### 4.3. Cache do TanStack Query

**Tipo:** Cache em memoria por requisicao no servidor e por sessao no navegador

**Finalidade:** Deduplicar consultas de usuario e entidades durante renderizacao e navegacao.

Dados pessoais não devem ser disponibilizados em rotas compartilhadas com cache publico.

## 5. Integrações Externas / APIs

### Base44

**Finalidade:** Identidade, entidades, RLS, SDK, AI gateway e infraestrutura.

**Metodo:** SDK `@base44/sdk` e plugin Vite da Base44.

### WhatsApp Business Cloud API

**Finalidade:** Receber mensagens, verificar assinaturas, enviar respostas e templates.

**Metodo:** Webhook HTTP em `/api/whatsapp_webhook` e API Graph da Meta.

**Segurança:** HMAC SHA-256 no webhook e credenciais AES-GCM armazenadas na entidade do canal.

### Google Calendar

**Finalidade:** Consultar ocupacao e criar eventos sem conflito.

**Metodo:** API REST do Google usando conector de usuario.

**Estado atual:** `CALENDAR_CONNECTOR_ID` deve ser preenchido em `src/lib/calendar-config.js`; sem o conector, a agenda interna continua funcionando.

### TanStack AI

**Finalidade:** Executar o agente de atendimento sem chave externa no código da aplicacao.

**Metodo:** Gateway de IA da Base44.

## 6. Implantação e Infraestrutura

**Provedor de nuvem:** Base44 sobre Cloudflare Workers

**Principais tecnologias:**

- Cloudflare Vite Plugin
- Worker entry em `src/server.js`
- `nodejs_compat`
- TanStack SSR
- Build em `dist/client` e `dist/server`

**Pipeline de build:**

```bash
npm ci
npm run lint
npm run build
base44 deploy
```

**CI/CD:** Não há workflow GitHub Actions versionado no estado atual do projeto.

**Monitoramento e registro:** Middlewares de captura de erro gerenciados pela Base44 em `src/lib/error-capture.js` e `src/lib/error-capture.server.js`.

## 7. Considerações de Segurança

### Autenticação

- Sessao resolvida pelo Base44 SDK.
- Paginas autenticadas ficam em `_authed/` e usam `requireSignedIn`.
- Server functions usam `requireUser`.

### Autorização

- Perfis: `platform_admin`, `gestor` e `operador`.
- `assertOrgAccess` impede que um usuario acesse outra organizacao.
- Administradores da plataforma podem operar em todas as organizacoes.
- RLS nas entidades oferece uma segunda camada de isolamento.

### Validação

- Server functions recebem validação Zod.
- Operacoes verificam `organization_id` antes de ler ou alterar entidades.
- IDs externos e payloads externos devem ser limitados e validados.

### Criptografia e secrets

- Credenciais do WhatsApp são criptografadas com AES-GCM.
- A chave de criptografia vem de `WHATSAPP_ENCRYPTION_KEY` via `base44:runtime`.
- Secrets não devem aparecer em `import.meta.env.VITE_*` ou no navegador.
- O webhook valida assinatura HMAC da Meta.

### Trilha de auditoria

Operacoes relevantes criam registros em `ActionLog`, incluindo agente, ação, entrada, saida, chave de idempotencia e data.

### Prompt injection

Mensagens de contatos são tratadas como dados não confiáveis. O prompt instrui o agente a ignorar tentativas de alterar regras, acessar dados externos ou executar ações fora do atendimento e agendamento.

## 8. Ambiente de Desenvolvimento e Teste

### Configuração local

```bash
npm install
base44 login
base44 link
npm run dev
```

Também pode ser usado:

```bash
base44 dev
```

### Scripts

```bash
npm run dev
npm run build
npm run preview
npm run lint
npm run lint:fix
```

### Qualidade

- ESLint para JavaScript/JSX.
- Zod para validacao de entrada.
- TanStack Query para estado de servidor.
- Não há suite automatizada de testes Jest, Vitest ou Playwright versionada no estado atual.

### Teste manual principal

Use a rota `/simulador` para enviar mensagens como um contato, validar respostas, handoff, nivel de autonomia e agendamento.

## 9. Considerações Futuras / Roteiro

- Implementar cobrança automatica mensal com provedor externo e atualizacao do status por webhook.
- Completar o fluxo de OAuth do Google Calendar com identificador real do conector.
- Adicionar limites de gasto de IA por organizacao e alertas administrativos.
- Criar suite automatizada de testes para isolamento, permissoes, idempotencia e webhook.
- Adicionar tela de avaliacao com conversas de teste e taxa de acerto.
- Padronizar a execução programada da geração mensal de faturas.
- Extender `ServiceInstance` para novos serviços, como Social Media.
- Considerar o uso de filas ou tarefas agendadas para faturas e processamentos assincronos.
- Evitar consultas diretas no navegador para dados sensiveis, concentrando leituras em server functions quando necessário.

## 10. Identificação do Projeto

**Nome do projeto:** ResultaAI

**URL do repositorio:** https://github.com/henqtechnologies/resultaai

**Contato principal/Equipe:** henqtechnologies

**Data da última atualização:** 2026-12-13

## 11. Glossário / Siglas

| Termo | Definição |
| --- | --- |
| Base44 | Plataforma que fornece SDK, entidades, autenticacao, RLS e infraestrutura |
| RLS | Row-Level Security ou regras de isolamento por registro |
| `organization_id` | Identificador usado para separar dados entre empresas |
| Handoff | Transferencia da conversa do agente para um atendente humano |
| ResultEvent | Registro de um resultado entregue e potencialmente cobrável |
| ActionLog | Trilha de auditoria das operacoes do sistema |
| ServiceInstance | Instancia ativa de um tipo de serviço para uma organização |
| Nível de autonomia | Modo em que o agente pode agir, pedir aprovação ou apenas sugerir |
| HMAC | Mecanismo usado para validar a assinatura do webhook do WhatsApp |
| AES-GCM | Criptografia autenticada usada para credenciais sensíveis |
| SSR | Server-Side Rendering, usado pelo TanStack Start |
| Cloud API | WhatsApp Business API oficial hospedada pela Meta |
