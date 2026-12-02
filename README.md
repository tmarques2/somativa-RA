# somativa

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

Vite mostra um endereço `Network` no terminal. Abra esse endereço no celular
conectado à mesma rede Wi-Fi do computador. Se o Windows perguntar, permita o
acesso do Node.js à rede privada.

O acesso pela rede local usa HTTP; navegadores móveis exigem HTTPS para liberar
a câmera e os recursos de realidade aumentada. Para usar esses recursos no
celular, o servidor também precisa ser configurado com um certificado HTTPS
confiável pelo aparelho.

## Experiência de realidade aumentada

A experiência usa WebXR e Three.js no navegador, sem exigir a instalação de um
aplicativo. Ela depende de um aparelho e navegador compatíveis com `immersive-ar`,
de conexão HTTPS e da permissão de câmera. Os modelos ativos de guitarra e piano
estão comprimidos com Meshopt; os visualizadores configuram o decodificador para
carregá-los.

Na RA, as setas ajudam a localizar a superfície detectada, e “Ver montagem”
reproduz uma animação demonstrativa do modelo inteiro — não uma montagem real de
peças separadas. “Marcar objeto” fixa um alerta manualmente no ponto escolhido;
isso não reconhece objetos de forma automática.

### Compile and Minify for Production

```sh
npm run build
```
