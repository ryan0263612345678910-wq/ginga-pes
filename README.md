# Ginga PES — Patch Manager

Starter de site Next.js para a central de ativação Ginga PES, com identidade azul, branco e preto.

## O que já está neste pacote
- Página pública responsiva em português.
- Formulário de ativação por serial + ID de dispositivo.
- Endpoint servidor `POST /api/activate`.
- Esquema SQL Supabase com ativação atômica e vínculo de licença a um dispositivo.
- Pronto para deploy na Vercel após configurar as variáveis.

## Importante: ainda não é um sistema pronto para produção
O painel administrativo, geração de seriais, download temporário e integração com armazenamento ainda precisam ser implementados. O campo de ID é fornecido pelo instalador; para produção, o instalador Windows deverá gerar e persistir um identificador próprio. Um ID de hardware não deve ser tratado como impossível de falsificar.

## Rodar localmente
Requer Node.js 20.9+.
1. `npm install`
2. Copie `.env.example` para `.env.local`.
3. Preencha as credenciais do projeto Supabase.
4. Execute `supabase/schema.sql` no SQL Editor do Supabase.
5. `npm run dev`

## Publicar na Vercel pelo celular
1. Envie esta pasta para um repositório GitHub.
2. Entre em Vercel e importe o repositório.
3. Configure `NEXT_PUBLIC_SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
4. Faça o deploy.

Nunca coloque `SUPABASE_SERVICE_ROLE_KEY` em variáveis `NEXT_PUBLIC_*`, no navegador ou no GitHub.

## Próximas etapas
1. Painel administrativo autenticado para gerar, listar, revogar e reatribuir licenças.
2. Criar licenças usando hash SHA-256 do serial (não armazenar o serial em texto puro).
3. Integração Cloudflare R2 para os arquivos grandes e links assinados de curta duração.
4. API de autorização de download com validação da licença/dispositivo.
5. Instalador Windows que obtenha e guarde o ID do dispositivo e valide a licença online.
6. Limites de requisição, logs, backups e política de privacidade.

## Direitos e marcas
Ginga PES é um projeto independente. Use somente arquivos e marcas que você tenha autorização para distribuir.


## Painel administrativo da loja
- Acesse `/admin` no domínio publicado.
- Execute `supabase/admin-schema.sql` no SQL Editor do projeto Supabase para criar as tabelas do catálogo, pedidos, suporte e feedbacks.
- Configure na Vercel as variáveis `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `NEXT_PUBLIC_SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
- `ADMIN_PASSWORD` deve ser uma senha forte e exclusiva. Gere `ADMIN_SESSION_SECRET` com `openssl rand -base64 48` (ou outro segredo aleatório com pelo menos 32 caracteres).
- Nunca exponha a chave `SUPABASE_SERVICE_ROLE_KEY` em variáveis públicas ou no navegador.
- A sessão administrativa é protegida por cookie HttpOnly e expira em 8 horas.

O painel oferece edição de catálogo (incluindo URL da imagem), visualização e atualização manual de status de pedidos, gestão de chamados e moderação de feedbacks. A confirmação automática de pagamentos exige integração com um gateway e webhook; o checkout público e os formulários de abertura de chamados/feedback ainda precisam ser conectados antes de receberem dados reais. As alterações no catálogo são salvas no Supabase; a sincronização automática com a vitrine pública ainda é uma etapa separada.

## Ginga Patch 2K27 — recursos novos

- A página inicial exibe automaticamente as publicações com status **published** cadastradas no gerenciador.
- Gerenciador protegido: `/admin/conteudo` (também acessível pelo painel `/admin`).
- A área **Pedidos** exige login do cliente e consulta os pedidos vinculados ao e-mail autenticado.
- A equipe pode liberar um link HTTPS de entrega em Painel > Pagamentos; o cliente só verá o link quando o pedido estiver com pagamento confirmado.
- O gerenciador de conteúdo usa o bucket público `site-images` já criado pelo esquema administrativo.

### SQL adicional obrigatório

No SQL Editor do Supabase, execute uma vez, nesta ordem:

1. `supabase/content-manager.sql`
2. `supabase/customer-orders-downloads.sql`

Não execute arquivos de migração se as mesmas colunas/tabelas já tiverem sido criadas manualmente. As variáveis existentes `ADMIN_PASSWORD` e `ADMIN_SESSION_SECRET` devem ser preservadas. Não publique `SUPABASE_SERVICE_ROLE_KEY` no navegador ou no GitHub.

### Marca e logotipo

Depois do deploy, entre em `/admin` > **Imagens do site** e envie o escudo oficial no slot **Logo**. A página inicial passa a usar essa imagem no cabeçalho e no destaque principal. Não foram adicionadas fotografias de jogadores.
