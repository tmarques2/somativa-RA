<script setup>
import ModelPreview from './ModelPreview.vue'

defineProps({ produto: { type: Object, required: true } })
const emit = defineEmits(['abrir-celular', 'abrir-notebook'])
</script>

<template>
  <article class="card-produto">
    <section class="produto-visual">
      <div class="grade"></div>
      <p class="tag-3d">MODELO 3D / 360°</p>
      <ModelPreview :key="produto.id" :src="produto.modelo3d" :alt="produto.nome" />
      <span class="eixo eixo-x">X</span>
      <span class="eixo eixo-y">Y</span>
    </section>

    <div class="produto-conteudo">
      <div class="produto-topo">
        <span class="categoria">{{ produto.categoria }}</span>
        <span class="codigo">{{ produto.codigo }}</span>
      </div>
      <h2>{{ produto.nome }}</h2>
      <p class="descricao">{{ produto.descricao }}</p>

      <section class="ficha-tecnica">
        <h3>Ficha técnica</h3>
        <div class="ficha-grid">
          <div v-for="item in produto.ficha" :key="item.nome">
            <span>{{ item.nome }}</span>
            <strong>{{ item.valor }}</strong>
          </div>
        </div>
      </section>

      <div class="acoes">
        <button class="btn btn-ra" @click="emit('abrir-celular')">
          <span>01</span> Abrir experiência RA
        </button>
        <button class="btn btn-webcam" @click="emit('abrir-notebook')">
          <span>02</span> Usar câmera espacial
        </button>
      </div>
    </div>
  </article>
</template>
