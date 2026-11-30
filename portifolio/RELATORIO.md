# Relatório — Quem Sou Eu?, imagens, usuários por papel e testes

## 0. O que encontrei no ZIP que você enviou (e como tratei)

O ZIP era a minha entrega anterior **mais edições suas**. Preservei o que funcionava e ajustei o que contrariava o seu novo prompt:

| Edição sua | O que fiz |
|---|---|
| `dotenv` em `serve.js` e `package.json` | **Mantido.** Agora o `dotenv` é carregado em `conexao.js` (assim também funciona nos scripts `criar-usuario` e `seed`) e roda em silêncio |
| Senha do MySQL (`123456789`) escrita como valor padrão em `conexao.js` | **Removida do código** (o prompt proíbe segredos no código). **Ação sua:** o `.env` precisa ter `DB_PASSWORD=` (seu `.env` antigo só tinha `JWT_SECRET` e `JWT_EXPIRES_IN`). O servidor avisa se faltar |
| Um texto longo (parece o seu segredo) no lugar do exemplo em `jwt.js` | **Restaurado** o texto de exemplo. O segredo deve ficar só no `.env`. Como esse texto ficou num arquivo de código e foi enviado, **recomendo gerar um `JWT_SECRET` novo** (README, passo 2); isso apenas desloga quem estiver conectado |
| `criarUsuario.js` na versão antiga | Atualizado (modo direto e papel `admin`/`usuario`) |
| `back-end/.env` dentro do ZIP | **Não foi copiado para o pacote entregue** (segredos). Mantenha o seu |

## 1. Arquivos criados, modificados e removidos

**Criados (back-end):** `src/config/migracoes.js`, `src/config/uploads.js`, `src/middlewares/uploadImagem.js`, `src/models/perfilModel.js`, `src/controllers/perfilController.js`, `src/controllers/usuarioController.js`, `src/routes/perfilRoutes.js`, `src/routes/usuarioRoutes.js`, `uploads/.gitkeep`, `tests/{imagens,usuarios,perfil,migracao}.test.js`
**Criados (front):** `src/componentes/CampoImagem.jsx`, `src/paginas/QuemSouEu.jsx`, `src/paginas/Usuarios.jsx`
**Modificados (back-end):** `package.json` (multer), `.env.example`, `.gitignore`, `src/app.js`, `src/serve.js`, `src/config/{conexao,jwt}.js`, `src/criarUsuario.js`, `src/middlewares/autenticacao.js` (+`exigirAdmin`), `src/models/{usuarioModel,conteudoModel,index}.js`, `src/controllers/{authController,conteudoController}.js`, `src/routes/conteudoRoutes.js`, `tests/{ajuda,auth.test}.js`, `README.md`
**Modificados (front):** `src/App.jsx`, `src/api.js`, `src/constantes.js`, `src/utilitarios.js`, `src/styles.css`, `src/contexto/AuthContext.jsx`, `src/componentes/{Cabecalho,MenuLateral,ModalLeitura}.jsx`, `src/paginas/Conteudos.jsx`, `vite.config.js`, `README.md`
**Raiz:** `README.md`, `RELATORIO.md`
**Removido:** `front/src/paginas/VisaoGeral.jsx` (e todo o CSS da visão geral). Era o pedido.

## 2. Mudanças no banco (nenhum dado apagado)

- Tabela nova **`perfil`** (apresentação "Quem Sou Eu?", uma linha).
- Coluna nova **`usuarios.papel`** (`admin`/`usuario`, padrão `usuario`).
- Coluna nova **`conteudos.imagem`** (caminho, pode ser vazio).
- Aplicadas automaticamente ao iniciar o servidor (`migracoes.js`), só se faltarem; SQL equivalente no README (executei esse SQL num banco de rascunho: funciona).
- **Decisão que você deve conhecer:** na 1ª atualização, o usuário **mais antigo** vira administrador (para ninguém perder acesso). Os demais ficam como `usuario`. Isso acontece uma única vez e nunca de novo.
- Os 4 bimestres são criados se faltarem (nunca alteram os existentes).

## 3. Como foi resolvido o "Quem Sou Eu?"

Uma tabela própria (`perfil`) guarda **nome, subtítulo, texto e imagem**, preenchidos pelo site por quem tem login. Nada de texto pessoal foi escrito por mim. Abaixo da apresentação, a página também mostra as **respostas que já existiam** na seção "Quem Sou Eu?" das matérias (seus dados antigos aparecem lá). É a página inicial, pública, e a Visão geral foi removida (menu, navegação, página inicial e pós-login).

## 4. Resultados dos testes realmente executados

