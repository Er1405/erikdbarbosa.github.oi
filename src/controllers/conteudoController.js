import {
    conteudoModel,
    materiaModel,
    secaoModel,
    bimestreModel,
    instituicaoModel
} from '../models/index.js';
import { caminhoPublico, apagarArquivoEnviado, apagarImagem } from '../config/uploads.js';

// Função usada no cadastro E na edição.
// Confere todas as regras e devolve:
//   { erro: { status, mensagem } }  -> se algo estiver errado
//   { dados: {...} }                -> se estiver tudo certo
// "idAtual" é o id do conteúdo que está sendo editado (null no cadastro).
const validarConteudo = async (corpo, idAtual = null) => {
    const { titulo, texto, evidencia, materiaId, secaoId, bimestreId } = corpo ?? {};

    // ----- Campos de texto -----
    if (typeof titulo !== 'string' || !titulo.trim()) {
        return { erro: { status: 400, mensagem: 'O título é obrigatório' } };
    }

    if (titulo.trim().length < 2 || titulo.trim().length > 150) {
        return { erro: { status: 400, mensagem: 'O título deve ter entre 2 e 150 caracteres' } };
    }

    if (typeof texto !== 'string' || !texto.trim()) {
        return { erro: { status: 400, mensagem: 'O texto é obrigatório' } };
    }

    if (texto.length > 60000) {
        return { erro: { status: 400, mensagem: 'O texto é grande demais (máximo de 60000 caracteres)' } };
    }

    // A evidência é opcional (pode ser um link ou uma descrição)
    if (evidencia !== undefined && evidencia !== null && typeof evidencia !== 'string') {
        return { erro: { status: 400, mensagem: 'A evidência deve ser um texto ou nula' } };
    }

    if (typeof evidencia === 'string' && evidencia.trim().length > 255) {
        return { erro: { status: 400, mensagem: 'A evidência deve ter no máximo 255 caracteres' } };
    }

    // ----- Matéria e seção -----
    const idMateria = Number(materiaId);
    const idSecao = Number(secaoId);

    if (
        !Number.isInteger(idMateria) || idMateria <= 0 ||
        !Number.isInteger(idSecao) || idSecao <= 0
    ) {
        return { erro: { status: 400, mensagem: 'Informe uma matéria e uma seção válidas' } };
    }

    const materia = await materiaModel.findByPk(idMateria);

    if (!materia) {
        return { erro: { status: 404, mensagem: 'Matéria não encontrada' } };
    }

    const secao = await secaoModel.findByPk(idSecao);

    if (!secao) {
        return { erro: { status: 404, mensagem: 'Seção não encontrada' } };
    }

    // A matéria e a seção precisam pertencer à mesma instituição (SESI ou SENAI).
    if (Number(materia.instituicaoId) !== Number(secao.instituicaoId)) {
        return { erro: { status: 400, mensagem: 'A matéria e a seção devem pertencer à mesma instituição' } };
    }

    // ----- Bimestre -----
    // Seção anual: não tem bimestre (fica null, mesmo que algum valor seja enviado).
    // Seção bimestral: o bimestre é obrigatório e precisa existir.
    let idBimestre = null;

    if (secao.tipo === 'bimestral') {
        idBimestre = Number(bimestreId);

        if (bimestreId === undefined || bimestreId === null || !Number.isInteger(idBimestre) || idBimestre <= 0) {
            return { erro: { status: 400, mensagem: 'Informe um bimestre válido' } };
        }

        const bimestre = await bimestreModel.findByPk(idBimestre);

        if (!bimestre) {
            return { erro: { status: 404, mensagem: 'Bimestre não encontrado' } };
        }
    }

    // ----- Conteúdo duplicado -----
    // Só pode existir UM conteúdo por matéria + seção + bimestre.
    // (Em seção anual o bimestre é null, então vale matéria + seção.)
    const conteudoExistente = await conteudoModel.findOne({
        where: {
            materiaId: idMateria,
            secaoId: idSecao,
            bimestreId: idBimestre
        }
    });

    if (conteudoExistente && conteudoExistente.id !== idAtual) {
        return { erro: { status: 409, mensagem: 'Já existe um conteúdo cadastrado para esta matéria, seção e bimestre' } };
    }

    return {
        dados: {
            titulo: titulo.trim(),
            texto: texto.trim(),
            evidencia: evidencia && evidencia.trim() ? evidencia.trim() : null,
            materiaId: idMateria,
            secaoId: idSecao,
            bimestreId: idBimestre
        }
    };
};

