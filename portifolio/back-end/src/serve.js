
import app from './app.js'
import { conexao } from './config/conexao.js'
import { obterSegredo } from './config/jwt.js'
import { atualizarBanco } from './config/migracoes.js'
import { garantirPastaUploads } from './config/uploads.js'
import './models/index.js';

const PORT = process.env.PORT || 3000

function explicarErro(error) {
    const codigo = error.original?.code || error.parent?.code || error.code

    if (codigo === 'ECONNREFUSED') return 'O MySQL não respondeu. Ligue o MySQL e rode o comando de novo.'
    if (codigo === 'ER_ACCESS_DENIED_ERROR') return 'Usuário ou senha do MySQL incorretos. Confira DB_USER e DB_PASSWORD no arquivo .env.'
    if (codigo === 'ER_BAD_DB_ERROR') return 'O banco de dados não existe. Crie no MySQL com: CREATE DATABASE portifolio;  (ou ajuste DB_NAME no .env).'
    if (codigo === 'ENOTFOUND') return 'Endereço do MySQL não encontrado. Confira DB_HOST no arquivo .env.'
    if (codigo === 'EADDRINUSE') return 'Feche o outro terminal que já está rodando o back-end, ou mude a PORT no .env (e o BACKEND em front/vite.config.js).'

    return ''
}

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
        obterSegredo()

        if (process.env.DB_PASSWORD === undefined) {
            console.log('Aviso: DB_PASSWORD não está no arquivo .env (será usada senha vazia no MySQL).')
        }

        await conexao.sync()

        const mudancas = await atualizarBanco()

        mudancas.forEach((mudanca) => console.log('Banco atualizado:', mudanca))

        garantirPastaUploads()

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
