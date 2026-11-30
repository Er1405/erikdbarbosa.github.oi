import { useState } from 'react';
import { iconeDaMateria } from '../constantes.js';
import { urlImagem } from '../api.js';
import { resumir } from '../utilitarios.js';
import { EtiquetaInstituicao } from '../componentes/Comuns.jsx';
import FormularioConteudo from '../componentes/FormularioConteudo.jsx';

const imagensDe = (c) => (Array.isArray(c.imagens) && c.imagens.length ? c.imagens : c.imagem ? [c.imagem] : []);

// Bloco recolhível com animação suave (altura animada por CSS).
function Bloco({ titulo, resumo, aberto, aoAlternar, children }) {
  return (
    <section className={`acordeao ${aberto ? 'aberto' : ''}`}>
      <button type="button" className="acordeao-topo" onClick={aoAlternar} aria-expanded={aberto}>
        <span className="acordeao-titulo">{titulo}</span>
        <span className="acordeao-resumo">{resumo}</span>
        <span className="acordeao-seta" aria-hidden="true">⌄</span>
      </button>
      <div className="acordeao-corpo"><div className="acordeao-miolo">{children}</div></div>
    </section>
  );
}

// Uma categoria (seção) dentro de um período, com os registros cadastrados (se houver).
function Categoria({ secao, registros, materiaNome, podeEditar, podeAdicionar, aoLer, aoAdicionar, aoEditar, aoExcluir }) {
  const nomeNormalizado = String(secao.nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const ehQuemSouEu = nomeNormalizado.includes('quem sou eu');

  return (
    <article className={`cat-card ${registros.length ? '' : 'vazio'} ${ehQuemSouEu ? 'cat-card-quem' : ''}`}>
      {ehQuemSouEu && <span className="cat-section-kicker">SEÇÃO DESTA MATÉRIA</span>}
      <h4>{secao.nome}</h4>
      {ehQuemSouEu && <p className="cat-section-note">Este espaço reúne somente os registros vinculados à matéria {materiaNome}.</p>}
      {registros.length === 0 ? (
        <>
          <p className="cat-vazio">Nenhum registro cadastrado.</p>
          {podeEditar && podeAdicionar && <button type="button" className="button button-soft button-small" onClick={aoAdicionar}>+ Adicionar</button>}
        </>
      ) : registros.map((registro) => {
        const imgs = imagensDe(registro);
        return (
          <div key={registro.id} className="cat-registro">
            <strong className="cat-titulo">{registro.titulo}</strong>
            <p className="cat-texto">{resumir(registro.texto, 180)}</p>
            {imgs.length > 0 && (
              <div className="cat-imgs">
                {imgs.slice(0, 4).map((c, i) => (
                  <img key={c + i} src={urlImagem(c)} alt={`Imagem de ${registro.titulo}`} onClick={() => aoLer(registro)} />
                ))}
                {imgs.length > 4 && <span>+{imgs.length - 4}</span>}
              </div>
            )}
            <div className="row-actions">
              <button type="button" className="text-action" onClick={() => aoLer(registro)}>Ler</button>
              {podeEditar && <button type="button" className="text-action" onClick={() => aoEditar(registro)}>Editar</button>}
              {podeEditar && <button type="button" className="text-action danger" onClick={() => aoExcluir(registro)}>Excluir</button>}
            </div>
          </div>
        );
      })}
    </article>
  );
}

function Disciplina({ materia, instituicao, secoes, bimestres, conteudos, podeEditar, salvando, salvar, excluir, aoLer, irParaPagina }) {
  const doMateria = conteudos.filter((c) => Number(c.materiaId) === Number(materia.id));
  const soAnual = String(instituicao?.nome || '').trim().toUpperCase() === 'SENAI';
  const secoesInst = secoes.filter((s) => Number(s.instituicaoId) === Number(materia.instituicaoId)).sort((a, b) => a.id - b.id);
  const bimestrais = secoesInst.filter((s) => s.tipo === 'bimestral');
  const anuais = soAnual ? secoesInst : secoesInst.filter((s) => s.tipo === 'anual');

  const primeiroComDados = [1, 2, 3, 4].find((n) => doMateria.some((c) => c.bimestre?.numero === n));
  const [abertos, setAbertos] = useState(() => new Set(String(instituicao?.nome || '').toUpperCase() === 'SENAI' ? ['anual'] : [primeiroComDados ? `b${primeiroComDados}` : 'b1']));
  const [form, setForm] = useState(null); // { secao, bimestre, conteudo }

  const alternar = (chave) => setAbertos((atual) => {
    const novo = new Set(atual);
    if (novo.has(chave)) novo.delete(chave); else novo.add(chave);
    return novo;
  });

  const registrosDe = (secao, bimestreId) =>
    doMateria.filter((c) => Number(c.secaoId) === Number(secao.id) && (soAnual || secao.tipo === 'anual' || Number(c.bimestreId) === Number(bimestreId)));

  const renderCategorias = (lista, bimestre) => {
    if (lista.length === 0) {
      return (
        <p className="cat-aviso">
          Nenhuma categoria cadastrada.
          {podeEditar && <> <button type="button" className="text-action" onClick={() => irParaPagina('secoes')}>Cadastrar em Seções</button></>}
        </p>
      );
    }
    return (
      <div className="cat-grid">
        {lista.map((secao) => (
          <Categoria
            key={secao.id}
            secao={secao}
            registros={registrosDe(secao, bimestre?.id)}
            materiaNome={materia.nome}
            podeEditar={podeEditar}
            podeAdicionar={secao.tipo === 'anual' || Boolean(bimestre)}
            aoLer={aoLer}
            aoAdicionar={() => setForm({ secao, bimestre, conteudo: null })}
            aoEditar={(conteudo) => setForm({ secao, bimestre: bimestre || bimestres.find((b) => Number(b.id) === Number(conteudo.bimestreId)) || null, conteudo })}
            aoExcluir={(c) => excluir(`/conteudos/${c.id}`, `o registro "${c.titulo}"`)}
          />
        ))}
      </div>
    );
  };

  const reflexao = anuais.filter((s) => registrosDe(s).length).length;

  return (
    <div className="disciplina">
      <header className="disc-hero">
        <span className="disc-icone grande">{iconeDaMateria(materia.nome)}</span>
        <div>
          <EtiquetaInstituicao nome={instituicao?.nome || ''} />
          <h2>{materia.nome}</h2>
          <p>{doMateria.length === 0 ? 'Sem registros ainda.' : `${doMateria.length} registro${doMateria.length > 1 ? 's' : ''}`}</p>
        </div>
      </header>

      {!soAnual && [1, 2, 3, 4].map((n) => {
        const bim = bimestres.find((b) => b.numero === n);
        const preenchidas = bim ? bimestrais.filter((s) => registrosDe(s, bim.id).length).length : 0;
        return (
          <Bloco
            key={n}
            titulo={`${n}º Bimestre`}
            resumo={`${preenchidas}/${bimestrais.length} categorias`}
            aberto={abertos.has(`b${n}`)}
            aoAlternar={() => alternar(`b${n}`)}
          >
            {bim ? renderCategorias(bimestrais, bim, 'bimestral') : <p className="cat-aviso">Bimestre ainda não criado no banco.</p>}
          </Bloco>
        );
      })}

      <Bloco
        titulo={soAnual ? 'Seção Anual' : 'Reflexão Anual'}
        resumo={`${reflexao}/${anuais.length} categorias`}
        aberto={abertos.has('anual')}
        aoAlternar={() => alternar('anual')}
      >
        {renderCategorias(anuais, null, 'anual')}
      </Bloco>

      {form && (
        <FormularioConteudo
          materia={materia}
          secao={form.secao}
          bimestre={form.bimestre}
          conteudo={form.conteudo}
          salvando={salvando}
          salvar={salvar}
          aoFechar={() => setForm(null)}
        />
      )}
    </div>
  );
}

export default Disciplina;
