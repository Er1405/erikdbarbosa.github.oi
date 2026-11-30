
import { DataTypes } from 'sequelize';
import { conexao } from '../config/conexao.js';

const bimestreModel = conexao.define('Bimestre', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    numero: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,

        validate: {
            isInt: {
                msg: 'O número do bimestre deve ser um número inteiro'
            },

            min: {
                args: [1],
                msg: 'O bimestre mínimo é 1'
            },

            max: {
                args: [4],
                msg: 'O bimestre máximo é 4'
            }
        }
    }

}, {
    tableName: 'bimestres',
    timestamps: false
});

export default bimestreModel;
