import instituicaoModel from '../models/instituicaoModel.js';
import materiaModel from '../models/materiaModel.js';
import secaoModel from '../models/secaoModel.js';

export const listarInstituicoes = async (req, res) => {
    try {
        const instituicoes = await instituicaoModel.findAll({ order: [['id', 'ASC']] });
        return res.status(200).json(instituicoes);
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: 'Erro ao listar instituições'
        });
    }
};

export const cadastrarInstituicao = async (req, res) => {
    try {
        const { nome } = req.body ?? {};

        if (typeof nome !== 'string' || !nome.trim()) {
            return res.status(400).json({
                mensagem: 'O nome da instituição é obrigatório'
            });
        }

        if (nome.trim().length < 2 || nome.trim().length > 100) {
            return res.status(400).json({
                mensagem: 'O nome deve ter entre 2 e 100 caracteres'
            });
        }

        const existente = await instituicaoModel.findOne({
            where: { nome: nome.trim() }
        });

        if (existente) {
            return res.status(409).json({
                mensagem: 'Instituição já cadastrada'
            });
        }

        const instituicao = await instituicaoModel.create({
            nome: nome.trim()
        });

        return res.status(201).json(instituicao);
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: 'Erro ao cadastrar instituição'
        });
    }
};

export const atualizarInstituicao = async (req, res) => {
    try {
        const idInstituicao = Number(req.params.id);
        const { nome } = req.body ?? {};

        if (!Number.isInteger(idInstituicao) || idInstituicao <= 0) {
            return res.status(400).json({
                mensagem: 'ID da instituição inválido'
            });
        }

        if (typeof nome !== 'string' || !nome.trim()) {
            return res.status(400).json({
                mensagem: 'O nome da instituição é obrigatório'
            });
        }

        if (nome.trim().length < 2 || nome.trim().length > 100) {
            return res.status(400).json({
                mensagem: 'O nome deve ter entre 2 e 100 caracteres'
            });
        }

        const instituicao = await instituicaoModel.findByPk(idInstituicao);

        if (!instituicao) {
            return res.status(404).json({
                mensagem: 'Instituição não encontrada'
            });
        }

        const existente = await instituicaoModel.findOne({
            where: { nome: nome.trim() }
        });

        if (existente && existente.id !== instituicao.id) {
            return res.status(409).json({
                mensagem: 'Esse nome já está cadastrado'
            });
        }

        await instituicao.update({ nome: nome.trim() });

        return res.status(200).json({
            mensagem: 'Instituição atualizada com sucesso',
            instituicao
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: 'Erro ao atualizar instituição'
        });
    }
};

export const excluirInstituicao = async (req, res) => {
    try {
        const idInstituicao = Number(req.params.id);

        if (!Number.isInteger(idInstituicao) || idInstituicao <= 0) {
            return res.status(400).json({
                mensagem: 'ID da instituição inválido'
            });
        }

        const instituicao = await instituicaoModel.findByPk(idInstituicao);

        if (!instituicao) {
            return res.status(404).json({
                mensagem: 'Instituição não encontrada'
            });
        }

        const materia = await materiaModel.findOne({
            where: { instituicaoId: idInstituicao }
        });

        if (materia) {
            return res.status(409).json({
                mensagem: 'Não é possível excluir. Existem matérias vinculadas a essa instituição.'
            });
        }

        const secao = await secaoModel.findOne({
            where: { instituicaoId: idInstituicao }
        });

        if (secao) {
            return res.status(409).json({
                mensagem: 'Não é possível excluir. Existem seções vinculadas a essa instituição.'
            });
        }

        await instituicao.destroy();

        return res.status(200).json({
            mensagem: 'Instituição excluída com sucesso'
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: 'Erro ao excluir instituição'
        });
    }
};
