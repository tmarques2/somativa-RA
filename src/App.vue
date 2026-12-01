<script setup>
import { onMounted, ref } from 'vue'
import { produtos as produtosLocais } from './data/produtos'
import { buscarProdutos } from './services/api'
import ProductCard from './components/ProductCard.vue'
import ARMusicViewer from './components/ARMusicViewer.vue'
import WebcamMusicViewer from './components/WebcamMusicViewer.vue'

const modo = ref(null)
const produtos = ref(produtosLocais)
const produto = ref(produtosLocais[0])
const apiStatus = ref('carregando')

onMounted(async () => {
  try {
    const dados = await buscarProdutos()
    if (dados?.length) {
      produtos.value = dados
      produto.value = dados.find((item) => item.id === produto.value.id) ?? dados[0]
    }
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
      <a class="marca" href="#" aria-label="Sonora laboratório de instrumentos">
        <span class="marca-selo">S</span>
        <span>SONORA<span class="marca-lab">LAB</span></span>
      </a>
      <div class="status-catalogo">
        <span class="ponto"></span>
        Catálogo {{ apiStatus }}
      </div>
    </nav>

    <section class="conteudo-principal">
      <div class="cabecalho">
        <p class="indice">SOM / EM 3D</p>
        <h1>Encontre seu som.<br /><em>Antes de tocar.</em></h1>
        <p class="subtitulo">Explore instrumentos musicais em 3D e veja como ficam no seu espaço.</p>
      </div>

      <nav class="seletor-instrumentos" aria-label="Escolha um instrumento">
        <button
          v-for="item in produtos"
          :key="item.id"
          class="instrumento-opcao"
          :class="{ ativo: produto.id === item.id }"
          :aria-pressed="produto.id === item.id"
          @click="produto = item"
        >
          <span>{{ item.categoria }}</span>
          {{ item.nome }}
        </button>
      </nav>

      <ProductCard
        :produto="produto"
        @abrir-celular="modo = 'celular'"
        @abrir-notebook="modo = 'notebook'"
      />
    </section>

    <ARMusicViewer
      v-if="modo === 'celular'"
      :produto="produto"
      @fechar="modo = null"
    />

    <WebcamMusicViewer
      v-if="modo === 'notebook'"
      :produto="produto"
      @fechar="modo = null"
    />
  </main>
</template>
