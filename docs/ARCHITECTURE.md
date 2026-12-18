# YOMI — Arquitetura Técnica

## Visão Geral
Plataforma digital de leitura de quadrinhos, webtoons e mangás em pt-BR (`LEIA · DESCUBRA · EXPLORE`), construída em React 19 + TypeScript + Vite 6 + Tailwind CSS v4 sobre Firebase (`Auth`, `Cloud Firestore`, `Firebase Storage`) e PWA offline-first com `vite-plugin-pwa` + IndexedDB.

## Camadas
- **Autenticação & RBAC (`src/hooks/useAuth.tsx`)**: Google Sign-In via `signInWithPopup` com verificação obrigatória de `emailVerified` e cadastro único em `/users/{uid}` + `/usernames/{username}`. O proprietário exclusivo é `john.joaoneves@gmail.com` (`OWNER`), com papéis delegados em `staffRoles/{uid}` e convites por e-mail em `staffInvites/{email}`.
- **Persistência (`src/services/firebase.ts`, `src/services/yomiFirestore.ts`, `src/services/storage.ts`)**:
  - `firebase.ts` inicializa `getFirestore(app, firebaseConfig.firestoreDatabaseId)`, `getAuth(app)` e `getStorage(app)` com `testConnection()` e `handleFirestoreError`.
  - `yomiFirestore.ts` centraliza operações CRUD tipadas no Firestore e uploads no Storage.
  - `storage.ts` (`sogaStorage`) mantém estado reativo em memória/cache local e IndexedDB (`yomi_offline_db`) sincronizado com a nuvem.
- **Processamento Real de PDF (`src/services/pdfProcessor.ts`)**: Usa `pdfjs-dist` no navegador para validar PDFs (até 150 MB / 300 págs), renderizar cada página em `<canvas>`, converter em WebP/JPEG e enviar ao Firebase Storage, persistindo `chapterPages/{chapterId}`, `chapters/{chapterId}` e jobs em `uploads/{jobId}`.
- **Leitor (`src/components/reader/ReaderEngine.tsx`)**: Modos `LTR`, `RTL`, `WEBTOON` e `DOUBLE_PAGE`, fila de pré-carregamento (`PRELOAD_AHEAD = 3`), anotações privadas por página, marcadores, rastreamento de tempo com selo de marcos e rodapé de progresso restante.
- **Painel Editorial (`src/components/views/AdminView.tsx`)**: 6 módulos isolados por permissão (`Catálogo`, `Upload PDF`, `Moderação`, `Usuários`, `Equipe & Papéis`, `Configurações & Auditoria`).
