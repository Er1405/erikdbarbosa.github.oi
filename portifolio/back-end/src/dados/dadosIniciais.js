// Dados iniciais informados no pedido do projeto.
// Não foi inventado nada além disso (sem carga horária e sem perguntas).

export const instituicoes = ['SESI', 'SENAI'];

export const materias = {
    SESI: ['Matemática', 'Linguagens', 'Ciências Humanas', 'Ciências da Natureza'],
    SENAI: [
        'Banco de Dados',
        'Desenvolvimento de APIs',
        'Codificação para Back-end',
        'Testes de Front-end',
        'Testes de Back-end',
        'Interação com APIs',
        'Projeto de Front-end',
        'Projeto de Back-end'
    ]
};

// As seções do SENAI ainda não foram informadas (dependem dos PDFs).
export const secoes = {
    SESI: [
        { nome: 'Fundamentos Teóricos', tipo: 'bimestral' },
        { nome: 'Quem Sou Eu?', tipo: 'anual' },
        { nome: 'Participação em Sala de Aula', tipo: 'bimestral' },
        { nome: 'Projetos e Trabalhos Desenvolvidos', tipo: 'bimestral' },
        { nome: 'Reflexão Crítica', tipo: 'anual' },
        { nome: 'Conexões Interdisciplinares', tipo: 'anual' },
        { nome: 'Aprendizados da Escola para a Vida', tipo: 'anual' }
    ],
    SENAI: []
};

// Os 4 bimestres do ano
export const bimestres = [1, 2, 3, 4];
