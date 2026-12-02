<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const props = defineProps({
  src: { type: String, required: true },
  alt: { type: String, required: true },
})

const canvas = ref(null)
const erro = ref('')
let renderer
let camera
let instrumento
let observador
let ativo = true

function redimensionar() {
  if (!renderer || !camera || !canvas.value) return
  const { clientWidth, clientHeight } = canvas.value
  if (!clientWidth || !clientHeight) return
  camera.aspect = clientWidth / clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(clientWidth, clientHeight, false)
}

onMounted(() => {
  const scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
  camera.position.set(0, 0, 4.2)

  renderer = new THREE.WebGLRenderer({
    canvas: canvas.value,
    alpha: true,
    antialias: true,
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  scene.add(new THREE.HemisphereLight(0xfff5df, 0x726b82, 2.2))
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.5)
  keyLight.position.set(2, 3, 4)
  scene.add(keyLight)

  observador = new ResizeObserver(redimensionar)
  observador.observe(canvas.value)
  redimensionar()

  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  loader.load(
    props.src,
    (gltf) => {
      if (!ativo) return

      instrumento = gltf.scene
      const bounds = new THREE.Box3().setFromObject(instrumento)
      const size = bounds.getSize(new THREE.Vector3())
      const center = bounds.getCenter(new THREE.Vector3())
      const escala = 2.4 / Math.max(size.x, size.y, size.z)

      instrumento.scale.setScalar(escala)
      instrumento.position.set(
        -center.x * escala,
        -center.y * escala,
        -center.z * escala,
      )
      scene.add(instrumento)
    },
    undefined,
    (erroCarregamento) => {
      console.error('Erro ao carregar o modelo 3D:', erroCarregamento)
      erro.value = 'Não foi possível carregar a visualização 3D.'
    },
  )

  renderer.setAnimationLoop(() => {
    if (instrumento) instrumento.rotation.y += 0.006
    renderer.render(scene, camera)
  })
})

onBeforeUnmount(() => {
  ativo = false
  observador?.disconnect()
  renderer?.setAnimationLoop(null)
  renderer?.dispose()
  if (instrumento) {
    instrumento.traverse((objeto) => {
      if (!objeto.isMesh) return
      objeto.geometry.dispose()
      const materiais = Array.isArray(objeto.material) ? objeto.material : [objeto.material]
      materiais.forEach((material) => material.dispose())
    })
  }
})
</script>

<template>
  <div class="modelo-preview">
    <canvas ref="canvas" :aria-label="alt" role="img"></canvas>
    <p v-if="erro" class="modelo-erro">{{ erro }}</p>
  </div>
</template>

<style scoped>
.modelo-preview {
  position: absolute;
  inset: 34px 0 24px;
  z-index: 1;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.modelo-erro {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
  color: #19172b;
  text-align: center;
  font-weight: 700;
}
</style>