// Listar todos os conteúdos (já com matéria, instituição, seção e bimestre)
export const listarConteudos = async (req, res) => {
    try {
        const conteudos = await conteudoModel.findAll({
            include: [
                {
                    model: materiaModel,
                    as: 'materia',
                    include: [{ model: instituicaoModel, as: 'instituicao', attributes: ['id', 'nome'] }]
                },
                { model: secaoModel, as: 'secao' },
                { model: bimestreModel, as: 'bimestre' }
            ],
            order: [['id', 'ASC']]
        });

        return res.status(200).json(conteudos);
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: 'Erro ao listar conteúdos'
        });
    }
};

// Cadastrar conteúdo (aceita uma imagem opcional no campo "imagem")
export const cadastrarConteudo = async (req, res) => {
    try {
        const { erro, dados } = await validarConteudo(req.body);

        if (erro) {
            await apagarArquivoEnviado(req.file); // não deixa a imagem solta se o cadastro foi recusado
            return res.status(erro.status).json({ mensagem: erro.mensagem });
        }

        // Sem imagem, o campo fica null (assim a resposta é igual à da listagem)
        dados.imagem = req.file ? caminhoPublico(req.file.filename) : null;

        const conteudo = await conteudoModel.create(dados);

        return res.status(201).json(conteudo);
    } catch (error) {
        console.error(error);
        await apagarArquivoEnviado(req.file);
        return res.status(500).json({
            mensagem: 'Erro ao cadastrar conteúdo'
        });
    }
};

// Atualizar conteúdo
// Imagem: enviar um arquivo novo SUBSTITUI a antiga; enviar removerImagem=true REMOVE a imagem;
// se nada for enviado, a imagem atual continua como está.
export const atualizarConteudo = async (req, res) => {
    try {
        const idConteudo = Number(req.params.id);

        if (!Number.isInteger(idConteudo) || idConteudo <= 0) {
            await apagarArquivoEnviado(req.file);
            return res.status(400).json({
                mensagem: 'ID do conteúdo inválido'
            });
        }

        const conteudo = await conteudoModel.findByPk(idConteudo);

        if (!conteudo) {
            await apagarArquivoEnviado(req.file);
            return res.status(404).json({
                mensagem: 'Conteúdo não encontrado'
            });
        }

        // Passamos o id para o conteúdo não ser considerado "duplicado dele mesmo"
        const { erro, dados } = await validarConteudo(req.body, idConteudo);

        if (erro) {
            await apagarArquivoEnviado(req.file);
            return res.status(erro.status).json({ mensagem: erro.mensagem });
        }

        const imagemAntiga = conteudo.imagem;

        if (req.file) {
            dados.imagem = caminhoPublico(req.file.filename);
        } else if (req.body?.removerImagem === 'true' || req.body?.removerImagem === true) {
            dados.imagem = null;
        }

        await conteudo.update(dados);

        // Só depois de salvar com sucesso apagamos o arquivo antigo (não sobram arquivos sem uso)
        if (dados.imagem !== undefined && imagemAntiga && imagemAntiga !== dados.imagem) {
            await apagarImagem(imagemAntiga);
        }

        return res.status(200).json({
            mensagem: 'Conteúdo atualizado com sucesso',
            conteudo
        });
    } catch (error) {
        console.error(error);
        await apagarArquivoEnviado(req.file);
        return res.status(500).json({
            mensagem: 'Erro ao atualizar conteúdo'
        });
    }
};

// Excluir conteúdo
export const excluirConteudo = async (req, res) => {
    try {
        const idConteudo = Number(req.params.id);

        if (!Number.isInteger(idConteudo) || idConteudo <= 0) {
            return res.status(400).json({
                mensagem: 'ID do conteúdo inválido'
            });
        }

        const conteudo = await conteudoModel.findByPk(idConteudo);

        if (!conteudo) {
            return res.status(404).json({
                mensagem: 'Conteúdo não encontrado'
            });
        }

        const imagem = conteudo.imagem;

        await conteudo.destroy();
        await apagarImagem(imagem); // apaga também o arquivo da imagem, se existir

        return res.status(200).json({
            mensagem: 'Conteúdo excluído com sucesso'
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: 'Erro ao excluir conteúdo'
        });
    }
};
