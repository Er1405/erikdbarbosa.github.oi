import react from '@vitejs/plugin-react'
import { createLogger, defineConfig } from 'vite'

// Endereço do back-end (Express). Mude aqui se ele rodar em outra porta.
const BACKEND = 'http://localhost:3000'

// Quando o back-end está desligado, o Vite não consegue encaminhar o pedido.
// Em vez de mostrar um erro enorme no terminal a cada pedido, mostramos UMA linha de ajuda
// (no máximo a cada 10 segundos) e devolvemos ao React uma resposta clara em JSON.
let ultimoAviso = 0

function aoFalharProxy(proxy) {
  proxy.on('error', (erro, req, res) => {
    const agora = Date.now()
    if (agora - ultimoAviso > 10000) {
      ultimoAviso = agora
      console.log(
        `\n[front] O back-end não respondeu em ${BACKEND}.\n` +
        '        Abra OUTRO terminal, entre na pasta back-end e rode: npm run dev\n' +
        '        (se ele fechar sozinho, leia a mensagem de erro que aparece lá)\n'
      )
    }

    if (res && typeof res.writeHead === 'function' && !res.headersSent) {
      res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify({
        mensagem: 'O back-end não está respondendo. Inicie-o na pasta back-end com: npm run dev'
      }))
    }
  })
}

// O Vite também imprime uma pilha de erro enorme a cada pedido que falha.
// Este "logger" esconde só essa mensagem (os outros avisos do Vite continuam aparecendo).
const logger = createLogger()
const registrarErro = logger.error
logger.error = (mensagem, opcoes) => {
  if (String(mensagem).includes('http proxy error')) return
  registrarErro(mensagem, opcoes)
}

// Em desenvolvimento, o Vite encaminha estes caminhos para o back-end.
// Assim o React chama "/instituicoes" e o pedido chega em http://localhost:3000/instituicoes.
const proxy = Object.fromEntries(
  ['/auth', '/usuarios', '/perfil', '/uploads', '/instituicoes', '/materias', '/secoes', '/conteudos', '/bimestres', '/api']
    .map((caminho) => [caminho, { target: BACKEND, configure: aoFalharProxy }])
)

// https://vite.dev/config/
export default defineConfig({
  customLogger: logger,
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: { host: 'localhost', port: 5173, proxy },
  preview: { host: 'localhost', port: 4173, proxy },
})
