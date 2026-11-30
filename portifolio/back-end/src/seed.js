// Cadastra os dados iniciais que ainda NÃO existem no banco.
// É seguro rodar mais de uma vez: só cria o que falta, nunca apaga nem altera nada.
// Para executar:  npm run seed

import { conexao } from "./config/conexao.js";
import {
    instituicaoModel,
    materiaModel,
    secaoModel,
    bimestreModel
} from "./models/index.js";
import { instituicoes, materias, secoes, bimestres } from "./dados/dadosIniciais.js";

try {
    // sync() só cria tabelas que faltam (não apaga nada)
    await conexao.sync();

    // Bimestres
    for (const numero of bimestres) {
        const [, criado] = await bimestreModel.findOrCreate({ where: { numero } });
        console.log(`${criado ? 'CRIADO ' : 'já existe'} -> Bimestre ${numero}`);
    }

    for (const nomeInstituicao of instituicoes) {
        const [instituicao, criada] = await instituicaoModel.findOrCreate({
            where: { nome: nomeInstituicao }
        });
        console.log(`${criada ? 'CRIADO ' : 'já existe'} -> Instituição ${nomeInstituicao}`);

        // Matérias da instituição
        for (const nomeMateria of materias[nomeInstituicao]) {
            const [, criadaM] = await materiaModel.findOrCreate({
                where: { nome: nomeMateria, instituicaoId: instituicao.id }
            });
            console.log(`${criadaM ? 'CRIADO ' : 'já existe'} -> Matéria ${nomeMateria} (${nomeInstituicao})`);
        }

        // Seções da instituição
        for (const secao of secoes[nomeInstituicao]) {
            const [, criadaS] = await secaoModel.findOrCreate({
                where: { nome: secao.nome, instituicaoId: instituicao.id },
                defaults: { tipo: secao.tipo }
            });
            console.log(`${criadaS ? 'CRIADO ' : 'já existe'} -> Seção ${secao.nome} (${nomeInstituicao})`);
        }
    }

    console.log('\nSeed finalizado. Nenhum dado existente foi apagado.');
} catch (error) {
    console.log('Erro ao rodar o seed:', error.message);
}

await conexao.close();
