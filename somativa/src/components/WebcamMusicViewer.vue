<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const props = defineProps({
  produto: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['fechar'])

const videoRef = ref(null)
const canvasRef = ref(null)
const mensagem = ref('Ativando o laboratório espacial…')

let stream
let renderer
let scene
let camera
let instrumento
let animacao
let escala = 1

function configurarCena3D() {
  // Cena transparente: o vídeo continuará visível atrás do canvas.
  scene = new THREE.Scene()

  camera = new THREE.PerspectiveCamera(
    70,
    window.innerWidth / window.innerHeight,
    0.01,
    20,
  )
  camera.position.z = 3.2

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    alpha: true,
    antialias: true,
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(window.innerWidth, window.innerHeight)

  scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 3))

  const loader = new GLTFLoader()
  loader.load(
    props.produto.modelo3d,
    (gltf) => {
      const bounds = new THREE.Box3().setFromObject(gltf.scene)
      const size = bounds.getSize(new THREE.Vector3())
      const center = bounds.getCenter(new THREE.Vector3())
      const escalaModelo = 1.8 / Math.max(size.x, size.y, size.z)
      instrumento = new THREE.Group()
      gltf.scene.scale.setScalar(escalaModelo)
      gltf.scene.position.set(
        -center.x * escalaModelo,
        -center.y * escalaModelo,
        -center.z * escalaModelo,
      )
      instrumento.add(gltf.scene)
      instrumento.scale.setScalar(escala)
      instrumento.position.set(0, -0.35, 0)
      scene.add(instrumento)
      mensagem.value = 'Câmera ativa. Explore o instrumento em 3D no seu espaço.'
    },
    undefined,
    (erro) => {
      console.error('Erro ao carregar o modelo 3D:', erro)
      mensagem.value = 'A câmera abriu, mas o modelo 3D não foi carregado.'
    },
  )
}

function animar() {
  if (instrumento) {
    // Rotação lenta para deixar claro que o objeto é 3D.
    instrumento.rotation.y += 0.008
  }

  renderer.render(scene, camera)
  animacao = requestAnimationFrame(animar)
}


function aumentar() {
  if (!instrumento) return
  escala = Math.min(escala + 0.15, 2.2)
  instrumento.scale.setScalar(escala)
}

function diminuir() {
  if (!instrumento) return
  escala = Math.max(escala - 0.15, 0.25)
  instrumento.scale.setScalar(escala)
}

function girar() {
  if (instrumento) instrumento.rotation.y += Math.PI / 4
}

function resetar() {
  if (!instrumento) return
  escala = 1
  instrumento.scale.setScalar(escala)
  instrumento.rotation.set(0, 0, 0)
  instrumento.position.set(0, -0.35, 0)
}

function redimensionar() {
  if (!renderer || !camera) return
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}

onMounted(async () => {
  try {
    // Pede permissão para usar a webcam do notebook.
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    })

    // Mostra a imagem da câmera no elemento <video>.
    videoRef.value.srcObject = stream
    await videoRef.value.play()

    configurarCena3D()
    animar()
    window.addEventListener('resize', redimensionar)
  } catch (erro) {
    console.error('Erro ao abrir webcam:', erro)
    mensagem.value = 'Não foi possível abrir a câmera. Verifique a permissão do navegador.'
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', redimensionar)
  cancelAnimationFrame(animacao)

  // Desliga fisicamente a webcam quando o componente é fechado.
  stream?.getTracks().forEach((track) => track.stop())

  renderer?.dispose()
})
</script>

<template>
  <section class="webcam-ar">
    <!-- Imagem real da webcam. -->
    <video ref="videoRef" autoplay playsinline muted></video>

    <!-- Three.js desenha o modelo 3D neste canvas transparente. -->
    <canvas ref="canvasRef"></canvas>

    <div class="painel-webcam">
      <button @click="emit('fechar')">✕ Fechar</button>
      <p>{{ mensagem }}</p>
    </div>

    <div class="viewer-controles">
      <button @click="diminuir">− Diminuir</button>
      <button @click="aumentar">＋ Aumentar</button>
      <button @click="girar">↻ Girar</button>
      <button @click="resetar">⟳ Resetar</button>
    </div>
  </section>
</template>

<style scoped>
.webcam-ar {
  position: fixed;
  inset: 0;
  z-index: 9999;
  overflow: hidden;
  background: #000;
}

video,
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

canvas {
  pointer-events: none;
}

.painel-webcam {
  position: fixed;
  left: 18px;
  right: 18px;
  top: 18px;
  z-index: 10001;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 18px;
  color: white;
  pointer-events: none;
}

.painel-webcam button {
  pointer-events: auto;
  border: 0;
  border-radius: 10px;
  padding: 10px 14px;
  background: rgba(0, 0, 0, 0.72);
  color: white;
  cursor: pointer;
}

.painel-webcam p {
  margin: 0;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.58);
  text-align: center;
}
</style>
