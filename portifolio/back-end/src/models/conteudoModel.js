import { DataTypes } from 'sequelize';
import { conexao } from '../config/conexao.js';

const conteudoModel = conexao.define('Conteudo', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    titulo: {
        type: DataTypes.STRING(150),
        allowNull: false,

        validate: {
            notEmpty: {
                msg: 'O título é obrigatório'
            },

            len: {
                args: Array.of(2, 150),
                msg: 'O título deve ter entre 2 e 150 caracteres'
            }
        }
    },

    texto: {
        type: DataTypes.TEXT,
        allowNull: false,

        validate: {
            notEmpty: {
                msg: 'O conteúdo não pode ficar vazio'
            },

            notNull: {
                msg: 'O conteúdo é obrigatório'
            }
        }
    },

    evidencia: {
        type: DataTypes.STRING(255),
        allowNull: true
    },

    // Mantido para compatibilidade com registros antigos e capa principal
    imagem: {
        type: DataTypes.STRING(255),
        allowNull: true
    },

    // Lista de caminhos das imagens enviadas
    imagens: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: []
    },

    materiaId: {
        type: DataTypes.INTEGER,
        allowNull: false,

        validate: {
            isInt: {
                msg: 'Selecione uma matéria válida'
            },
            min: {
                args: Array.of(1),
                msg: 'A matéria é obrigatória'
            }
        }
    },

    secaoId: {
        type: DataTypes.INTEGER,
        allowNull: false,

        validate: {
            isInt: {
                msg: 'Selecione uma seção válida'
            },
            min: {
                args: Array.of(1),
                msg: 'A seção é obrigatória'
            }
        }
    },

    bimestreId: {
        type: DataTypes.INTEGER,
        allowNull: true,

        validate: {
            isInt: {
                msg: 'O bimestre deve ser um número inteiro'
            },
            min: {
                args: Array.of(1),
                msg: 'Bimestre inválido'
            }
        }
    }

}, {
    tableName: 'conteudos',
    timestamps: true
});

export default conteudoModel;
