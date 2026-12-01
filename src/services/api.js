export async function buscarProdutos() {
  const resposta = await fetch('/api/produtos.json')
  if (!resposta.ok) throw new Error('Falha ao carregar a API de produtos')
  return resposta.json()
}
