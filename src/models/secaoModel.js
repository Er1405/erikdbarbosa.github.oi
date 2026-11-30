
import { DataTypes } from 'sequelize';
import { conexao } from '../config/conexao.js';

const secaoModel = conexao.define('Secao', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    nome: {
        type: DataTypes.STRING(150),
        allowNull: false,

        validate: {
            notEmpty: {
                msg: 'O nome da seção é obrigatório'
            },

            len: {
                args: [2, 150],
                msg: 'O nome deve ter entre 2 e 150 caracteres'
            }
        }
    },

    tipo: {
        type: DataTypes.ENUM('anual', 'bimestral'),
        allowNull: false,

        validate: {
            isIn: {
                args: [['anual', 'bimestral']],
                msg: 'O tipo deve ser anual ou bimestral'
            }
        }
    },

    instituicaoId: {
        type: DataTypes.INTEGER,
        allowNull: false
    }

}, {
    tableName: 'secoes',
    timestamps: false
});

export default secaoModel;
