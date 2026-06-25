# ⚡ Quiz Inteligente com IA (Gemini 2.5 Flash)

Um jogo de perguntas e respostas dinâmico e interativo onde as questões são geradas em tempo real utilizando a inteligência artificial do Google Gemini. Desenvolvido com foco em desempenho, segurança no navegador e experiência do usuário premium, o projeto funciona de forma totalmente autônoma (*Client-Side Only*) e possui suporte a competições com ranking local (Modo Feira).

---

## 🎯 Objetivo do Projeto

O objetivo do **Quiz Inteligente com IA** é proporcionar uma experiência gamificada e altamente interativa para feiras de tecnologia, workshops e apresentações.

Ele demonstra como integrar APIs de Inteligência Artificial Generativa diretamente em uma aplicação web moderna sem a necessidade de manter e pagar por um servidor backend próprio. Os participantes podem competir gerando quizzes personalizados sobre qualquer assunto e nível de dificuldade, enquanto a aplicação gerencia as pontuações e gera um placar de líderes (Leaderboard) local com ordenação por precisão e menor tempo de resposta.

---

## 🛠️ Tecnologias Utilizadas

A aplicação adota um stack moderno com tecnologias consolidadas para garantir fluidez, interatividade e tipagem estrita:

*   **React 19 & TypeScript:** Biblioteca de UI atualizada na última versão e linguagem com tipagem estática para maior robustez e manutenibilidade do código.
*   **Vite:** Ferramenta de build rápida e moderna para empacotamento ágil de assets e Hot Module Replacement (HMR).
*   **TailwindCSS (v3):** Framework CSS baseado em classes utilitárias para desenvolvimento de um layout elegante, responsivo e estilizado sob medida.
*   **Framer Motion:** Biblioteca de animações poderosa para criar transições suaves de tela, efeitos nos cards de perguntas e micro-interações premium.
*   **Canvas Confetti:** Biblioteca para efeitos visuais de confete e celebração na tela de resultados ao final do quiz.
*   **Zod:** Biblioteca de declaração e validação de schemas de dados, utilizada para validar inputs de formulários e respostas estruturadas de APIs.
*   **BcryptJS:** Biblioteca de hashing utilizada no cliente para criptografar as senhas dos participantes no banco de dados local.
*   **Vitest & Happy-Dom:** Ambiente e executores de testes unitários e de integração extremamente velozes que simulam o DOM do navegador em memória para garantir a corretude das regras de negócio.

---

## 🏗️ Arquitetura da Aplicação (Frontend-Only / Serverless)

Uma das principais características do projeto é a sua arquitetura **Client-Side Only / Serverless**. Toda a lógica que comumente residiria em um backend foi portada de forma segura para rodar exclusivamente no navegador do cliente:

