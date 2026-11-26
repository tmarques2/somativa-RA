<script setup>
defineProps({ produto: { type: Object, required: true } })
const emit = defineEmits(['abrir-celular', 'abrir-notebook'])
</script>

<template>
  <article class="card-produto">
    <section class="produto-visual">
      <div class="grade"></div>
      <p class="tag-3d">MODELO 3D / 360°</p>
      <img :src="produto.imagem" :alt="produto.nome" class="produto-img" />
      <span class="eixo eixo-x">X</span>
      <span class="eixo eixo-y">Y</span>
    </section>

    <div class="produto-conteudo">
      <div class="produto-topo">
        <span class="categoria">FERRAMENTA ELÉTRICA</span>
        <span class="codigo">RX—650</span>
      </div>
      <h2>{{ produto.nome }}</h2>
      <p class="descricao">{{ produto.descricao }}</p>

      <section class="ficha-tecnica">
        <h3>Ficha técnica</h3>
        <div class="ficha-grid">
          <div><span>Potência</span><strong>{{ produto.ficha.potencia }}</strong></div>
          <div><span>Tensão</span><strong>{{ produto.ficha.tensao }}</strong></div>
          <div><span>Mandril</span><strong>{{ produto.ficha.mandril }}</strong></div>
          <div><span>Rotação</span><strong>{{ produto.ficha.rotacao }}</strong></div>
          <div><span>Impacto</span><strong>{{ produto.ficha.impacto }}</strong></div>
          <div><span>Peso</span><strong>{{ produto.ficha.peso }}</strong></div>
        </div>
        <p class="uso"><b>Uso:</b> {{ produto.ficha.uso }}</p>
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
