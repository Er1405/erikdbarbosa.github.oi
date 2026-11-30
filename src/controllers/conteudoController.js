import {
    conteudoModel,
    materiaModel,
    secaoModel,
    bimestreModel,
    instituicaoModel
} from '../models/index.js';
import { caminhoPublico, apagarArquivoEnviado, apagarImagem } from '../config/uploads.js';

const apagarVariosArquivos = async (arquivos = []) => {
    if (!Array.isArray(arquivos) || arquivos.length === 0) return;
    await Promise.all(arquivos.map((arq) => apagarArquivoEnviado(arq)));
};

const apagarVariasImagens = async (caminhos = []) => {
    if (!Array.isArray(caminhos) || caminhos.length === 0) return;
    await Promise.all(caminhos.map((caminho) => apagarImagem(caminho)));
};

// Normaliza o campo imagens (caso venha como string JSON, array ou null)
const extrairListaImagens = (conteudo) => {
    if (Array.isArray(conteudo.imagens)) return conteudo.imagens;
    if (typeof conteudo.imagens === 'string') {
        try {
            const parsed = JSON.parse(conteudo.imagens);
            if (Array.isArray(parsed)) return parsed;
        } catch {
            // ignora erro de parse
        }
    }
    return conteudo.imagem ? [conteudo.imagem] : [];
};

const validarConteudo = async (corpo, idAtual = null) => {
    const { titulo, texto, evidencia, materiaId, secaoId, bimestreId } = corpo ?? {};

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

    if (evidencia !== undefined && evidencia !== null && typeof evidencia !== 'string') {
        return { erro: { status: 400, mensagem: 'A evidência deve ser um texto ou nula' } };
    }

    if (typeof evidencia === 'string' && evidencia.trim().length > 255) {
        return { erro: { status: 400, mensagem: 'A evidência deve ter no máximo 255 caracteres' } };
    }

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

    if (Number(materia.instituicaoId) !== Number(secao.instituicaoId)) {
        return { erro: { status: 400, mensagem: 'A matéria e a seção devem pertencer à mesma instituição' } };
    }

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

// Listar todos os conteúdos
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

        // Garante que todos os registros retornem o array "imagens" preenchido
        const resposta = conteudos.map((item) => {
            const json = item.toJSON();
            json.imagens = extrairListaImagens(json);
            return json;
        });

        return res.status(200).json(resposta);
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: 'Erro ao listar conteúdos'
        });
    }
};

// Cadastrar conteúdo (aceita várias imagens no campo "imagens" ou uma no campo "imagem")
export const cadastrarConteudo = async (req, res) => {
    const arquivosRecebidos = req.arquivosImagens?.length
        ? req.arquivosImagens
        : (req.file ? [req.file] : []);

    try {
        const { erro, dados } = await validarConteudo(req.body);

        if (erro) {
            await apagarVariosArquivos(arquivosRecebidos);
            return res.status(erro.status).json({ mensagem: erro.mensagem });
        }

        const listaCaminhos = arquivosRecebidos.map((arq) => caminhoPublico(arq.filename));

        dados.imagens = listaCaminhos;
        dados.imagem = listaCaminhos[0] || null; // Mantém a primeira como capa/compatibilidade

        const conteudo = await conteudoModel.create(dados);
        const resposta = conteudo.toJSON();
        resposta.imagens = listaCaminhos;

        return res.status(201).json(resposta);
    } catch (error) {
        console.error(error);
        await apagarVariosArquivos(arquivosRecebidos);
        return res.status(500).json({
            mensagem: 'Erro ao cadastrar conteúdo'
        });
    }
};

// Atualizar conteúdo
// - imagensMantidas (opcional, JSON array): lista das URLs antigas que o usuário optou por manter
// - arquivosRecebidos: novas imagens enviadas para adicionar (ou substituir se imagensMantidas não vier)
// - removerImagem=true: remove todas as imagens
export const atualizarConteudo = async (req, res) => {
    const arquivosRecebidos = req.arquivosImagens?.length
        ? req.arquivosImagens
        : (req.file ? [req.file] : []);

    try {
        const idConteudo = Number(req.params.id);

        if (!Number.isInteger(idConteudo) || idConteudo <= 0) {
            await apagarVariosArquivos(arquivosRecebidos);
            return res.status(400).json({
                mensagem: 'ID do conteúdo inválido'
            });
        }

        const conteudo = await conteudoModel.findByPk(idConteudo);

        if (!conteudo) {
            await apagarVariosArquivos(arquivosRecebidos);
            return res.status(404).json({
                mensagem: 'Conteúdo não encontrado'
            });
        }

        const { erro, dados } = await validarConteudo(req.body, idConteudo);

        if (erro) {
            await apagarVariosArquivos(arquivosRecebidos);
            return res.status(erro.status).json({ mensagem: erro.mensagem });
        }

        const imagensAntigas = extrairListaImagens(conteudo);
        const novosCaminhos = arquivosRecebidos.map((arq) => caminhoPublico(arq.filename));

        let listaFinal = [...imagensAntigas];
        let houveAlteracaoDeImagens = false;

        if (req.body?.removerImagem === 'true' || req.body?.removerImagem === true) {
            listaFinal = [];
            houveAlteracaoDeImagens = true;
        } else if (req.body?.imagensMantidas !== undefined) {
            // O front-end enviou exatamente quais imagens antigas foram mantidas
            let mantidas = [];
            try {
                mantidas = typeof req.body.imagensMantidas === 'string'
                    ? JSON.parse(req.body.imagensMantidas)
                    : req.body.imagensMantidas;
            } catch {
                mantidas = [];
            }

            const mantidasValidas = Array.isArray(mantidas)
                ? mantidas.filter((url) => imagensAntigas.includes(url))
                : [];

            listaFinal = [...mantidasValidas, ...novosCaminhos].slice(0, 10);
            houveAlteracaoDeImagens = true;
        } else if (novosCaminhos.length > 0) {
            // Comportamento padrão caso apenas envie novas imagens: substitui as antigas
            listaFinal = novosCaminhos.slice(0, 10);
            houveAlteracaoDeImagens = true;
        }

        if (houveAlteracaoDeImagens) {
            dados.imagens = listaFinal;
            dados.imagem = listaFinal[0] || null;
        }

        await conteudo.update(dados);

        // Apaga do disco apenas as imagens antigas que não estão na lista final
        if (houveAlteracaoDeImagens) {
            const paraApagar = imagensAntigas.filter((url) => !listaFinal.includes(url));
            await apagarVariasImagens(paraApagar);
        }

        const resposta = conteudo.toJSON();
        resposta.imagens = extrairListaImagens(resposta);

        return res.status(200).json({
            mensagem: 'Conteúdo atualizado com sucesso',
            conteudo: resposta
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
const imagensParaApagar = extrairListaImagens(conteudo);
await conteudo.destroy();
await apagarVariasImagens(imagensParaApagar);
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