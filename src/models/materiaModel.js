
import { DataTypes } from 'sequelize';
import { conexao } from '../config/conexao.js';

const materiaModel = conexao.define('Materia', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    nome: {
        type: DataTypes.STRING(100),
        allowNull: false,

        validate: {
            notEmpty: {
                msg: 'O nome da matéria é obrigatório'
            },

            len: {
                args: [2, 100],
                msg: 'O nome deve ter entre 2 e 100 caracteres'
            }
        }
    },

    instituicaoId: {
        type: DataTypes.INTEGER,
        allowNull: false
    }

}, {
    tableName: 'materia',
    timestamps: false,

    // Impedir matérias duplicadas na mesma instituição
    indexes: [
        {
            unique: true,
            name: 'uq_materia_instituicao',
            fields: ['nome', 'instituicaoId']
        }
    ]
});

export default materiaModel;
