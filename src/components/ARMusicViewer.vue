<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const props = defineProps({
  produto: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['fechar'])
const container = ref(null)
const overlay = ref(null)
const emRA = ref(false)
const suporteAR = ref('verificando')
const modeloCarregando = ref(true)
const progressoModelo = ref(0)
const erroModelo = ref('')
const erroSessao = ref('')
const superficieEncontrada = ref(false)
const instrumentoPosicionado = ref(false)

const podeIniciar = computed(() => (
  suporteAR.value === 'disponivel'
  && !modeloCarregando.value
  && !erroModelo.value
))

const mensagemEstado = computed(() => {
  if (erroSessao.value) return erroSessao.value
  if (erroModelo.value) return erroModelo.value
  if (!emRA.value) return 'Preparando sua experiência...'
  if (instrumentoPosicionado.value) return 'Instrumento posicionado. Toque em outro ponto para reposicionar.'
  if (superficieEncontrada.value) return 'Superfície encontrada. Toque nela para posicionar o instrumento.'
  return 'Mova o celular devagar para encontrar uma superfície.'
})

let scene
let camera
let renderer
let instrumento
let reticle
let hitTestSource = null
let escala = 1
let sessionAtual = null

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
      const maiorDimensao = Math.max(size.x, size.y, size.z)
      if (!maiorDimensao) {
        erroModelo.value = 'O modelo 3D está vazio ou inválido.'
        modeloCarregando.value = false
        return
      }

      const escalaModelo = (props.produto.tamanhoAR ?? 1) / maiorDimensao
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
      modeloCarregando.value = false
    },
    (evento) => {
      if (evento.lengthComputable) {
        progressoModelo.value = Math.round((evento.loaded / evento.total) * 100)
      }
    },
    (erro) => {
      console.error('Erro ao carregar GLB:', erro)
      erroModelo.value = 'Não foi possível carregar o modelo 3D. Feche e tente novamente.'
      modeloCarregando.value = false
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

async function prepararHitTest(session) {
  try {
    const viewerSpace = await session.requestReferenceSpace('viewer')
    hitTestSource = await session.requestHitTestSource({ space: viewerSpace })
  } catch (erro) {
    console.error('Erro ao preparar hit-test:', erro)
    erroSessao.value = 'Não foi possível detectar superfícies neste aparelho.'
  }
}

function renderAR(_time, frame) {
  if (frame && hitTestSource) {
    const referenceSpace = renderer.xr.getReferenceSpace()
    if (referenceSpace) {
      const hits = frame.getHitTestResults(hitTestSource)
      const pose = hits[0]?.getPose(referenceSpace)

      superficieEncontrada.value = Boolean(pose)
      reticle.visible = Boolean(pose)

      if (pose) {
        reticle.matrix.fromArray(pose.transform.matrix)
      }
    }
  }

  renderer.render(scene, camera)
}

function posicionarInstrumento() {
  if (!reticle?.visible || !instrumento) return

  instrumento.position.setFromMatrixPosition(reticle.matrix)
  instrumento.quaternion.setFromRotationMatrix(reticle.matrix)
  instrumento.position.y += 0.01
  instrumento.visible = true
  instrumentoPosicionado.value = true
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

async function verificarSuporte() {
  if (!window.isSecureContext) {
    suporteAR.value = 'inseguro'
    return
  }

  if (!navigator.xr) {
    suporteAR.value = 'indisponivel'
    return
  }

  try {
    suporteAR.value = await navigator.xr.isSessionSupported('immersive-ar')
      ? 'disponivel'
      : 'indisponivel'
  } catch (erro) {
    console.error('Erro ao verificar suporte a WebXR:', erro)
    suporteAR.value = 'erro'
  }
}

async function iniciarRA() {
  if (!podeIniciar.value || !navigator.xr) return

  erroSessao.value = ''
  let session

  try {
    session = await navigator.xr.requestSession('immersive-ar', {
      requiredFeatures: ['hit-test', 'dom-overlay'],
      domOverlay: { root: overlay.value },
    })
    sessionAtual = session
    session.addEventListener('select', posicionarInstrumento)
    session.addEventListener('end', encerrarSessao, { once: true })

    renderer.xr.setReferenceSpaceType('local')
    await renderer.xr.setSession(session)
    emRA.value = true
    void prepararHitTest(session)
  } catch (erro) {
    console.error('Não foi possível iniciar a sessão de RA:', erro)
    erroSessao.value = 'Não foi possível iniciar a RA. Verifique as permissões da câmera e tente novamente.'
    if (session) {
      session.end().catch((erroAoEncerrar) => {
        console.error('Erro ao encerrar a sessão de RA:', erroAoEncerrar)
      })
    }
  }
}

function encerrarSessao() {
  sessionAtual = null
  hitTestSource = null
  emRA.value = false
  superficieEncontrada.value = false
  instrumentoPosicionado.value = false
  if (reticle) reticle.visible = false
  if (instrumento) instrumento.visible = false
}

async function fechar() {
  try {
    if (sessionAtual) await sessionAtual.end()
  } catch (erro) {
    console.error('Erro ao encerrar a sessão de RA:', erro)
  }
  emit('fechar')
}

onMounted(() => {
  criarCena()
  carregarInstrumento()
  criarReticle()
  renderer.setAnimationLoop(renderAR)
  window.addEventListener('resize', redimensionar)
  void verificarSuporte()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', redimensionar)
  renderer?.setAnimationLoop(null)
  hitTestSource?.cancel()
  if (sessionAtual) {
    sessionAtual.end().catch((erro) => {
      console.error('Erro ao encerrar a sessão de RA:', erro)
    })
  }
  renderer?.domElement?.remove()
  renderer?.dispose()
})
</script>

<template>
  <section class="ar-viewer" :class="{ 'em-ra': emRA }">
    <div ref="container" class="canvas-ar"></div>

    <div ref="overlay" class="interface-ar">
      <header class="cabecalho-ar">
        <button class="botao-fechar" aria-label="Fechar experiência de RA" @click="fechar">
          <span aria-hidden="true">×</span>
          <span>Fechar</span>
        </button>
        <div class="assinatura">SONORA <span>/ RA</span></div>
        <span v-if="emRA" class="selo-ao-vivo">AO VIVO</span>
        <span v-else class="espacador-cabecalho"></span>
      </header>

      <main v-if="!emRA" class="painel-inicial">
        <p class="sobretitulo"><span></span> EXPERIÊNCIA IMERSIVA</p>
        <p class="nome-produto">{{ produto.nome }}</p>
        <h1>Seu som,<br /><em>no seu espaço.</em></h1>
        <p class="descricao-inicial">
          Veja como o instrumento fica no seu espaço.
        </p>

        <ol class="passos-ra">
          <li><span>01</span><p>Aponte e mova o celular até encontrar uma superfície</p></li>
          <li><span>02</span><p>Toque para posicionar e ajuste o instrumento</p></li>
        </ol>

        <div class="preparo-ra" role="status" aria-live="polite">
          <span
            class="ponto-preparo"
            :class="{ pronto: suporteAR === 'disponivel' && !modeloCarregando && !erroModelo }"
          ></span>
          <div>
            <p v-if="suporteAR === 'verificando'">Verificando compatibilidade...</p>
            <p v-else-if="suporteAR === 'inseguro'">Abra o site em uma conexão segura (HTTPS) para usar a câmera.</p>
            <p v-else-if="suporteAR === 'indisponivel'">Este navegador ou aparelho não oferece suporte a RA. Tente no Chrome para Android.</p>
            <p v-else-if="suporteAR === 'erro'">Não foi possível verificar o suporte a RA neste aparelho.</p>
            <p v-else-if="modeloCarregando">
              Carregando instrumento<span v-if="progressoModelo"> · {{ progressoModelo }}%</span>
            </p>
            <p v-else-if="erroModelo">{{ erroModelo }}</p>
            <p v-else>Pronto para começar</p>
            <small v-if="suporteAR === 'disponivel' && !modeloCarregando && !erroModelo">
              A câmera só abre depois que você tocar em iniciar.
            </small>
          </div>
        </div>

        <button
          v-if="suporteAR === 'disponivel' && !erroModelo"
          class="botao-iniciar"
          :disabled="!podeIniciar"
          @click="iniciarRA"
        >
          <span>{{ modeloCarregando ? 'PREPARANDO EXPERIÊNCIA' : 'INICIAR RA' }}</span>
          <span class="seta-iniciar" aria-hidden="true">↗</span>
        </button>

        <p v-if="erroSessao" class="erro-ra" role="alert">{{ erroSessao }}</p>
      </main>

      <div v-else class="interface-sessao">
        <div class="estado-sessao" role="status" aria-live="polite">
          <span class="ponto-estado" :class="{ encontrado: superficieEncontrada }"></span>
          <p>{{ mensagemEstado }}</p>
        </div>

        <div v-if="instrumentoPosicionado" class="controles-ra" aria-label="Controles do instrumento">
          <button aria-label="Diminuir tamanho" title="Diminuir tamanho" @click="diminuir">
            <span aria-hidden="true">−</span><small>MENOR</small>
          </button>
          <button aria-label="Aumentar tamanho" title="Aumentar tamanho" @click="aumentar">
            <span aria-hidden="true">＋</span><small>MAIOR</small>
          </button>
          <button aria-label="Girar instrumento" title="Girar instrumento" @click="girar">
            <span aria-hidden="true">↻</span><small>GIRAR</small>
          </button>
          <button aria-label="Redefinir instrumento" title="Redefinir instrumento" @click="resetar">
            <span aria-hidden="true">⟳</span><small>REPOR</small>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ar-viewer {
  position: fixed;
  inset: 0;
  z-index: 9999;
  overflow: hidden;
  background:
    radial-gradient(ellipse at 82% 15%, rgba(225, 174, 85, 0.16), transparent 34%),
    radial-gradient(ellipse at 8% 88%, rgba(91, 112, 99, 0.18), transparent 38%),
    linear-gradient(145deg, #24232b 0%, #111116 52%, #08090c 100%);
  color: #f7f3e9;
}

.canvas-ar {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
}

.em-ra {
  background: transparent;
}

.interface-ar {
  position: absolute;
  inset: 0;
  z-index: 1;
  color: #f7f3e9;
  font-family: Inter, "Segoe UI", sans-serif;
  pointer-events: none;
}

.cabecalho-ar {
  position: absolute;
  top: max(18px, env(safe-area-inset-top));
  left: 20px;
  right: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 42px;
}

.botao-fechar,
.selo-ao-vivo {
  pointer-events: auto;
  border: 1px solid rgba(255, 255, 255, 0.17);
  border-radius: 999px;
  background: rgba(14, 15, 19, 0.58);
  color: #f7f3e9;
  backdrop-filter: blur(14px);
}

.botao-fechar {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 42px;
  padding: 0 14px 0 10px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.botao-fechar span:first-child {
  font-size: 23px;
  line-height: 1;
}

.assinatura {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  color: #f7f3e9;
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.16em;
}

.assinatura span {
  color: #e1ae55;
}

.selo-ao-vivo {
  padding: 8px 12px;
  color: #dce8dd;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.1em;
}

.selo-ao-vivo::before {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 7px;
  border-radius: 50%;
  background: #9bd39a;
  content: "";
}

.espacador-cabecalho {
  width: 78px;
}

.painel-inicial {
  position: absolute;
  top: 50%;
  left: 50%;
  width: min(500px, calc(100% - 36px));
  max-height: calc(100% - 112px);
  padding: clamp(24px, 5vw, 42px);
  overflow-y: auto;
  transform: translate(-50%, -50%);
  border: 1px solid rgba(255, 255, 255, 0.13);
  border-radius: 24px;
  background: rgba(17, 18, 22, 0.84);
  box-shadow: 0 28px 90px rgba(0, 0, 0, 0.38);
  backdrop-filter: blur(24px);
  pointer-events: auto;
}

.sobretitulo,
.nome-produto {
  margin: 0;
  color: #c9c4b8;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.15em;
  text-transform: uppercase;
}

.sobretitulo {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #e1ae55;
}

.sobretitulo span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #e1ae55;
  box-shadow: 0 0 14px rgba(225, 174, 85, 0.8);
}

.nome-produto {
  margin-top: 30px;
  color: #a7a49d;
}

.painel-inicial h1 {
  margin: 9px 0 12px;
  color: #fffdf8;
  font-size: clamp(34px, 8vw, 50px);
  font-weight: 800;
  line-height: 0.98;
  letter-spacing: -0.06em;
}

.painel-inicial h1 em {
  color: #e1ae55;
  font-family: Georgia, serif;
  font-weight: 400;
}

.descricao-inicial {
  margin: 0;
  color: #c2c0ba;
  font-size: 14px;
  line-height: 1.55;
}

.passos-ra {
  display: grid;
  gap: 12px;
  margin: 24px 0;
  padding: 0;
  list-style: none;
}

.passos-ra li {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #e8e5de;
  font-size: 12px;
}

.passos-ra li > span {
  display: grid;
  flex: 0 0 30px;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 1px solid rgba(225, 174, 85, 0.45);
  border-radius: 50%;
  color: #e1ae55;
  font-size: 9px;
  font-weight: 900;
}

.passos-ra p {
  margin: 0;
}

.preparo-ra {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-height: 48px;
  margin-bottom: 14px;
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.045);
  color: #d8d5ce;
  font-size: 12px;
  line-height: 1.4;
}

.preparo-ra p {
  margin: 0;
}

.preparo-ra small {
  display: block;
  margin-top: 4px;
  color: #999991;
  font-size: 10px;
}

.ponto-preparo,
.ponto-estado {
  flex: 0 0 8px;
  width: 8px;
  height: 8px;
  margin-top: 4px;
  border-radius: 50%;
  background: #e1ae55;
}

.ponto-preparo.pronto,
.ponto-estado.encontrado {
  background: #9bd39a;
  box-shadow: 0 0 12px rgba(155, 211, 154, 0.6);
}

.botao-iniciar {
  position: sticky;
  bottom: 0;
  z-index: 1;
  display: flex;
  width: 100%;
  min-height: 56px;
  align-items: center;
  justify-content: space-between;
  padding: 0 18px;
  border: 0;
  border-radius: 12px;
  background: #e1ae55;
  color: #211d36;
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.08em;
  cursor: pointer;
  transition: background 150ms ease, transform 150ms ease;
  box-shadow: 0 0 24px rgba(17, 18, 22, 0.9);
}

.botao-iniciar:hover:not(:disabled) {
  transform: translateY(-2px);
  background: #f0c16d;
}

.botao-iniciar:disabled {
  cursor: wait;
  opacity: 0.58;
}

.seta-iniciar {
  font-size: 20px;
  font-weight: 400;
}

.erro-ra {
  margin: 12px 0 0;
  color: #ffb9a9;
  font-size: 12px;
  line-height: 1.45;
}

.interface-sessao {
  position: absolute;
  inset: 0;
}

.estado-sessao {
  position: absolute;
  top: calc(max(18px, env(safe-area-inset-top)) + 58px);
  left: 50%;
  display: flex;
  width: min(480px, calc(100% - 36px));
  align-items: flex-start;
  gap: 10px;
  padding: 14px 16px;
  transform: translateX(-50%);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  background: rgba(14, 15, 19, 0.67);
  color: #f7f3e9;
  backdrop-filter: blur(14px);
}

.estado-sessao p {
  margin: 0;
  font-size: 13px;
  line-height: 1.4;
}

.controles-ra {
  position: absolute;
  bottom: calc(108px + env(safe-area-inset-bottom));
  left: 50%;
  display: flex;
  gap: 6px;
  padding: 7px;
  transform: translateX(-50%);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 18px;
  background: rgba(14, 15, 19, 0.76);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(16px);
  pointer-events: auto;
}

.controles-ra button {
  display: grid;
  width: 64px;
  min-height: 56px;
  place-items: center;
  align-content: center;
  gap: 2px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: #f7f3e9;
  cursor: pointer;
}

.controles-ra button:hover {
  background: rgba(225, 174, 85, 0.18);
}

.controles-ra button > span {
  color: #e1ae55;
  font-size: 21px;
  line-height: 1;
}

.controles-ra small {
  color: #c9c4b8;
  font-size: 8px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

@media (max-width: 560px) {
  .cabecalho-ar {
    left: 14px;
    right: 14px;
  }

  .painel-inicial {
    top: calc(50% - 14px);
    width: calc(100% - 28px);
    max-height: calc(100% - 172px);
    padding: 22px 20px;
    border-radius: 20px;
  }

  .nome-produto {
    margin-top: 24px;
  }

  .painel-inicial h1 {
    font-size: clamp(32px, 9.5vw, 42px);
  }

  .passos-ra {
    gap: 10px;
    margin: 18px 0;
  }

  .passos-ra li {
    font-size: 11px;
  }

  .estado-sessao {
    top: calc(max(18px, env(safe-area-inset-top)) + 56px);
    width: calc(100% - 28px);
  }

  .controles-ra {
    bottom: calc(108px + env(safe-area-inset-bottom));
    gap: 2px;
  }

  .controles-ra button {
    width: min(17vw, 60px);
    min-height: 54px;
  }
}

@media (max-height: 620px) {
  .painel-inicial {
    padding: 14px 18px;
  }

  .nome-produto {
    margin-top: 10px;
  }

  .painel-inicial h1 {
    margin: 6px 0 8px;
    font-size: 32px;
  }

  .descricao-inicial {
    font-size: 12px;
  }

  .passos-ra {
    gap: 5px;
    margin: 10px 0;
  }

  .passos-ra li {
    font-size: 10px;
  }

  .passos-ra li > span {
    flex-basis: 25px;
    width: 25px;
    height: 25px;
  }

  .preparo-ra {
    min-height: 0;
    margin-bottom: 8px;
    padding: 8px;
    font-size: 10px;
  }

  .preparo-ra small {
    display: none;
  }

  .botao-iniciar {
    min-height: 48px;
  }
}
</style>