| Verificação | Resultado |
|---|---|
| **`npm test`** (Vitest + Supertest, SQLite em memória, imagens em pasta temporária), também numa instalação nova a partir do ZIP | **147 de 147 passaram** (7 arquivos: auth 22, permissões 26, usuários 22, imagens 29, perfil 13, validações 29, migração 6) |
| **Teste de mutação** (quebrei de propósito): tirar `exigirAdmin`; receber a imagem antes de conferir o login; desligar a conferência do conteúdo do arquivo; não apagar o arquivo ao excluir; permitir o admin mudar o próprio papel; migração sem promover admin | Os testes **falharam nos 6 casos** e voltaram a 147/147 ao restaurar |
| **MySQL (MariaDB) com banco ANTIGO** (sem `papel`, `imagem`, `perfil`): subir o servidor novo | Colunas e tabela criadas; 27 linhas antigas intactas (conferi coluna por coluna); nomes, e-mails e **hashes das senhas dos usuários idênticos**; maria (mais antiga) virou admin |
| Upload real (`curl`): perfil e conteúdo com PNG; GIF, TXT, `.png` falso (conteúdo PHP) e arquivo > 5 MB | 200/201 nos válidos; 400, 400, 400 e **413** nos inválidos; nenhum arquivo sobra na pasta |
| **Reiniciar o servidor** depois de enviar imagens | Apresentação, conteúdo e as 2 imagens continuaram lá, **idênticas byte a byte** |
| Substituir e remover imagem de um conteúdo (MySQL real) | Arquivo antigo apagado nas duas operações |
| Permissões no servidor real: visitante 401; usuário comum 403 em `/usuarios` (inclusive criando admin); admin cria usuário e ele consegue entrar | OK |
| `criar-usuario`: modo direto e perguntando (senha oculta), papel `admin`/`usuario`, papel inválido recusado, promover existente | OK |
| `npm run lint` e `npm run build` do front, também em instalação nova | 0 erros; build ok |
| **Interface React real** contra servidor + MySQL (DOM simulado): **55 verificações** | **55 de 55 passaram** |
| Expiração de sessão (token rejeitado, token que vence sozinho, token já vencido) | 5 de 5 passaram |

A interface foi testada em: primeira página e visitante, login de usuário comum e de administrador, edição da apresentação com imagem, upload com pré-visualização, recusa de GIF e de imagem > 5 MB já na tela, substituir/remover imagem, miniaturas, leitura, exclusão com confirmação, e a tela de usuários (criar, editar, excluir, e-mail repetido, auto-proteção).

## 5. O que NÃO foi verificado (para ser transparente)

- **Navegador real e celular.** Não tive um. A lógica e a integração estão testadas, mas **o visual (cores, espaçamento, a página "Quem Sou Eu?" e o menu no celular) eu não vi**. Dê uma olhada e me diga o que ajustar.
- **O seletor de arquivos nativo** (janela do Windows/galeria do celular): nos testes simulei a escolha do arquivo no campo `input type="file"`. O botão chama esse campo, mas a janela nativa em si eu não exercitei.
- **MySQL 8:** testei em MariaDB 10.11 (compatível). **O seu banco real não foi acessado.**
- No seu banco as chaves estrangeiras antigas podem continuar `ON DELETE CASCADE` (o `sync()` não altera tabelas existentes). Pelo sistema nada é apagado em cascata, mas um `DELETE` manual direto no MySQL poderia.
- O ambiente de teste encerrava o servidor entre as chamadas; reiniciei e repeti, e os números acima são de execuções completas.

## 6. Limites e decisões

- Cada conteúdo tem **uma** imagem. Imagens são **públicas** (quem tiver o endereço vê).
- Sem limite de tentativas de login (considere `express-rate-limit` ao publicar) e use HTTPS ao publicar.
- Não é possível remover o último administrador pela tela: o administrador não pode excluir a própria conta nem mudar o próprio papel.
- E-mail de usuário não é editável (para corrigir, exclua e recrie).

## 7. Ainda depende de você / dos PDFs

Os PDFs continuam sem ser anexados:
1. **Seções do SENAI** (nomes e se são anuais ou bimestrais): o SENAI tem as 8 unidades mas nenhuma seção, então ainda não dá para cadastrar conteúdo do SENAI.
2. Se o SENAI usa bimestres.
3. Se os nomes das matérias e seções do SESI batem com os dos PDFs.
4. A regra "um conteúdo por matéria + seção + bimestre": se algum PDF pedir vários textos na mesma combinação, ela precisará mudar.
5. **Preencher a apresentação "Quem Sou Eu?"** pelo site e conferir o `.env` (`DB_PASSWORD`, novo `JWT_SECRET`).
