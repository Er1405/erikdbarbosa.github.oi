
import instituicaoModel from './instituicaoModel.js';
import materiaModel from './materiaModel.js';
import secaoModel from './secaoModel.js';
import bimestreModel from './bimestreModel.js';
import conteudoModel from './conteudoModel.js';
import usuarioModel from './usuarioModel.js';
import perfilModel from './perfilModel.js';

// onDelete: 'RESTRICT' = o banco não deixa apagar um registro que ainda tem
// registros ligados a ele (evita apagar dados sem querer).

// INSTITUIÇÃO E MATÉRIA
instituicaoModel.hasMany(materiaModel, {
    foreignKey: 'instituicaoId',
    as: 'materias',
    onDelete: 'RESTRICT'
});

materiaModel.belongsTo(instituicaoModel, {
    foreignKey: 'instituicaoId',
    as: 'instituicao'
});

// MATÉRIA E CONTEÚDO
materiaModel.hasMany(conteudoModel, {
    foreignKey: 'materiaId',
    as: 'conteudos',
    onDelete: 'RESTRICT'
});

conteudoModel.belongsTo(materiaModel, {
    foreignKey: 'materiaId',
    as: 'materia'
});

// SEÇÃO E CONTEÚDO
secaoModel.hasMany(conteudoModel, {
    foreignKey: 'secaoId',
    as: 'conteudos',
    onDelete: 'RESTRICT'
});

conteudoModel.belongsTo(secaoModel, {
    foreignKey: 'secaoId',
    as: 'secao'
});

// BIMESTRE E CONTEÚDO
bimestreModel.hasMany(conteudoModel, {
    foreignKey: 'bimestreId',
    as: 'conteudos',
    onDelete: 'RESTRICT'
});

conteudoModel.belongsTo(bimestreModel, {
    foreignKey: 'bimestreId',
    as: 'bimestre'
});

// Uma instituição possui várias seções
instituicaoModel.hasMany(secaoModel, {
    foreignKey: 'instituicaoId',
    as: 'secoes',
    onDelete: 'RESTRICT'
});

// Uma seção pertence a uma instituição
secaoModel.belongsTo(instituicaoModel, {
    foreignKey: 'instituicaoId',
    as: 'instituicao'
});

export {
    instituicaoModel,
    materiaModel,
    secaoModel,
    bimestreModel,
    conteudoModel,
    usuarioModel,
    perfilModel
};
