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
