# Portfólio Escolar — SESI e SENAI

Duas pastas:

| Pasta | O que é | Tecnologias | Endereço |
|---|---|---|---|
| `back-end/` | API, login, imagens e acesso ao MySQL | Node.js, Express, Sequelize, MySQL, JWT, Multer | http://localhost:3000 |
| `front/` | O site | React, Vite, CSS | http://localhost:5173 |

## O que o site faz

- **A primeira página é "Quem Sou Eu?"**: uma apresentação única (nome, texto e imagem) lida da tabela `perfil`. Ela é compartilhada por todas as matérias e instituições; não existe uma apresentação diferente para cada matéria. Qualquer pessoa pode visualizar.
- **Não existe tela "Visão geral".** Menu: Quem Sou Eu? · Instituições · Matérias / Unidades · Seções · Conteúdos · (só administrador) Usuários.
- **Tudo é cadastrado pelo próprio site** (sem Postman): apresentação, instituições, matérias, seções, conteúdos com imagem. Contas também podem ser criadas na tela inicial com um código de autorização.
- **Três tipos de acesso:**

| | Visitante (sem login) | Usuário | Administrador |
|---|---|---|---|
| Ver tudo (apresentação, matérias, seções, respostas, imagens) | ✅ | ✅ | ✅ |
| Cadastrar, editar, excluir conteúdos, matérias, seções, instituições, apresentação | ❌ (401) | ✅ | ✅ |
| Enviar, trocar ou remover imagens | ❌ (401) | ✅ | ✅ |
| Gerenciar usuários (criar contas) | ❌ (401) | ❌ (403) | ✅ |

A proteção é feita **no back-end**: o tipo de acesso fica guardado no banco, e **não** no token nem no que o site envia. Esconder um botão não dá permissão a ninguém.

---

## 1. Requisitos (Windows)

