<script setup>
import { onMounted, ref } from 'vue'
import { produtos as produtosLocais } from './data/produtos'
import { buscarProdutos } from './services/api'
import ProductCard from './components/ProductCard.vue'
import ARDrillViewer from './components/ARDrillViewer.vue'
import WebcamDrillViewer from './components/WebcamDrillViewer.vue'

const modo = ref(null)
const produto = ref(produtosLocais[0])
const apiStatus = ref('carregando')

onMounted(async () => {
  try {
    const dados = await buscarProdutos()
    if (dados?.length) produto.value = dados[0]
    apiStatus.value = 'conectado'
  } catch (erro) {
    console.warn('API local indisponível:', erro)
    apiStatus.value = 'modo local'
  }
})
</script>

<template>
  <main class="pagina">
    <nav class="barra-superior" aria-label="Navegação principal">
      <a class="marca" href="#" aria-label="FORJA laboratório">
        <span class="marca-selo">F</span>
        <span>FORJA<span class="marca-lab">LAB</span></span>
      </a>
      <div class="status-catalogo">
        <span class="ponto"></span>
        Catálogo {{ apiStatus }}
      </div>
    </nav>

    <section class="conteudo-principal">
      <div class="cabecalho">
        <p class="indice">PRODUTO / 01</p>
        <h1>Teste a potência.<br /><em>Antes de comprar.</em></h1>
        <p class="subtitulo">Prototipagem de ferramenta em ambiente real com realidade aumentada.</p>
      </div>

      <ProductCard
        :produto="produto"
        @abrir-celular="modo = 'celular'"
        @abrir-notebook="modo = 'notebook'"
      />
    </section>

    <ARDrillViewer
      v-if="modo === 'celular'"
      :produto="produto"
      @fechar="modo = null"
    />

    <WebcamDrillViewer
      v-if="modo === 'notebook'"
      :produto="produto"
      @fechar="modo = null"
    />
  </main>
</template>
