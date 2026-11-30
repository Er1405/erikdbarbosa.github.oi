import jwt from 'jsonwebtoken';
import { usuarioModel } from '../models/index.js';
import { obterSegredo } from '../config/jwt.js';

// Middleware que protege as rotas de alteração (POST, PUT, DELETE).
// O frontend precisa enviar o cabeçalho:  Authorization: Bearer TOKEN
// Se algo estiver errado, respondemos 401 e a rota não é executada.
export const exigirLogin = async (req, res, next) => {
    try {
        const cabecalho = req.headers.authorization || '';
        const [tipo, token] = cabecalho.split(' ');

        // 1) Veio um token?
        if (tipo !== 'Bearer' || !token) {
            return res.status(401).json({
                codigo: 'SEM_TOKEN',
                mensagem: 'Faça login para realizar esta ação'
            });
        }

        // 2) O token é válido e não expirou?
        let dadosDoToken;
        try {
            dadosDoToken = jwt.verify(token, obterSegredo(), { algorithms: ['HS256'] });
        } catch (erro) {
            if (erro.name === 'TokenExpiredError') {
                return res.status(401).json({
                    codigo: 'TOKEN_EXPIRADO',
                    mensagem: 'Sua sessão expirou. Faça login novamente'
                });
            }
            if (erro.name === 'JsonWebTokenError' || erro.name === 'NotBeforeError') {
                return res.status(401).json({
                    codigo: 'TOKEN_INVALIDO',
                    mensagem: 'Token inválido. Faça login novamente'
                });
            }
            throw erro; // outro tipo de erro (ex.: JWT_SECRET ausente) vai para o tratador geral
        }

        // 3) O usuário ainda existe no banco? (se foi removido, o token deixa de valer)
        const usuario = await usuarioModel.findByPk(dadosDoToken.sub);

        if (!usuario) {
            return res.status(401).json({
                codigo: 'TOKEN_INVALIDO',
                mensagem: 'Usuário não encontrado. Faça login novamente'
            });
        }

        // Deixa o usuário disponível para as próximas funções
        req.usuario = usuario;
        return next();
    } catch (erro) {
        return next(erro);
    }
};

// Middleware que só deixa passar ADMINISTRADORES. Use sempre DEPOIS de exigirLogin.
// O papel vem do BANCO DE DADOS (carregado por exigirLogin), e não do token nem do que o
// frontend envia. Por isso ninguém consegue virar administrador mexendo nos dados da requisição.
export const exigirAdmin = (req, res, next) => {
    if (req.usuario?.papel !== 'admin') {
        return res.status(403).json({
            codigo: 'SEM_PERMISSAO',
            mensagem: 'Apenas administradores podem fazer isso'
        });
    }
    return next();
};
