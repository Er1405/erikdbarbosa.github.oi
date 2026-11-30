import app from './app.js'
import { conexao } from './config/conexao.js'
import { obterSegredo } from './config/jwt.js'
import { atualizarBanco } from './config/migracoes.js'
import { garantirPastaUploads } from './config/uploads.js'
import './models/index.js';

const PORT = process.env.PORT || 3000

// Traduz os erros mais comuns para uma dica simples (em português).
function explicarErro(error) {
    const codigo = error.original?.code || error.parent?.code || error.code

    if (codigo === 'ECONNREFUSED') return 'O MySQL não respondeu. Ligue o MySQL e rode o comando de novo.'
    if (codigo === 'ER_ACCESS_DENIED_ERROR') return 'Usuário ou senha do MySQL incorretos. Confira DB_USER e DB_PASSWORD no arquivo .env.'
    if (codigo === 'ER_BAD_DB_ERROR') return 'O banco de dados não existe. Crie no MySQL com: CREATE DATABASE portifolio;  (ou ajuste DB_NAME no .env).'
    if (codigo === 'ENOTFOUND') return 'Endereço do MySQL não encontrado. Confira DB_HOST no arquivo .env.'
    if (codigo === 'EADDRINUSE') return 'Feche o outro terminal que já está rodando o back-end, ou mude a PORT no .env (e o BACKEND em front/vite.config.js).'
    return ''
}

// Mostra o motivo bem visível e encerra com código 1 (código 1 = "deu erro").
// Assim o nodemon avisa que o programa "crashed" em vez de parecer que terminou normalmente.
function falharAoIniciar(error) {
    console.log('')
    console.log('==================== O BACK-END NÃO INICIOU ====================')
    console.log('Motivo:', error.message)

    const dica = explicarErro(error)
    if (dica) console.log('Dica:  ', dica)

    console.log('Enquanto o back-end estiver desligado, o site mostra "Desconectado".')
    console.log('================================================================')
    process.exit(1)
}

const Servidor = async () => {
    try {
        // Antes de tudo, confere se o JWT_SECRET está configurado no .env
        obterSegredo()

        // A senha do MySQL vem do arquivo .env (DB_PASSWORD)
        if (process.env.DB_PASSWORD === undefined) {
            console.log('Aviso: DB_PASSWORD não está no arquivo .env (será usada senha vazia no MySQL).')
        }

        // sync() só cria as tabelas que ainda não existem (por exemplo "usuarios" e "perfil")
        // e NÃO altera as existentes.
        // NUNCA use sync({ force: true }): isso apaga todas as tabelas e os dados!
        await conexao.sync()

        // Adiciona ao banco antigo as colunas novas (papel do usuário e imagem do conteúdo)
        // e garante os 4 bimestres. Só cria o que falta; nunca apaga nada.
        const mudancas = await atualizarBanco()
        mudancas.forEach((mudanca) => console.log('Banco atualizado:', mudanca))

        // Pasta onde ficam as imagens enviadas
        garantirPastaUploads()

        // No Express 5, esta função também é chamada se houver erro ao abrir a porta
        // (por exemplo, porta já em uso). Por isso conferimos o "erro" primeiro.
        app.listen(PORT, (erro) => {
            if (erro) {
                if (erro.code === 'EADDRINUSE') {
                    erro.message = `A porta ${PORT} já está em uso.`
                }
                return falharAoIniciar(erro)
            }

            console.log(`Servidor rodando em http://localhost:${PORT}`)
        })
    } catch (error) {
        falharAoIniciar(error)
    }
}

await Servidor()
