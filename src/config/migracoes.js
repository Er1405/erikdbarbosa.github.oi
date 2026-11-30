import { DataTypes } from 'sequelize';
import { conexao } from './conexao.js';
import { usuarioModel, bimestreModel } from '../models/index.js';

export async function atualizarBanco() {
    const consultas = conexao.getQueryInterface();
    const mudancas = [];

    // 1) Usuários ganham um "papel": admin (administra usuários) ou usuario (só conteúdo)
    const colunasUsuarios = await consultas.describeTable('usuarios');

    if (!colunasUsuarios.papel) {
        await consultas.addColumn('usuarios', 'papel', {
            type: DataTypes.ENUM('admin', 'usuario'),
            allowNull: false,
            defaultValue: 'usuario'
        });
        mudancas.push('coluna usuarios.papel criada');

        const primeiro = await usuarioModel.findOne({ order: [['id', 'ASC']] });
        if (primeiro) {
            await primeiro.update({ papel: 'admin' });
            mudancas.push(`${primeiro.email} virou administrador`);
        }
    }

    // 2) Conteúdos ganham o caminho da imagem principal (compatibilidade) e a lista de imagens
    const colunasConteudos = await consultas.describeTable('conteudos');

    if (!colunasConteudos.imagem) {
        await consultas.addColumn('conteudos', 'imagem', {
            type: DataTypes.STRING(255),
            allowNull: true
        });
        mudancas.push('coluna conteudos.imagem criada');
    }

    if (!colunasConteudos.imagens) {
        await consultas.addColumn('conteudos', 'imagens', {
            type: DataTypes.JSON,
            allowNull: true
        });
        mudancas.push('coluna conteudos.imagens criada');
    }

    // 3) Os 4 bimestres precisam existir para cadastrar conteúdos de seções bimestrais.
    const bimestres = Array.of(1, 2, 3, 4);
    for (const numero of bimestres) {
        const [, criado] = await bimestreModel.findOrCreate({ where: { numero } });
        if (criado) mudancas.push(`bimestre ${numero} criado`);
    }

    return mudancas;
}
