# Back-end — Portfólio Escolar

API em Node.js + Express + Sequelize + MySQL, com login JWT, papéis (admin/usuário) e envio de imagens (Multer).
As instruções completas estão no **README.md da raiz do projeto**.

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências |
| `npm run dev` | Liga o servidor em http://localhost:3000 (reinicia ao salvar) |
| `npm start` | Liga o servidor |
| `node src/criarUsuario.js "Nome" "email" "senha" admin` | Cria/atualiza um usuário (admin ou usuario) |
| `npm run criar-usuario` | O mesmo, perguntando |
| `npm run seed` | Cadastra dados iniciais que faltam (opcional, seguro) |
| `npm test` | Testes (Vitest + Supertest, SQLite em memória, imagens em pasta temporária) |


## Cadastro de contas com código de autorização

Para permitir que alguém crie uma conta pela tela de login, configure `CODIGO_CADASTRO` no `.env` do back-end com um código longo e difícil de adivinhar. Compartilhe esse código somente com pessoas autorizadas. A rota pública `/auth/cadastro` confere o código no servidor e sempre cria uma conta com papel `usuario`; o navegador não pode escolher virar administrador. Se `CODIGO_CADASTRO` não estiver definido, o cadastro fica desativado.

Exemplo (substitua por um valor secreto seu):

```env
CODIGO_CADASTRO=gere-um-codigo-longo-e-unico-aqui
```
