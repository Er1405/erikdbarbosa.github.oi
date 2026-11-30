
import { DataTypes } from 'sequelize';
import { conexao } from '../config/conexao.js';

const instituicaoModel = conexao.define('Instituicao', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    nome: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: 'uq_instituicao_nome',

        validate: {
            notEmpty: {
                msg: 'O nome da instituição é obrigatório'
            },

            len: {
                args: [2, 100],
                msg: 'O nome deve ter entre 2 e 100 caracteres'
            }
        }
    }
}, {
    tableName: 'instituicoes',
    timestamps: false
});

export default instituicaoModel;
