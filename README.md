# Atlas

Assistente pessoal integrado para organizar agenda, hábitos, projetos e finanças.

## Direção do produto

- Interface responsiva PWA, com foco em Android e web.
- Identidade visual: branco, verde menta e grafite; cartões suaves, tipografia moderna e ícones lineares.
- Navegação principal: Início, Agenda, Projetos, Hábitos, Saúde e Finanças.
- Desenvolvimento incremental, com validação do usuário antes de expandir funcionalidades.
- Privacidade e baixo custo: Firebase em camada gratuita quando viável; finanças via lançamento manual e importação OFX/CSV, sem credenciais bancárias/Open Finance na primeira versão.

## Atlas IA — base técnica inicial

- Backend callable Firebase Cloud Functions (2ª geração), região `southamerica-east1`.
- A função `atlasAssistant` exige Firebase Authentication.
- A chave da OpenAI é lida como secret `OPENAI_API_KEY`; nunca deve ser colocada no frontend ou commitada.
- Modelo configurável pela variável de ambiente `ATLAS_AI_MODEL` (fallback inicial `gpt-6.2`).
- Firestore rules restringem leitura e escrita aos documentos sob `users/{uid}`; o restante é negado.
- Nesta fase, a função apenas conversa. Ainda não executa mutações de Agenda/Anotações: os módulos atuais usam localStorage e a migração/persistência, além das ferramentas de ação com confirmação para exclusões, será uma próxima etapa.

### Preparação e deploy (requer projeto Firebase configurado)

1. Instale Firebase CLI e autentique-se.
2. Associe o repositório a um projeto Firebase localmente (`firebase use --add`; não versionar IDs de projeto/segredos sem aprovação).
3. Defina a chave de API como secret: `firebase functions:secrets:set OPENAI_API_KEY`.
4. Compile: `npm install --prefix functions && npm run build --prefix functions`.
5. Deploy do backend: `firebase deploy --only functions:atlasAssistant`.
6. Ative Firebase Authentication no console e configure o provedor de login antes de conectar a interface.

## Status

Protótipos de UI estão em implementação incremental. O backend inicial de conversa foi preparado; o aplicativo ainda não possui autenticação conectada nem persistência centralizada nos módulos atuais.
