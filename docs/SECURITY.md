# YOMI — Segurança e Regras

## Controles Implementados
1. **Default Deny (`firestore.rules` & `storage.rules`)**: Todas as rotas não explicitamente correspondidas são negadas.
2. **E-mail Verificado Obrigatório**: Todas as escritas autenticadas exigem `request.auth != null && request.auth.token.email_verified == true`.
3. **Proprietário Exclusivo e Imutável**: `john.joaoneves@gmail.com` (`email_verified == true`) recebe `OWNER` exclusivamente; as regras bloqueiam alteração de papel ou status desse usuário.
4. **Isolamento de PII**: Documentos `/users/{userId}` (e-mail, telefone, nome completo) só podem ser lidos pelo próprio titular ou por `ADMIN`/`OWNER`.
5. **Unicidade de `@username`**: Transação atômica reserva `/usernames/{username}` (`!exists(...)`) e torna `username` imutável após criação.
6. **Prevenção de Auto-Escalação**: Clientes não podem definir ou editar `role` além de `'READER'` nem `status` além de `'ACTIVE'` no cadastro/perfil.
7. **Rascunhos e Páginas Protegidos**: Obras e capítulos com `published == false` só são acessíveis a `EDITOR`, `ADMIN` ou `OWNER`.
8. **Logs de Auditoria Imutáveis**: `/auditLogs/{logId}` permite apenas criação por equipe verificada (`update, delete: if false`).
9. **Observação sobre Storage Rules**: `storage.rules` está versionado na raiz do projeto, porém o `DeployRules` da plataforma implanta apenas `firestore.rules`; `storage.rules` requer publicação manual via Firebase CLI/Console (`REQUIRES_EXTERNAL_CONFIGURATION`).
