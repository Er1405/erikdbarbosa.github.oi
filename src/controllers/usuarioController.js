import bcrypt from 'bcryptjs';
import { usuarioModel } from '../models/index.js';

// Gerenciamento de usuários. TODAS estas rotas são só para administradores
// (veja routes/usuarioRoutes.js). O papel de cada usuário é guardado no banco e
// só muda por aqui: não existe nenhum jeito de um usuário comum se promover.

const PAPEIS = ['admin', 'usuario'];

// Dados que podem sair da API (nunca senha nem hash)
const dadosPublicos = (usuario) => ({
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    papel: usuario.papel,
    createdAt: usuario.createdAt
});

// bcrypt só considera os primeiros 72 bytes da senha, por isso limitamos o tamanho
const validarSenha = (senha) => {
    if (typeof senha !== 'string' || senha.length < 8) {
        return 'A senha deve ter pelo menos 8 caracteres';
    }
    if (Buffer.byteLength(senha) > 72) {
        return 'A senha deve ter no máximo 72 caracteres';
    }
    return null;
};

// GET /usuarios -> lista todos os usuários
export const listarUsuarios = async (req, res) => {
    try {
        const usuarios = await usuarioModel.findAll({ order: [['id', 'ASC']] });
        return res.status(200).json(usuarios.map(dadosPublicos));
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: 'Erro ao listar usuários' });
    }
};

// POST /usuarios -> cria um usuário (a senha é guardada só como hash)
export const cadastrarUsuario = async (req, res) => {
    try {
        const { nome, email, senha, papel } = req.body ?? {};

        if (typeof nome !== 'string' || nome.trim().length < 2 || nome.trim().length > 100) {
            return res.status(400).json({ mensagem: 'O nome deve ter entre 2 e 100 caracteres' });
        }

        if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 150) {
            return res.status(400).json({ mensagem: 'Informe um e-mail válido' });
        }

        const erroSenha = validarSenha(senha);
        if (erroSenha) {
            return res.status(400).json({ mensagem: erroSenha });
        }

        // Se o papel não for informado, o novo usuário é comum
        const papelFinal = papel === undefined || papel === '' ? 'usuario' : papel;
        if (!PAPEIS.includes(papelFinal)) {
            return res.status(400).json({ mensagem: 'O papel deve ser "admin" ou "usuario"' });
        }

        const emailFinal = email.trim().toLowerCase();
        const existente = await usuarioModel.findOne({ where: { email: emailFinal } });

        if (existente) {
            return res.status(409).json({ mensagem: 'Já existe um usuário com este e-mail' });
        }

        const usuario = await usuarioModel.create({
            nome: nome.trim(),
            email: emailFinal,
            senhaHash: await bcrypt.hash(senha, 10),
            papel: papelFinal
        });

        return res.status(201).json({ mensagem: 'Usuário cadastrado com sucesso', usuario: dadosPublicos(usuario) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: 'Erro ao cadastrar usuário' });
    }
};

// PUT /usuarios/:id -> muda nome, papel e (opcionalmente) a senha
export const atualizarUsuario = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ mensagem: 'ID do usuário inválido' });
        }

        const usuario = await usuarioModel.findByPk(id);

        if (!usuario) {
            return res.status(404).json({ mensagem: 'Usuário não encontrado' });
        }

        const { nome, senha, papel } = req.body ?? {};
        const mudancas = {};

        if (nome !== undefined) {
            if (typeof nome !== 'string' || nome.trim().length < 2 || nome.trim().length > 100) {
                return res.status(400).json({ mensagem: 'O nome deve ter entre 2 e 100 caracteres' });
            }
            mudancas.nome = nome.trim();
        }

        if (papel !== undefined && papel !== usuario.papel) {
            if (!PAPEIS.includes(papel)) {
                return res.status(400).json({ mensagem: 'O papel deve ser "admin" ou "usuario"' });
            }
            // Evita o administrador se "rebaixar" sem querer e deixar o sistema sem administrador
            if (usuario.id === req.usuario.id) {
                return res.status(400).json({ mensagem: 'Você não pode mudar o seu próprio papel' });
            }
            mudancas.papel = papel;
        }

        // A senha só muda se for enviada (campo vazio = manter a senha atual)
        if (senha !== undefined && senha !== '') {
            const erroSenha = validarSenha(senha);
            if (erroSenha) {
                return res.status(400).json({ mensagem: erroSenha });
            }
            mudancas.senhaHash = await bcrypt.hash(senha, 10);
        }

        await usuario.update(mudancas);

        return res.status(200).json({ mensagem: 'Usuário atualizado com sucesso', usuario: dadosPublicos(usuario) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: 'Erro ao atualizar usuário' });
    }
};

// DELETE /usuarios/:id -> remove o usuário (o login dele deixa de valer na hora)
export const excluirUsuario = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ mensagem: 'ID do usuário inválido' });
        }

        const usuario = await usuarioModel.findByPk(id);

        if (!usuario) {
            return res.status(404).json({ mensagem: 'Usuário não encontrado' });
        }

        if (usuario.id === req.usuario.id) {
            return res.status(400).json({ mensagem: 'Você não pode excluir a sua própria conta' });
        }

        await usuario.destroy();

        return res.status(200).json({ mensagem: 'Usuário excluído com sucesso' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ mensagem: 'Erro ao excluir usuário' });
    }
};
