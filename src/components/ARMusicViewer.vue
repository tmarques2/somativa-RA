<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import * as THREE from 'three'

// Addons oficiais do Three.js.
import { ARButton } from 'three/addons/webxr/ARButton.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const props = defineProps({
  produto: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['fechar'])
const container = ref(null)
const viewer = ref(null)
const mensagem = ref('Toque em “INICIAR RA” e procure uma superfície estável.')

// Variáveis usadas durante a sessão 3D / WebXR.
let scene
let camera
let renderer
let instrumento
let reticle
let hitTestSource = null
let hitTestSourceRequested = false
let arButtonElement = null
let arButtonObserver = null
let escala = 1

function criarCena() {
  // 1) Cria o “palco” 3D.
  scene = new THREE.Scene()

  // 2) Cria a câmera virtual.
  camera = new THREE.PerspectiveCamera(
    70,
    window.innerWidth / window.innerHeight,
    0.01,
    20,
  )

  // 3) Luz ambiente suave para enxergar o modelo.
  scene.add(new THREE.HemisphereLight(0xffffff, 0xbbbbff, 2.5))

  // 4) Renderer: desenha a cena no navegador.
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(window.innerWidth, window.innerHeight)

  // 5) Habilita recursos WebXR.
  renderer.xr.enabled = true

  // 6) Coloca o canvas Three.js dentro da <div ref="container">.
  container.value.appendChild(renderer.domElement)
}

function carregarInstrumento() {
  const loader = new GLTFLoader()

  loader.load(
    props.produto.modelo3d,
    (gltf) => {
      const bounds = new THREE.Box3().setFromObject(gltf.scene)
      const size = bounds.getSize(new THREE.Vector3())
      const center = bounds.getCenter(new THREE.Vector3())
      const escalaModelo = (props.produto.tamanhoAR ?? 1) / Math.max(size.x, size.y, size.z)
      instrumento = new THREE.Group()
      gltf.scene.scale.setScalar(escalaModelo)
      gltf.scene.position.set(
        -center.x * escalaModelo,
        -bounds.min.y * escalaModelo,
        -center.z * escalaModelo,
      )
      instrumento.add(gltf.scene)

      // Começa escondida; aparecerá quando uma superfície for encontrada.
      instrumento.visible = false
      scene.add(instrumento)
    },
    undefined,
    (erro) => {
      console.error('Erro ao carregar GLB:', erro)
      mensagem.value = 'Não foi possível carregar o modelo 3D.'
    },
  )
}

function criarReticle() {
  // O reticle é o círculo verde que marca a superfície encontrada.
  reticle = new THREE.Mesh(
    new THREE.RingGeometry(0.08, 0.10, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x22c55e }),
  )

  reticle.matrixAutoUpdate = false
  reticle.visible = false
  scene.add(reticle)
}

function criarBotaoAR() {
  // ARButton cria o botão para entrar em immersive-ar.
  arButtonElement = ARButton.createButton(renderer, {
    requiredFeatures: ['hit-test'],
  })

  arButtonElement.id = 'botao-three-ar'
  viewer.value.appendChild(arButtonElement)

  const traducoes = new Map([
    ['START AR', 'INICIAR RA'],
    ['STOP AR', 'ENCERRAR RA'],
    ['AR NOT SUPPORTED', 'RA NÃO SUPORTADA'],
    ['AR NOT ALLOWED', 'RA NÃO PERMITIDA'],
  ])
  arButtonObserver = new MutationObserver(() => {
    const texto = arButtonElement.textContent.trim()
    const traducao = traducoes.get(texto)
    if (traducao && texto !== traducao) arButtonElement.textContent = traducao
  })
  arButtonObserver.observe(arButtonElement, {
    childList: true,
    characterData: true,
    subtree: true,
  })
}

async function prepararHitTest(frame) {
  // Solicita a fonte de hit-test apenas uma vez por sessão.
  if (hitTestSourceRequested) return

  const session = renderer.xr.getSession()
  if (!session) return

  hitTestSourceRequested = true

  try {
    // Espaço ligado à visão do usuário.
    const viewerSpace = await session.requestReferenceSpace('viewer')

    // Fonte usada para lançar o “raio” que procura superfícies reais.
    hitTestSource = await session.requestHitTestSource({ space: viewerSpace })

    session.addEventListener('end', () => {
      hitTestSourceRequested = false
      hitTestSource = null
      if (reticle) reticle.visible = false
      if (instrumento) instrumento.visible = false
      mensagem.value = 'Sessão de RA encerrada.'
    })
  } catch (erro) {
    console.error('Erro ao preparar hit-test:', erro)
    mensagem.value = 'O aparelho não disponibilizou o hit-test.'
  }
}

