# ArtPort — Artur Guimarães TARDIS Portfolio Hub

Hub de portfólio 3D interativo em WebGL inspirado na **TARDIS de Doctor Who** e no interior do **12º Doctor (Peter Capaldi — Series 8–10)**.

## Destaques

- **Materialização no espaço profundo:** TARDIS 3D com letreiro personalizado (`ARTUR GUIMARAES • PORTFOLIO HUB • WELCOME!`), fundo espacial animado (estrelas cintilando via GLSL, cometas ocasionais e exoplaneta distante) e áudio de materialização sincronizado.
- **Portal real *"Bigger on the Inside"*:** abertura das portas para dentro com áudio original, entrada fluida pela moldura Gallifreyan e saída caminhando de volta até as portas creme internas com fechamento sonoro.
- **Interior 360° do 12º Doctor:** console central hexagonal com 6 painéis únicos, monitor único articulado que gira conforme o projeto selecionado, *Whirligig of Time*, piso octogonal retroiluminado, consoles laterais com cadeiras, escadas retas para mezanino e subnível com quadros-negros.
- **Projetos e Currículo integrados:** projetos vinculados aos painéis do console (`src/data/projects.ts`) e currículo completo clicável diretamente nas estantes de livros do mezanino (`src/data/profile.ts`).

## Stack

- React 19 + TypeScript + Vite
- Three.js + React Three Fiber + Drei + Postprocessing (Bloom & Vignette)
- GSAP + Web Audio API + Shaders GLSL

## Rodar localmente

```bash
npm install
npm run dev
```

Abra `http://localhost:5173`.

## Build e verificação

```bash
npm run typecheck
npm run build
npm run preview
```

## Deploy (Vercel)

O repositório já inclui [`vercel.json`](./vercel.json) com rewrite SPA e headers de cache para assets/áudio/imagens:

1. Suba o repositório para o GitHub (ex.: `TuzzinGuimaraes/artport`).
2. Acesse [vercel.com/new](https://vercel.com/new), importe o repositório e clique em **Deploy** (Build Command `npm run build`, Output Directory `dist`).

> A pasta `references/` está ignorada no `.gitignore` para não subir vídeos pesados nem o PDF do currículo com dados pessoais para o repositório público.

## Onde editar conteúdo

- **Projetos:** [`src/data/projects.ts`](./src/data/projects.ts)
- **Currículo / Biblioteca:** [`src/data/profile.ts`](./src/data/profile.ts)
- **Áudios:** [`public/audio/`](./public/audio/) (`tardis-door-open.mp3`, `tardis-door-close.mp3`, `tardis-materialize.mp3`, `tardis-hum.mp3`)
