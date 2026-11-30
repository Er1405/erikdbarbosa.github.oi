
import materiaModel from '../models/materiaModel.js';
import instituicaoModel from '../models/instituicaoModel.js';
import conteudoModel from '../models/conteudoModel.js';

// Listar todas as matérias
export const listarMaterias= async(req, res)=> {
    try {
        const materias = await materiaModel.findAll({
            include: [{
                model: instituicaoModel,
                as: 'instituicao',
                attributes: ['id', 'nome']
            }],
            order: [['id', 'ASC']]
        });

        return res.status(200).json(materias);

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            mensagem: 'Erro ao listar matérias'
        });
    }
}

// Cadastrar uma matéria
export const cadastrarMateria = async(req, res)=> {
    try {
        const { nome, instituicaoId } = req.body ?? {};

        // Verificar se o nome foi informado
        if (typeof nome !== 'string' || !nome.trim()) {
            return res.status(400).json({
                mensagem: 'O nome da matéria é obrigatório'
            });
        }

        if (nome.trim().length < 2 || nome.trim().length > 100) {
            return res.status(400).json({
                mensagem: 'O nome deve ter entre 2 e 100 caracteres'
            });
        }

        // Verificar se a instituição foi informada
        const idInstituicao = Number(instituicaoId);

        if (!Number.isInteger(idInstituicao) || idInstituicao <= 0) {
            return res.status(400).json({
                mensagem: 'Informe uma instituição válida'
            });
        }

        // Verificar se a instituição existe
        const instituicao = await instituicaoModel.findByPk(idInstituicao);

        if (!instituicao) {
            return res.status(404).json({
                mensagem: 'Instituição não encontrada'
            });
        }

        // Verificar se a matéria já existe nessa instituição
        const materiaExistente = await materiaModel.findOne({
            where: {
                nome: nome.trim(),
                instituicaoId: idInstituicao
            }
        });

        if (materiaExistente) {
            return res.status(409).json({
                mensagem: 'Essa matéria já está cadastrada nessa instituição'
            });
        }

        // Cadastrar a matéria
        const materia = await materiaModel.create({
            nome: nome.trim(),
            instituicaoId: idInstituicao
        });

        return res.status(201).json(materia);

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            mensagem: 'Erro ao cadastrar matéria'
        });
    }
}


export const atualizarMateria = async(req, res)=> {
    try {
        const { id } = req.params;
        const { nome, instituicaoId } = req.body ?? {};

        const idMateria = Number(id);
        const idInstituicao = Number(instituicaoId);

        // Verificar os IDs
        if (
            !Number.isInteger(idMateria) || idMateria <= 0 ||
            !Number.isInteger(idInstituicao) || idInstituicao <= 0
        ) {
            return res.status(400).json({
                mensagem: 'Informe IDs válidos'
            });
        }

        // Verificar o nome
        if (typeof nome !== 'string' || !nome.trim()) {
            return res.status(400).json({
                mensagem: 'O nome da matéria é obrigatório'
            });
        }

        if (nome.trim().length < 2 || nome.trim().length > 100) {
            return res.status(400).json({
                mensagem: 'O nome deve ter entre 2 e 100 caracteres'
            });
        }

        // Procurar a matéria
        const materia = await materiaModel.findByPk(idMateria);

        if (!materia) {
            return res.status(404).json({
                mensagem: 'Matéria não encontrada'
            });
        }

        // Não permitir trocar a instituição de uma matéria que já possui conteúdos.
        const conteudoVinculado = await conteudoModel.findOne({
            where: { materiaId: idMateria }
        });

        if (conteudoVinculado && Number(materia.instituicaoId) !== idInstituicao) {
            return res.status(409).json({
                mensagem: 'Não é possível trocar a instituição de uma matéria que possui conteúdos'
            });
        }

        // Verificar a instituição
        const instituicao = await instituicaoModel.findByPk(idInstituicao);

        if (!instituicao) {
            return res.status(404).json({
                mensagem: 'Instituição não encontrada'
            });
        }

        // Verificar se já existe outra matéria com esse nome
        const existente = await materiaModel.findOne({
            where: {
                nome: nome.trim(),
                instituicaoId: idInstituicao
            }
        });

        if (existente && existente.id !== materia.id) {
            return res.status(409).json({
                mensagem: 'Essa matéria já existe nessa instituição'
            });
        }

        // Atualizar matéria
        await materia.update({
            nome: nome.trim(),
            instituicaoId: idInstituicao
        });

        return res.status(200).json({
            mensagem: 'Matéria atualizada com sucesso',
            materia
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            mensagem: 'Erro ao atualizar matéria'
        });
    }
}


export const excluirMateria= async(req, res) =>{
    try {
        const { id } = req.params;
        const idMateria = Number(id);

        // Verificar o ID
        if (!Number.isInteger(idMateria) || idMateria <= 0) {
            return res.status(400).json({
                mensagem: 'ID da matéria inválido'
            });
        }

        // Procurar a matéria
        const materia = await materiaModel.findByPk(idMateria);

        if (!materia) {
            return res.status(404).json({
                mensagem: 'Matéria não encontrada'
            });
        }

        // Verificar se existem conteúdos vinculados
        const conteudo = await conteudoModel.findOne({
            where: { materiaId: idMateria }
        });

        if (conteudo) {
            return res.status(409).json({
                mensagem: 'Não é possível excluir. Existem conteúdos vinculados a essa matéria.'
            });
        }

        // Excluir matéria
        await materia.destroy();

        return res.status(200).json({
            mensagem: 'Matéria excluída com sucesso'
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            mensagem: 'Erro ao excluir matéria'
        });
    }
}


