import bimestreModel from '../models/bimestreModel.js';

// Listar os quatro bimestres cadastrados
export const listarBimestres = async (req, res) => {
    try {
        const bimestres = await bimestreModel.findAll({
            order: [['numero', 'ASC']]
        });

        return res.status(200).json(bimestres);
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            mensagem: 'Erro ao listar bimestres'
        });
    }
};
