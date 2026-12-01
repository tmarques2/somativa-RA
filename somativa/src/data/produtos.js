export const produtos = [
  {
    id: 'guitarra',
    nome: 'Guitarra elétrica',
    categoria: 'Cordas',
    codigo: 'ST-06',
    descricao: 'Explore a guitarra em 3D e visualize o instrumento no seu espaço com realidade aumentada.',
    modelo3d: '/models/32809140-guitar-32.glb',
    tamanhoAR: 1,
    ficha: [
      { nome: 'Categoria', valor: 'Instrumento de cordas' },
      { nome: 'Modelo 3D', valor: 'Guitarra elétrica' },
      { nome: 'Experiência', valor: 'Realidade aumentada' },
      { nome: 'Visualização', valor: '360° interativo' },
    ],
  },
  {
    id: 'piano',
    nome: 'Piano de cauda',
    categoria: 'Teclas',
    codigo: 'PG-88',
    descricao: 'Veja os detalhes do piano de cauda em 3D e experimente sua presença no ambiente.',
    modelo3d: '/models/manseok_kim-grand-piano-2114.glb',
    tamanhoAR: 1.6,
    ficha: [
      { nome: 'Categoria', valor: 'Instrumento de teclas' },
      { nome: 'Modelo 3D', valor: 'Piano de cauda' },
      { nome: 'Experiência', valor: 'Realidade aumentada' },
      { nome: 'Visualização', valor: '360° interativo' },
    ],
  },
]