1.  **Persistência Local ([sessionStore.ts](file:///c:/Users/lokao/Documents/quiz/src/services/sessionStore.ts) & `localStorage`):**
    *   As contas de usuários registradas, as pontuações de partidas, as sessões de login e as chaves de API do Gemini criptografadas são armazenadas inteiramente no `localStorage` do navegador do usuário.
2.  **Autenticação JWT Autônoma ([token.ts](file:///c:/Users/lokao/Documents/quiz/src/utils/token.ts)):**
    *   O login é estruturado com tokens JWT (JSON Web Tokens) assinados e validados no navegador usando a **Web Crypto API** nativa (`window.crypto.subtle`) com assinatura HMAC-SHA256, impedindo a falsificação de sessões por alteração direta de estado.
3.  **Controle de Taxa (Rate Limiting):**
    *   Um sistema local de rate limit previne ataques de força bruta no formulário de login tradicional, bloqueando tentativas suspeitas temporariamente (5 tentativas incorretas bloqueiam o login por 30 minutos).
4.  **Painel do Administrador ([AdminPanel.tsx](file:///c:/Users/lokao/Documents/quiz/src/components/Admin/AdminPanel.tsx)):**
    *   Painel restrito para organizadores que permite visualizar todos os usuários cadastrados e gerenciar/limpar o histórico de pontuações e rankings do leaderboard.

---

## 🛡️ Segurança e Criptografia de Credenciais

Para proteger as chaves de API individuais fornecidas pelos participantes no navegador, a aplicação adota padrões de criptografia de alto nível descritos em [encryption.ts](file:///c:/Users/lokao/Documents/quiz/src/utils/encryption.ts):

*   **Derivação de Chaves (PBKDF2):** A senha do usuário é combinada com um sal aleatório de 16 bytes e passa por **100.000 iterações** de hashing com SHA-256 para gerar uma chave criptográfica forte de 256 bits.
*   **Criptografia Simétrica (AES-GCM 256 bits):** A chave de API do Gemini é cifrada localmente com o algoritmo AES-GCM usando um vetor de inicialização (IV) de 12 bytes.
*   **Armazenamento Seguro:** Apenas os metadados criptografados (sal, IV e o texto cifrado) são guardados no `localStorage`. A chave real em texto claro só existe de forma efêmera na memória do React durante a sessão ativa, sendo descriptografada apenas no momento de fazer a chamada à API do Gemini.

---

## 🤖 Integração com LLM (Google Gemini)

O motor que alimenta as perguntas do quiz é o modelo **Gemini 2.5 Flash** da Google, gerenciado pelo [llmService.ts](file:///c:/Users/lokao/Documents/quiz/src/services/llmService.ts):

*   **Integração Direta via REST:** As requisições são enviadas diretamente para a API oficial do Gemini sem bibliotecas pesadas de terceiros usando chamadas nativas `fetch`.
*   **Saída Estruturada em JSON:** No corpo da requisição, a opção `generationConfig.responseMimeType: 'application/json'` é ativada. Isso força o modelo a retornar a estrutura exata do quiz em formato JSON, evitando a necessidade de regex ou parsers frágeis para remover blocos markdown (\`\`\`json).
*   **Mecanismo de Resiliência (Fallback Local):** Se a chave do Gemini não for fornecida, se a chamada falhar ou se o usuário estiver offline, a aplicação detecta o erro e recorre a um banco de dados local de perguntas pré-cadastradas nos tópicos `Python`, `História` e `Biologia`, garantindo que o jogo nunca pare.

---

## 🎪 Modo Feira (Fair Mode)

Para simplificar a participação de pessoas em eventos rápidos ou demonstrações presenciais:

1.  **Ativação:** Pode ser ativado definindo `FAIR_MODE: true` em [config.ts](file:///c:/Users/lokao/Documents/quiz/src/config.ts).
2.  **Login Rápido:** O formulário de login tradicional é substituído pelo formulário rápido [FairLoginForm.tsx](file:///c:/Users/lokao/Documents/quiz/src/components/Auth/FairLoginForm.tsx) que pede apenas o Nome e, opcionalmente, o Email. O sistema cria automaticamente um perfil provisório de convidado ("guest").
3.  **Chave de API Compartilhada:** O organizador do evento pode colocar uma chave padrão na propriedade `DEFAULT_API_KEY` do arquivo [config.ts](file:///c:/Users/lokao/Documents/quiz/src/config.ts). A aplicação criptografa essa chave automaticamente usando uma senha comum interna (`FairModePassword123!`) e a fornece para todos os participantes de forma transparente.

---

## 🚀 Como Rodar o Projeto Passo a Passo

### Pré-requisitos
*   **Node.js** (versão 18 ou superior recomendada)
*   **NPM** (ou outro gerenciador de pacotes compatível como Yarn, Pnpm, Bun)

### Passo 1: Instalar as Dependências
Instale todas as dependências requeridas pelo Vite e pelas bibliotecas de estilo/criptografia:
```bash
npm install
```

### Passo 2: Configurar a Chave do Gemini (Opcional)
Você tem duas opções para alimentar o quiz com a IA do Gemini:
1.  **Global (Recomendado para Eventos):** Abra o arquivo [config.ts](file:///c:/Users/lokao/Documents/quiz/src/config.ts) e insira sua chave de API na propriedade `DEFAULT_API_KEY`.
2.  **Individual:** Deixe a propriedade `DEFAULT_API_KEY` vazia. Ao iniciar a aplicação, ela solicitará que você insira uma API Key no seu primeiro acesso.
*Nota: Se nenhuma chave for configurada, o quiz funcionará em Modo Offline utilizando as perguntas locais mockadas.*

### Passo 3: Executar o Servidor de Desenvolvimento
Inicie o servidor de desenvolvimento local:
```bash
npm run dev
```
Acesse no seu navegador em: **`http://localhost:5173/`**

### Passo 4: Executar os Testes Unitários
Para validar se todos os serviços de criptografia, validação de tokens e lógica do quiz continuam funcionando perfeitamente, execute:
```bash
npm run test
```

### Passo 5: Compilar para Produção (Build)
Para compilar e otimizar a aplicação para ser hospedada em serviços estáticos (como GitHub Pages, Vercel, Netlify, etc.):
```bash
npm run build
```
Os arquivos gerados serão salvos no diretório `/dist`.

---

## 📐 Diretrizes e Padrões Seguidos no Desenvolvimento

O projeto foi codificado sob severo rigor técnico seguindo as seguintes diretrizes de engenharia:

*   **Princípio de Responsabilidade Única (SRP):** Toda a lógica de backend simulada foi separada em serviços especializados (como [llmService.ts](file:///c:/Users/lokao/Documents/quiz/src/services/llmService.ts), [authService.ts](file:///c:/Users/lokao/Documents/quiz/src/services/authService.ts), [encryption.ts](file:///c:/Users/lokao/Documents/quiz/src/utils/encryption.ts)).
*   **Testes Automatizados Rigorosos:** Cada comportamento central da aplicação possui testes unitários e de integração localizados na pasta [src/tests](file:///c:/Users/lokao/Documents/quiz/src/tests) que validam fluxos de sucesso e tratamentos de exceção.
*   **Tipagem Estrita (TypeScript):** Não há uso do tipo genérico `any`. Todas as estruturas de dados, dados criptografados, questões e retornos de funções estão estritamente definidos nos arquivos do diretório [src/types](file:///c:/Users/lokao/Documents/quiz/src/types).
*   **UX Responsiva e Micro-animações:** Estilos fluidos baseados no TailwindCSS que se adaptam a telas de celulares e computadores, com transições gerenciadas por Framer Motion e tratamento explícito de estados de carregamento (Loading) enquanto a IA processa o prompt.
