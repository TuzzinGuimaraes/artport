export interface PortfolioProject {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  url: string;
  repoUrl?: string;
  tags: string[];
  year: string;
  status: 'Em Desenvolvimento' | 'Live' | 'Open Source' | 'Featured';
  accentColor: string;
}

/**
 * Projetos reais do portfólio de Artur Guimarães.
 * Cada projeto fica associado a um painel do console central do 12º Doctor e ao monitor giratório.
 */
export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: 'medialist',
    title: 'MediaList',
    subtitle: 'Full Stack Web, Mobile & API',
    description:
      'Plataforma multimídia para catálogo, listas pessoais, avaliações e notícias de animes, mangás e jogos. Backend em Python/Flask + PostgreSQL + JWT + Docker, web em React 19/TypeScript com contrato OpenAPI tipado e app mobile em Expo.',
    url: 'https://github.com/TuzzinGuimaraes/MediaList',
    repoUrl: 'https://github.com/TuzzinGuimaraes/MediaList',
    tags: ['React 19', 'Python / Flask', 'PostgreSQL', 'Expo', 'Docker'],
    year: '2026',
    status: 'Em Desenvolvimento',
    accentColor: '#38e8ff',
  },
  {
    id: 'garagerock',
    title: 'GarageRock',
    subtitle: 'Full Stack PWA & Android TWA',
    description:
      'Mural público para formar ou completar bandas presenciais, sem match. Backend em TypeScript/Hono + Drizzle ORM + Zod + PostgreSQL (Neon/PGlite) + Web Push (VAPID), frontend PWA em React 19/TanStack Query e CI/CD completo.',
    url: 'https://github.com/TuzzinGuimaraes/GarageRock',
    repoUrl: 'https://github.com/TuzzinGuimaraes/GarageRock',
    tags: ['React 19', 'TypeScript', 'Hono', 'Drizzle ORM', 'PostgreSQL', 'PWA'],
    year: '2026',
    status: 'Em Desenvolvimento',
    accentColor: '#ff9d3b',
  },
  {
    id: 'jeopardy',
    title: 'Jeopardy + Buzzer',
    subtitle: 'Realtime Multiplayer Web Game',
    description:
      'Jogo de Jeopardy no formato clássico com Buzzer em tempo real no celular e rastreamento em milissegundos via WebSocket. Três visões sincronizadas (Telão, Apresentador e Jogador), QR Code e editor de tabuleiros JSON.',
    url: 'https://github.com/TuzzinGuimaraes/jeopardy',
    repoUrl: 'https://github.com/TuzzinGuimaraes/jeopardy',
    tags: ['React 19', 'TypeScript', 'WebSockets', 'Hono', 'Playwright'],
    year: '2026',
    status: 'Em Desenvolvimento',
    accentColor: '#56f0d0',
  },
  {
    id: 'artport',
    title: 'ArtPort (TARDIS Hub)',
    subtitle: '3D Interactive WebGL Portfolio',
    description:
      'Este próprio hub de portfólio baseado na TARDIS do 12º Doctor (Peter Capaldi). Cena 3D procedural em Three.js / React Three Fiber com portal "bigger on the inside", shaders GLSL, transições GSAP e áudio interativo.',
    url: 'https://github.com/TuzzinGuimaraes/artport',
    repoUrl: 'https://github.com/TuzzinGuimaraes/artport',
    tags: ['React 19', 'Three.js', 'React Three Fiber', 'GLSL', 'GSAP'],
    year: '2026',
    status: 'Em Desenvolvimento',
    accentColor: '#ffb84d',
  },
];
