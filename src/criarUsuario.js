// Cria um usuário autorizado a fazer login (ou atualiza um que já existe).
// Use este script para criar o PRIMEIRO ADMINISTRADOR. Depois, os administradores
// criam os outros usuários pelo próprio site (menu "Usuários").
//
// Dois jeitos de usar (dentro da pasta back-end):
//   1) Perguntando:       npm run criar-usuario
//   2) Direto no comando: node src/criarUsuario.js "nome" "email" "senha" admin
//      (o último valor é o papel: "admin" ou "usuario". Se omitir, será "usuario")

import readline from 'node:readline';
import bcrypt from 'bcryptjs';
import { conexao } from './config/conexao.js';
import { atualizarBanco } from './config/migracoes.js';
import { usuarioModel } from './models/index.js';

// Se vieram nome, e-mail e senha no comando, não fazemos perguntas.
const argumentos = process.argv.slice(2);
const modoDireto = argumentos.length >= 3;

let rl = null;
let mudo = false; // quando true, o que a pessoa digita aparece como asteriscos

if (!modoDireto) {
    rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });

    const escreverOriginal = rl._writeToOutput.bind(rl);
    rl._writeToOutput = (texto) => {
        if (mudo && texto !== '\r\n' && texto !== '\n') {
            // mostra um asterisco para cada letra digitada (ignora códigos de controle do terminal)
            if (/^[^\x00-\x1f\x7f]+$/.test(texto)) rl.output.write('*'.repeat(texto.length));
        } else {
            escreverOriginal(texto);
        }
    };
}

// Faz uma pergunta e devolve a resposta. Se "secreto" for true, esconde o que foi digitado.
const perguntar = (texto, secreto = false) => new Promise((resolver) => {
    rl.output.write(texto);
    mudo = secreto;
    rl.question('', (resposta) => {
        mudo = false;
        resolver(resposta);
    });
});

try {
    let nome;
    let email;
    let senha;
    let papel; // undefined = não foi informado

    if (modoDireto) {
        [nome, email, senha, papel] = argumentos;
    } else {
        console.log('\n=== Criar usuário do portfólio ===\n');
        nome = await perguntar('Nome: ');
        email = await perguntar('E-mail: ');
        senha = await perguntar('Senha (mínimo 8 caracteres): ', true);
        const confirmacao = await perguntar('\nRepita a senha: ', true);
        console.log('');

        if (senha !== confirmacao) {
            throw new Error('As senhas não são iguais.');
        }

        const ehAdmin = (await perguntar('Este usuário será ADMINISTRADOR (pode criar outros usuários)? (s/n): ')).trim().toLowerCase();
        papel = ehAdmin === 's' ? 'admin' : 'usuario';
    }

    nome = nome.trim();
    email = email.trim().toLowerCase();

    if (nome.length < 2 || nome.length > 100) {
        throw new Error('O nome deve ter entre 2 e 100 caracteres.');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Informe um e-mail válido.');
    }

    if (senha.length < 8) {
        throw new Error('A senha deve ter pelo menos 8 caracteres.');
    }

    if (papel !== undefined && !['admin', 'usuario'].includes(papel)) {
        throw new Error('O papel deve ser "admin" ou "usuario".');
    }

    // sync() cria as tabelas que faltam; atualizarBanco() acrescenta as colunas novas.
    // Nenhum dado existente é apagado.
    await conexao.sync();
    await atualizarBanco();

    // Guardamos somente o HASH da senha, nunca a senha em si
    const senhaHash = await bcrypt.hash(senha, 10);
    const existente = await usuarioModel.findOne({ where: { email } });

    if (!existente) {
        await usuarioModel.create({ nome, email, senhaHash, papel: papel ?? 'usuario' });
        console.log(`Usuário criado com sucesso: ${email} (${papel ?? 'usuario'})`);
    } else {
        // No modo direto a pessoa já pediu explicitamente; no modo perguntando, confirmamos.
        const trocar = modoDireto
            || (await perguntar('Já existe um usuário com este e-mail. Atualizar a senha e o papel dele? (s/n): ')).trim().toLowerCase() === 's';

        if (trocar) {
            const mudancas = { nome, senhaHash };
            if (papel !== undefined) mudancas.papel = papel;
            await existente.update(mudancas);
            console.log(`Usuário atualizado: ${email} (${existente.papel})`);
        } else {
            console.log('Nada foi alterado.');
        }
    }
} catch (error) {
    console.log(`\nNão foi possível criar o usuário: ${error.message}`);
    process.exitCode = 1;
}

if (rl) rl.close();
await conexao.close();
