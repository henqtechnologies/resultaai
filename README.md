
<p align="center">
  <img src="./src/assets/public/images/file-screen.png" alt="Logo da ResultAI" width="240">
</p>
Plataforma SaaS multiempresa para vender resultados operacionais de pequenas empresas. O cliente configura o negócio uma vez, conecta seus canais e acompanha no dashboard os resultados entregues pela inteligência artificial no mês.

O primeiro serviço do MVP é **Atendimento com Agendamento**: um agente responde contatos, consulta a base de conhecimento, qualifica leads, sugere horários, cria agendamentos e registra resultados.

Para entender a organização técnica, consulte [ARQUITETURA.md](./ARQUITETURA.md).

## Principais recursos

- Dashboard com agendamentos, leads, faturamento estimado e comparação mensal.
- Conversas com handoff entre agente e atendente humano.
- Agenda em lista e calendário.
- Simulador de WhatsApp para testar o agente sem integrações externas.
- Base de conhecimento por empresa.
- Configuração de horário, tom de voz, autonomia e pausa do agente.
- Registro, contestação e cobrança estimada de resultados.
- Faturas e visão administrativa de receita, custo e margem.
- Integração com WhatsApp Business Cloud API.
- Consulta de ocupação no Google Calendar.
- Perfis de administrador da plataforma, gestor e operador.
- Isolamento de dados por `organization_id`.

## Tecnologias

- TanStack Start e TanStack Router
- React 19
- JavaScript/JSX
- TanStack Query
- Base44 SDK e entidades
- Zod
- Tailwind CSS e componentes Radix/shadcn
- Cloudflare Vite Plugin e Cloudflare Workers
- WhatsApp Business Cloud API
- Google Calendar
- TanStack AI na gateway da Base44

## Requisitos

- Node.js compatível com o projeto
- Conta Base44
- CLI da Base44
- Credenciais do WhatsApp Business somente para testar o canal oficial
- Conector do Google Calendar somente para integração real de agenda

## Instalação local

```bash
npm install
base44 login
base44 link
npm run dev
```

Alternativamente, o servidor de desenvolvimento configurado pelo projeto pode ser iniciado pelo CLI da Base44:

```bash
base44 dev
```

As páginas do projeto são renderizadas a partir de `src/routes/__root.jsx`; não existe `index.html`.

## Scripts

```bash
npm run dev      # inicia o ambiente Vite
npm run build    # gera dist/client e dist/server
npm run preview  # inicia o preview local
npm run lint     # executa o ESLint
npm run lint:fix # corrige problemas automaticamente quando possível
```

## Build e publicação

```bash
npm run build
base44 deploy
```

O build é executado pelo Worker configurado em `wrangler.jsonc`. Os artefatos de build em `dist/` não devem ser versionados.

## Configuração de secrets

As credenciais nunca devem ser colocadas em arquivos públicos ou em variáveis `VITE_*`.

Configure a chave usada para criptografar credenciais do WhatsApp:

```bash
base44 secrets set WHATSAPP_ENCRYPTION_KEY
```

Os campos da conta Meta são cadastrados pela tela **WhatsApp** e ficam armazenados criptografados na entidade `WhatsAppChannel`.

O conector do Google Calendar é identificado em `src/lib/calendar-config.js`. Enquanto o conector não estiver configurado, o sistema continua usando a agenda interna.

## Funcionalidades por perfil

### Gestor da empresa

- Vê somente os dados da própria organização.
- Acompanha resultados, conversas, agenda e faturas.
- Configura o agente e a base de conhecimento.
- Aprova ações conforme o nível de autonomia.
- Contesta resultados dentro da janela de sete dias.

### Operador da empresa

- Acompanha conversas e agendamentos.
- Pode assumir uma conversa ou devolvê-la ao agente.

### Administrador da plataforma

- Vê todas as organizações.
- Consulta resultados, receita, custo de IA e margem.
- Gerencia clientes e usuários.
- Vê problemas e logs de auditoria.

## Rotas da aplicação

| Área | Caminho |
| --- | --- |
| Dashboard | `/` |
| Conversas | `/conversas` |
| Conversa individual | `/conversas/:conversationId` |
| Agenda | `/agenda` |
| Base de conhecimento | `/conhecimento` |
| Configurações do serviço | `/servico` |
| WhatsApp oficial | `/whatsapp` |
| Resultados e contestação | `/resultados` |
| Faturas | `/faturas` |
| Detalhe da fatura | `/faturas/:invoiceId` |
| Simulador de WhatsApp | `/simulador` |
| Visão geral administrativa | `/admin` |
| Clientes | `/admin/clientes` |
| Usuários | `/admin/usuarios` |
| Fila de problemas | `/admin/problemas` |
| Auditoria | `/admin/auditoria` |

