import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { timingSafeEqual } from 'node:crypto';
import { usuarioModel } from '../models/index.js';
import { obterSegredo, obterExpiracao } from '../config/jwt.js';

const dadosPublicos = (usuario) => ({
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    papel: usuario.papel
});

function gerarToken(usuario) {
    return jwt.sign(
        { email: usuario.email },
        obterSegredo(),
        { subject: String(usuario.id), expiresIn: obterExpiracao(), algorithm: 'HS256' }
    );
}

function codigoCorreto(codigoInformado) {
    const codigoCadastrado = process.env.CODIGO_CADASTRO || '';
    if (typeof codigoInformado !== 'string' || !codigoCadastrado) return false;
    const informado = Buffer.from(codigoInformado);
    const esperado = Buffer.from(codigoCadastrado);
    return informado.length === esperado.length && timingSafeEqual(informado, esperado);
}

function validarSenha(senha) {
    if (typeof senha !== 'string' || senha.length < 8) return 'A senha deve ter pelo menos 8 caracteres';
    if (Buffer.byteLength(senha) > 72) return 'A senha deve ter no máximo 72 caracteres';
    return null;
}

// Hash "de mentira": usado quando o e-mail não existe, para o login levar o mesmo tempo
// nos dois casos (assim ninguém descobre quais e-mails estão cadastrados).
const HASH_FALSO = bcrypt.hashSync('senha-falsa-para-igualar-o-tempo', 10);

// Dados públicos do usuário: nunca enviamos o hash da senha.
// POST /auth/login  ->  { token, usuario }
export const login = async (req, res) => {
    try {
        const { email, senha } = req.body ?? {};

        if (typeof email !== 'string' || !email.trim()) {
            return res.status(400).json({ mensagem: 'Informe o e-mail' });
        }

        if (typeof senha !== 'string' || !senha) {
            return res.status(400).json({ mensagem: 'Informe a senha' });
        }

        // O escopo "comSenha" traz o hash só aqui, para conferir a senha
        const usuario = await usuarioModel.scope('comSenha').findOne({
            where: { email: email.trim().toLowerCase() }
        });

        const senhaCorreta = await bcrypt.compare(senha, usuario ? usuario.senhaHash : HASH_FALSO);

        // A mesma mensagem para e-mail inexistente e senha errada (não revela qual deles errou)
        if (!usuario || !senhaCorreta) {
            return res.status(401).json({ mensagem: 'E-mail ou senha incorretos' });
        }

        const token = gerarToken(usuario);

        return res.status(200).json({
            token,
            usuario: dadosPublicos(usuario)
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: 'Erro ao fazer login' });
    }
};

// GET /auth/me  ->  dados do usuário do token (o frontend usa para conferir se a sessão continua válida)
export const usuarioAtual = (req, res) => {
    return res.status(200).json({ usuario: dadosPublicos(req.usuario) });
};


// POST /auth/cadastro -> cadastro com código de autorização.
// O papel é sempre 'usuario': o formulário nunca aceita papel enviado pelo navegador.
export const cadastrarComCodigo = async (req, res) => {
    try {
        const { nome, email, senha, codigo } = req.body ?? {};

        if (!process.env.CODIGO_CADASTRO) {
            return res.status(503).json({ mensagem: 'O cadastro por código não está habilitado no servidor' });
        }
        if (!codigoCorreto(codigo)) {
            return res.status(403).json({ mensagem: 'Código de autorização incorreto' });
        }
        if (typeof nome !== 'string' || nome.trim().length < 2 || nome.trim().length > 100) {
            return res.status(400).json({ mensagem: 'O nome deve ter entre 2 e 100 caracteres' });
        }
        if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 150) {
            return res.status(400).json({ mensagem: 'Informe um e-mail válido' });
        }
        const erroSenha = validarSenha(senha);
        if (erroSenha) return res.status(400).json({ mensagem: erroSenha });

        const emailFinal = email.trim().toLowerCase();
        const existente = await usuarioModel.findOne({ where: { email: emailFinal } });
        if (existente) return res.status(409).json({ mensagem: 'Já existe uma conta com este e-mail' });

        const usuario = await usuarioModel.create({
            nome: nome.trim(),
            email: emailFinal,
            senhaHash: await bcrypt.hash(senha, 10),
            papel: 'usuario'
        });

        return res.status(201).json({
            mensagem: 'Conta criada com sucesso',
            token: gerarToken(usuario),
            usuario: dadosPublicos(usuario)
        });
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({ mensagem: 'Já existe uma conta com este e-mail' });
        }
        console.error(error);
        return res.status(500).json({ mensagem: 'Erro ao criar a conta' });
    }
};
