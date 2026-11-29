import { DataTypes } from 'sequelize';
import { conexao } from './conexao.js';
import { usuarioModel, bimestreModel } from '../models/index.js';

// Atualiza um banco que JÁ EXISTE para a versão atual do projeto, sem apagar nada.
// - Só ADICIONA colunas que ainda não existem (nunca remove, nunca altera dados).
// - Pode rodar quantas vezes quiser: se já estiver atualizado, não faz nada.
// É chamada pelo servidor ao iniciar, logo depois de conexao.sync().
//
// SQL equivalente (para quem prefere rodar à mão no MySQL):
//   ALTER TABLE usuarios  ADD COLUMN papel ENUM('admin','usuario') NOT NULL DEFAULT 'usuario';
//   ALTER TABLE conteudos ADD COLUMN imagem VARCHAR(255) NULL;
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

        // Para ninguém ficar sem acesso de administração: o usuário MAIS ANTIGO (o dono do
        // portfólio, que criou a primeira conta) vira administrador. Só acontece nesta primeira vez.
        const primeiro = await usuarioModel.findOne({ order: [['id', 'ASC']] });
        if (primeiro) {
            await primeiro.update({ papel: 'admin' });
            mudancas.push(`${primeiro.email} virou administrador`);
        }
    }

    // 2) Conteúdos ganham o caminho da imagem (o arquivo fica na pasta uploads)
    const colunasConteudos = await consultas.describeTable('conteudos');

    if (!colunasConteudos.imagem) {
        await consultas.addColumn('conteudos', 'imagem', {
            type: DataTypes.STRING(255),
            allowNull: true
        });
        mudancas.push('coluna conteudos.imagem criada');
    }

    // 3) Os 4 bimestres precisam existir para cadastrar conteúdos de seções bimestrais.
    //    findOrCreate só cria os que faltam (não mexe nos existentes).
    for (const numero of [1, 2, 3, 4]) {
        const [, criado] = await bimestreModel.findOrCreate({ where: { numero } });
        if (criado) mudancas.push(`bimestre ${numero} criado`);
    }

    return mudancas;
}