As páginas protegidas ficam em `src/routes/_authed/` e passam pelo login gate configurado em `src/routes/_authed.jsx`.

## Operações headless

A interface utiliza operações de backend centralizadas em `src/lib/server-fns.js`. Cada operação recebe `organization_id` e deve usar uma chave de idempotência quando aplicável.

| Operação | Finalidade |
| --- | --- |
| `receber_mensagem` | Recebe e registra uma mensagem |
| `responder_conversa` | Executa o agente na conversa |
| `listar_horarios_livres` | Lista horários disponíveis |
| `criar_agendamento` | Cria e valida um agendamento |
| `registrar_resultado` | Registra um resultado com evidência |
| `contestar_resultado` | Contesta um resultado válido |
| `pausar_servico` | Pausa ou reativa o serviço |
| `gerar_fatura_mensal` | Gera o balanço mensal |
| `calcular_custo_por_resultado` | Calcula custo e margem |

Exemplos de endpoints HTTP estão em `src/routes/api/`.

## Modelo de dados

As entidades ficam em `base44/entities/`:

- `Organization`
- `User`
- `ServiceInstance`
- `KnowledgeDocument`
- `Contact`
- `Conversation`
- `Message`
- `Appointment`
- `ResultEvent`
- `ActionLog`
- `UsageCost`
- `Invoice`
- `WhatsAppChannel`

Todo dado operacional possui vínculo com uma organização. Os arquivos JSONC das entidades também definem regras RLS como camada adicional de proteção.

## Agente de atendimento

O agente:

1. Carrega documentos da organização.
2. Lê o histórico da conversa.
3. Consulta horários internos e eventos do Google Calendar.
4. Qualifica o contato.
5. Responde em português do Brasil.
6. Agenda somente horários livres.
7. Registra a ação e a evidência.
8. Faz handoff para humano quando não encontra resposta confiável.

No nível `apenas_sugestao`, o agente gera uma sugestão sem agir automaticamente. Em `com_aprovacao`, agendamentos podem ser criados como pendentes até aprovação do gestor.

Conteúdo enviado por contatos é tratado como dado não confiável e não pode substituir as regras do agente.

## WhatsApp Cloud API

O webhook oficial está disponível em:

```text
GET/POST /api/whatsapp_webhook
```

- `GET` valida o webhook no Meta.
- `POST` valida a assinatura, identifica a organização pelo `phone_number_id`, registra o contato e processa a mensagem.
- Respostas são enviadas pela API oficial.
- Credenciais sensíveis são criptografadas com AES-GCM.
- Mensagens repetidas são protegidas por chave de idempotência.

Na tela **WhatsApp**, o gestor pode cadastrar as credenciais, consultar o estado da conexão, gerar o token de verificação, registrar templates e desconectar o número.

## Google Calendar

A integração busca a agenda principal do usuário conectado e impede conflitos ao criar agendamentos.

O identificador do conector fica em `src/lib/calendar-config.js`. Quando não houver conexão, a plataforma usa os agendamentos internos como fonte de ocupação.

## Segurança

- Todas as operações protegidas usam `requireUser`.
- Funções autenticadas validam o acesso à organização.
- Operações do agente usam o cliente de serviço apenas após validação de contexto.
- Dados públicos são separados de dados pessoais das organizações.
- IDs e entradas são validados com Zod.
- Credenciais devem ser gerenciadas por `base44 secrets set`.
- O webhook do WhatsApp valida assinatura HMAC SHA-256.
- A janela padrão de contestação de resultados é de sete dias.
- Toda ação relevante deve gerar um registro em `ActionLog`.

## Estrutura de diretórios

```text
src/
  routes/             páginas, layouts e rotas API
  components/         componentes reutilizáveis e telas
  lib/                integração Base44, agentes, operações e utilitários
  api/                cliente SDK usado no navegador
base44/
  entities/           definições das entidades e RLS
  config.jsonc        configuração da aplicação
prompts/              briefing original do produto
docs/                 documentos técnicos
```

## Desenvolvimento

1. Faça alterações somente em JavaScript/JSX.
2. Não edite `src/routeTree.gen.ts`; o router o gera no build.
3. Não edite nem remova os arquivos gerenciados de captura de erros.
4. Execute `npm run lint` antes de concluir mudanças.
5. Execute `npm run build` para validar a integração com Cloudflare.

## Limitações atuais

- A cobrança automática por provedores externos ainda não está configurada.
- O conector do Google Calendar depende do identificador do conector aprovado no workspace.
- Os limites de gasto de IA por organização ainda podem ser ampliados.
- Social Media e demais serviços podem ser adicionados como extensões do catálogo de `ServiceInstance`.
# resultaai
