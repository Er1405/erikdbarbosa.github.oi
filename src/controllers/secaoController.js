import secaoModel from '../models/secaoModel.js';
import instituicaoModel from '../models/instituicaoModel.js';
import conteudoModel from '../models/conteudoModel.js';

// Listar todas as seções
export const listarSecoes = async (req, res) => {
    try {
        const secoes = await secaoModel.findAll({
            include: [{
                model: instituicaoModel,
                as: 'instituicao',
                attributes: ['id', 'nome']
            }],
            order: [['id', 'ASC']]
        });

        return res.status(200).json(secoes);
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: 'Erro ao listar seções'
        });
    }
};

// Cadastrar uma seção
export const cadastrarSecao = async (req, res) => {
    try {
        const { nome, tipo, instituicaoId } = req.body ?? {};

        if (typeof nome !== 'string' || !nome.trim()) {
            return res.status(400).json({
                mensagem: 'O nome da seção é obrigatório'
            });
        }

        if (nome.trim().length < 2 || nome.trim().length > 150) {
            return res.status(400).json({
                mensagem: 'O nome deve ter entre 2 e 150 caracteres'
            });
        }

        if (!['anual', 'bimestral'].includes(tipo)) {
            return res.status(400).json({
                mensagem: 'O tipo deve ser anual ou bimestral'
            });
        }

        // A instituição precisa ser informada. Não usar SESI como padrão.
        const idInstituicao = Number(instituicaoId);

        if (!Number.isInteger(idInstituicao) || idInstituicao <= 0) {
            return res.status(400).json({
                mensagem: 'Informe uma instituição válida'
            });
        }

        const instituicao = await instituicaoModel.findByPk(idInstituicao);

        if (!instituicao) {
            return res.status(404).json({
                mensagem: 'Instituição não encontrada'
            });
        }

        const secaoExistente = await secaoModel.findOne({
            where: {
                nome: nome.trim(),
                instituicaoId: idInstituicao
            }
        });

        if (secaoExistente) {
            return res.status(409).json({
                mensagem: 'Essa seção já está cadastrada nessa instituição'
            });
        }

        const secao = await secaoModel.create({
            nome: nome.trim(),
            tipo,
            instituicaoId: idInstituicao
        });

        return res.status(201).json(secao);
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: 'Erro ao cadastrar seção'
        });
    }
};

// Atualizar uma seção
export const atualizarSecao = async (req, res) => {
    try {
        const idSecao = Number(req.params.id);
        const { nome, tipo } = req.body ?? {};

        if (!Number.isInteger(idSecao) || idSecao <= 0) {
            return res.status(400).json({
                mensagem: 'ID da seção inválido'
            });
        }

        if (typeof nome !== 'string' || !nome.trim()) {
            return res.status(400).json({
                mensagem: 'O nome da seção é obrigatório'
            });
        }

        if (nome.trim().length < 2 || nome.trim().length > 150) {
            return res.status(400).json({
                mensagem: 'O nome deve ter entre 2 e 150 caracteres'
            });
        }

        if (!['anual', 'bimestral'].includes(tipo)) {
            return res.status(400).json({
                mensagem: 'O tipo deve ser anual ou bimestral'
            });
        }

        const secao = await secaoModel.findByPk(idSecao);

        if (!secao) {
            return res.status(404).json({
                mensagem: 'Seção não encontrada'
            });
        }

        const existente = await secaoModel.findOne({
            where: {
                nome: nome.trim(),
                instituicaoId: secao.instituicaoId
            }
        });

        if (existente && existente.id !== secao.id) {
            return res.status(409).json({
                mensagem: 'Essa seção já está cadastrada nessa instituição'
            });
        }

        const conteudo = await conteudoModel.findOne({
            where: { secaoId: idSecao }
        });

        if (conteudo && secao.tipo !== tipo) {
            return res.status(409).json({
                mensagem: 'Não é possível alterar o tipo de uma seção que possui conteúdos'
            });
        }

        await secao.update({
            nome: nome.trim(),
            tipo
        });

        return res.status(200).json({
            mensagem: 'Seção atualizada com sucesso',
            secao
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: 'Erro ao atualizar seção'
        });
    }
};

// Excluir uma seção
export const excluirSecao = async (req, res) => {
    try {
        const idSecao = Number(req.params.id);

        if (!Number.isInteger(idSecao) || idSecao <= 0) {
            return res.status(400).json({
                mensagem: 'ID da seção inválido'
            });
        }

        const secao = await secaoModel.findByPk(idSecao);

        if (!secao) {
            return res.status(404).json({
                mensagem: 'Seção não encontrada'
            });
        }

        const conteudo = await conteudoModel.findOne({
            where: { secaoId: idSecao }
        });

        if (conteudo) {
            return res.status(409).json({
                mensagem: 'Não é possível excluir uma seção que possui conteúdos'
            });
        }

        await secao.destroy();

        return res.status(200).json({
            mensagem: 'Seção excluída com sucesso'
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: 'Erro ao excluir seção'
        });
    }
};