- **Node.js 20 ou mais novo** (recomendado a versão LTS: https://nodejs.org). Confira: `node -v`
- **MySQL** ligado, com o banco `portifolio` (o mesmo que você já usa).

> **Faça backup antes de começar:** `mysqldump -u root -p portifolio > backup_portifolio.sql`
> As imagens ficam na pasta `back-end/uploads`: inclua-a nos seus backups.

## 2. Configurar o back-end (`.env`)

```powershell
cd back-end
Copy-Item .env.example .env
notepad .env
```

**Se você já tem um `.env` de uma versão anterior, mantenha-o e confira se ele tem TODAS estas linhas** (a senha do MySQL **não fica mais escrita no código**):

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=a_senha_do_seu_mysql
DB_NAME=portifolio
JWT_SECRET=um_texto_aleatorio_com_pelo_menos_32_caracteres
JWT_EXPIRES_IN=2h
CODIGO_CADASTRO=um_codigo_secreto_longo_e_unico
```

Para gerar um `JWT_SECRET` novo:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

- **Nunca coloque senha nem segredo dentro dos arquivos `.js`** e nunca compartilhe o `.env`. O ZIP traz só o `.env.example`, sem segredos.
- O servidor **recusa iniciar** se o `JWT_SECRET` estiver vazio, for o do exemplo ou tiver menos de 32 caracteres.

## 3. Instalar e ligar o back-end

```powershell
npm install
npm run dev
```

Deve aparecer `Servidor rodando em http://localhost:3000`. **Deixe este terminal aberto.**

**Na primeira vez com um banco antigo**, o servidor atualiza o banco sozinho e mostra o que fez, por exemplo:

```
Banco atualizado: coluna usuarios.papel criada
Banco atualizado: maria@escola.com virou administrador
Banco atualizado: coluna conteudos.imagem criada
```

Isso **só acrescenta** colunas/tabelas e nunca apaga nem altera seus dados (detalhes na seção 9).

## 4. Criar o primeiro administrador

O **usuário mais antigo** do banco vira administrador automaticamente na primeira atualização (assim você não perde o acesso). Para criar um administrador novo, ou promover alguém, rode na pasta `back-end` (copie, cole e troque os dados):

```powershell
node src/criarUsuario.js "Seu Nome" "seu@email.com" "uma-senha-forte" admin
```

(O último valor é o tipo de acesso: `admin` ou `usuario`. Se o e-mail já existir, a senha e o tipo dele são atualizados.)
Ou pergunte: `npm run criar-usuario` (a senha aparece como `*`).

Não existe conta padrão nem senha conhecida. Para criar uma conta pela tela inicial, a pessoa deve escolher **Criar conta** e informar o `CODIGO_CADASTRO` configurado no `.env`. O servidor sempre cria essa conta com papel `usuario`; o código não cria administradores. Administradores também podem gerenciar usuários pelo menu **Usuários**.

## 5. Ligar o front-end

Abra **outro** PowerShell (o site precisa dos **dois terminais abertos**):

```powershell
cd front
npm install
npm run dev
```

Abra **http://localhost:5173**. Outros comandos: `npm run lint` e `npm run build` (gera `dist/` para publicar).

## 6. Como usar

1. Abra o site: aparece **Quem Sou Eu?**.
2. Para entrar, clique em **Entrar** e informe e-mail e senha. Para criar uma conta, escolha **Criar conta** e informe nome, e-mail, senha e o código secreto configurado no `.env`.
3. Em **Quem Sou Eu?** → **Preencher apresentação** (ou **Editar apresentação**): escreva o nome, o texto e escolha uma imagem. Nada vem escrito pronto: o texto é seu.
4. Em **Conteúdos**: escolha matéria, seção (e bimestre, que só aparece em seção bimestral), escreva a resposta e clique em **Adicionar imagem** para escolher uma foto do computador ou da galeria do celular. A pré-visualização aparece antes de salvar. Ao editar, dá para **trocar** ou **remover** a imagem.
5. Os 4 bimestres são criados automaticamente se faltarem.
6. Em **Matérias / Unidades**, o botão **Cadastrar unidades do SENAI** cadastra as 8 unidades que ainda faltarem.

**Imagens:** JPG, JPEG, PNG ou WEBP, até **5 MB**. O back-end confere o formato, o tamanho e o conteúdo do arquivo (não só a extensão). Ficam em `back-end/uploads`; no banco vai só o caminho (ex.: `/uploads/abc.png`). Substituir ou remover uma imagem apaga o arquivo antigo.

## 7. Testes do back-end (Vitest + Supertest)

```powershell
cd back-end
npm test
```

Usam um banco **SQLite na memória** e uma **pasta temporária** para as imagens, e se recusam a rodar se a conexão não for SQLite. **Não tocam no seu MySQL nem na sua pasta `uploads`.**
Cobrem login, JWT (válido, ausente, inválido, expirado), permissões (visitante, usuário, administrador), usuários, imagens (formatos, tamanho, arquivo disfarçado, substituir/remover/excluir), apresentação "Quem Sou Eu?", regras do portfólio (duplicados, anual × bimestral, SESI × SENAI) e a atualização do banco antigo.

## 8. Rotas da API

| Rota | Visitante | Usuário | Admin |
|---|---|---|---|
| `GET /perfil` · `GET /instituicoes` · `/materias` · `/secoes` · `/conteudos` · `/bimestres` · `GET /uploads/arquivo` | ✅ | ✅ | ✅ |
| `PUT /perfil` · `POST/PUT/DELETE` em instituições, matérias, seções, conteúdos | 401 | ✅ | ✅ |
| `GET/POST/PUT/DELETE /usuarios` | 401 | 403 | ✅ |
| `POST /auth/login` · `GET /auth/me` (exige token) | ✅ | ✅ | ✅ |

Imagens vão em `multipart/form-data`, campo `imagem` (`POST/PUT /conteudos`, `PUT /perfil`). Para remover, envie `removerImagem=true`.
Respostas: 400 (dado inválido), 401 (sem login), 403 (sem permissão), 404, 409 (duplicado/vínculo), 413 (imagem maior que 5 MB), 500.

## 9. Mudanças no banco (sem apagar nada) e SQL equivalente

O servidor faz isso sozinho ao iniciar (`src/config/migracoes.js`); quem preferir pode rodar o SQL à mão:

```sql
-- 1) tipo de acesso do usuário (o usuário mais antigo vira admin; os demais ficam como 'usuario')
ALTER TABLE usuarios ADD COLUMN papel ENUM('admin','usuario') NOT NULL DEFAULT 'usuario';
UPDATE usuarios SET papel = 'admin' WHERE id = (SELECT id FROM (SELECT MIN(id) AS id FROM usuarios) x);

-- 2) caminho da imagem do conteúdo
ALTER TABLE conteudos ADD COLUMN imagem VARCHAR(255) NULL;

-- 3) apresentação "Quem Sou Eu?" (tabela nova)
CREATE TABLE IF NOT EXISTS perfil (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  subtitulo VARCHAR(150) NULL,
  texto TEXT NOT NULL,
  imagem VARCHAR(255) NULL,
  createdAt DATETIME NOT NULL,
  updatedAt DATETIME NOT NULL
) ENGINE=InnoDB;
```

Nada é apagado: instituições, matérias, seções, bimestres e conteúdos existentes continuam como estão. Os 4 bimestres só são criados se faltarem.
`conexao.sync()` só **cria** tabelas que faltam. **Nunca** use `sync({ force: true })` (apaga tudo).

## 10. Problemas comuns

- **`[vite] http proxy error ... ECONNREFUSED` / site "Desconectado":** o back-end não está rodando. Abra um terminal em `back-end` e rode `npm run dev`. Se ele fechar sozinho, leia a caixa **"O BACK-END NÃO INICIOU"** (motivos comuns: `.env` ausente, `JWT_SECRET` vazio, MySQL desligado, senha do MySQL errada, banco inexistente). A página reconecta sozinha quando o back-end volta.
- **"Access denied for user":** falta `DB_PASSWORD` no `.env`, ou a senha está errada.
- **"A porta 3000 já está em uso":** já há um back-end aberto em outro terminal.
- **"Formato de imagem não permitido" / "A imagem é grande demais":** use JPG, PNG ou WEBP com até 5 MB.
- **As imagens sumiram:** a pasta `back-end/uploads` foi apagada ou trocada. Restaure do backup.
- **Erro ao instalar `sqlite3` (só afeta os testes):** rode `npm install` de novo (precisa de internet).

## 11. Estrutura

```
back-end/
  src/ app.js, serve.js
    config/        conexao.js, jwt.js, migracoes.js, uploads.js
    middlewares/   autenticacao.js (exigirLogin, exigirAdmin), uploadImagem.js (Multer)
    models/        instituicao, materia, secao, bimestre, conteudo, usuario, perfil
    controllers/   ... authController, usuarioController, perfilController
    routes/        ... authRoutes, usuarioRoutes, perfilRoutes
    criarUsuario.js, seed.js, dados/
  uploads/         imagens enviadas (não vão para o Git)
  tests/           auth, permissoes, usuarios, imagens, perfil, validacoes, migracao
front/src/
  App.jsx, api.js, contexto/AuthContext.jsx
  componentes/  menu, cabeçalho, CampoImagem, janelas (login, confirmação, leitura)
  paginas/      QuemSouEu, Instituicoes, Materias, Secoes, Conteudos, Usuarios
  styles.css    (as cores ficam nas variáveis do topo)
```

## 12. Limites de segurança que você deve conhecer

- Não há limite de tentativas de login (considere `express-rate-limit` ao publicar).
- **Use HTTPS** ao publicar; sem ele e-mail, senha e token trafegam sem proteção.
- Imagens são públicas (qualquer pessoa com o endereço vê), como pedido. Não envie fotos que não possam ser vistas.
- A evidência dos conteúdos continua sendo só texto/link (até 255 caracteres).