async function renderAR(_time, frame) {
  if (frame) {
    await prepararHitTest(frame)

    if (hitTestSource) {
      // O Three.js fornece o espaço de referência ativo da sessão XR.
      const referenceSpace = renderer.xr.getReferenceSpace()
      const hits = frame.getHitTestResults(hitTestSource)

      if (hits.length > 0) {
        const pose = hits[0].getPose(referenceSpace)

        if (pose) {
          // Move o círculo verde até a superfície encontrada.
          reticle.visible = true
          reticle.matrix.fromArray(pose.transform.matrix)

          if (instrumento) {
            instrumento.visible = true
            instrumento.position.setFromMatrixPosition(reticle.matrix)
            instrumento.quaternion.setFromRotationMatrix(reticle.matrix)

            instrumento.position.y += 0.01
          }

          mensagem.value = 'Superfície encontrada! Mova o celular devagar.'
        }
      } else {
        reticle.visible = false
        mensagem.value = 'Procurando uma superfície…'
      }
    }
  }

  renderer.render(scene, camera)
}


function aumentar() {
  if (!instrumento) return
  escala = Math.min(escala + 0.08, 1.4)
  instrumento.scale.setScalar(escala)
}

function diminuir() {
  if (!instrumento) return
  escala = Math.max(escala - 0.08, 0.12)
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
}

function redimensionar() {
  if (!renderer || !camera) return

  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}

function iniciarAR() {
  criarCena()
  carregarInstrumento()
  criarReticle()
  criarBotaoAR()

  // O Three.js chama renderAR continuamente durante a sessão.
  renderer.setAnimationLoop(renderAR)
  window.addEventListener('resize', redimensionar)
}

function fechar() {
  emit('fechar')
}

onMounted(iniciarAR)

onBeforeUnmount(() => {
  window.removeEventListener('resize', redimensionar)

  // Para o loop de renderização.
  renderer?.setAnimationLoop(null)

  // Encerra a sessão XR se ela ainda estiver ativa.
  const session = renderer?.xr?.getSession?.()
  if (session) {
    session.end().catch(() => {})
  }

  // Remove o botão criado pelo ARButton.
  arButtonObserver?.disconnect()
  arButtonElement?.remove()

  // Remove o canvas do Three.js.
  renderer?.domElement?.remove()
  renderer?.dispose()
})
</script>

<template>
  <section ref="viewer" class="ar-viewer">
    <!-- O renderer coloca o canvas Three.js dentro desta div. -->
    <div ref="container" class="canvas-ar"></div>

    <div class="painel-ar">
      <button class="fechar" @click="fechar">✕ Fechar</button>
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
.ar-viewer {
  position: fixed;
  inset: 0;
  background: #000;
  z-index: 9999;
}

.canvas-ar {
  width: 100vw;
  height: 100vh;
}

.ar-viewer :deep(#botao-three-ar) {
  bottom: 90px !important;
  left: 50% !important;
  z-index: 10003 !important;
  width: auto !important;
  min-width: 150px;
  padding: 14px 18px !important;
  transform: translateX(-50%);
  border: 2px solid #211d36 !important;
  border-radius: 0 !important;
  background: #e1ae55 !important;
  color: #211d36 !important;
  font: inherit !important;
  font-weight: 900 !important;
  opacity: 1 !important;
}

.painel-ar {
  position: fixed;
  left: 18px;
  right: 18px;
  top: 18px;
  z-index: 10001;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  color: #fff;
  font-size: 17px;
  pointer-events: none;
}

.painel-ar .fechar {
  pointer-events: auto;
  border: 0;
  border-radius: 10px;
  padding: 10px 14px;
  background: rgba(0, 0, 0, 0.72);
  color: #fff;
  cursor: pointer;
}

.painel-ar p {
  margin: 0;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.58);
  text-align: center;
}

@media (max-width: 560px) {
  .ar-viewer :deep(#botao-three-ar) {
    bottom: calc(160px + env(safe-area-inset-bottom)) !important;
  }
}
</style>
