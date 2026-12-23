export interface CareerMilestone {
  role: string;
  period: string;
}

export interface ExperienceItem {
  company: string;
  period: string;
  progression: CareerMilestone[];
  highlights: string[];
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface CertificateItem {
  title: string;
  institution: string;
  detail?: string;
}

export interface ProfileData {
  fullName: string;
  displayName: string;
  headline: string;
  location: string;
  email: string;
  phone: string;
  githubUrl: string;
  githubHandle: string;
  summary: string;
  areasOfInterest: string[];
  education: {
    degree: string;
    institution: string;
    location: string;
    status: string;
    graduationDate: string;
  };
  experience: ExperienceItem[];
  skills: SkillGroup[];
  languages: Array<{ name: string; level: string }>;
  certificates: CertificateItem[];
}

export const ARTUR_PROFILE: ProfileData = {
  fullName: 'Artur Afonso Pimentel Guimarães',
  displayName: 'Artur Guimarães',
  headline: 'Engenheiro de Software • Full Stack Developer & Tech Lead',
  location: 'Brasília, DF — Brasil',
  email: 'arturafonsopimentel@hotmail.com',
  phone: '+55 (61) 98138-9091',
  githubUrl: 'https://github.com/TuzzinGuimaraes',
  githubHandle: '@TuzzinGuimaraes',
  summary:
    'Engenheiro de Software formado pela Universidade Católica de Brasília (UCB), com experiência sólida em desenvolvimento Full Stack (frontend e backend), arquitetura cloud e liderança técnica. Atua desde a concepção de produtos web/mobile escaláveis e pipelines de CI/CD até mentoria de times, code review e organização de processos ágeis — combinando engenharia robusta com cuidado extremo na experiência de interface.',
  areasOfInterest: [
    'Desenvolvedor Pleno (Full Stack / Frontend / Backend)',
    'Tech Lead e suporte em gestão técnica',
    'Organização de workflows, processos ágeis e liderança de equipes',
    'Arquitetura web escalável, real-time e interfaces interativas',
  ],
  education: {
    degree: 'Bacharelado em Engenharia de Software',
    institution: 'Universidade Católica de Brasília (UCB)',
    location: 'Taguatinga, DF',
    status: 'Formado',
    graduationDate: 'Concluído em Dezembro de 2026',
  },
  experience: [
    {
      company: 'Voxel Gestão',
      period: 'Ago/2022 – Atual',
      progression: [
        { role: 'Desenvolvedor Pleno & Tech Lead', period: 'Atual' },
        { role: 'Desenvolvedor Júnior', period: 'Jan/2023' },
        { role: 'Estagiário de Desenvolvimento', period: 'Ago/2022' },
      ],
      highlights: [
        'Desenvolvimento web focado em aplicações escaláveis com ReactJS, Django e PostgreSQL.',
        'Criação, evolução e manutenção de APIs RESTful e integrações de alto impacto.',
        'Arquitetura e infraestrutura na AWS (S3, Lambda, ECS, EC2), Terraform e pipelines CI/CD com GitHub Actions.',
        'Containerização e orquestração de ambientes com Docker e Docker Compose.',
        'Web scraping, automação de fluxos e rotinas operacionais.',
        'Liderança técnica como Tech Lead: planejamento de sprints, code review, treinamento, mentoria técnica, processos de QA e integração contínua.',
      ],
    },
  ],
  skills: [
    {
      category: 'Frontend & Mobile',
      items: [
        'React 19 / ReactJS',
        'TypeScript',
        'Vite',
        'Tailwind CSS',
        'TanStack Query & Router',
        'Three.js / WebGL',
        'GSAP',
        'PWA & Expo Mobile',
      ],
    },
    {
      category: 'Backend & Dados',
      items: [
        'Python (Django & Flask)',
        'Node.js / Hono',
        'PostgreSQL',
        'Drizzle ORM',
        'APIs RESTful & OpenAPI',
        'WebSockets (Realtime)',
        'Zod & JWT',
        'Web Scraping',
      ],
    },
    {
      category: 'Cloud, DevOps & QA',
      items: [
        'AWS (S3, Lambda, ECS, EC2)',
        'Terraform',
        'Docker & Docker Compose',
        'GitHub Actions (CI/CD)',
        'Vitest',
        'Playwright E2E',
      ],
    },
    {
      category: 'Liderança & Engenharia',
      items: [
        'Tech Lead',
        'Code Review',
        'Planejamento de Sprints',
        'Processos Ágeis',
        'Mentoria Técnica',
        'Qualidade & Boas Práticas',
      ],
    },
  ],
  languages: [
    { name: 'Português', level: 'Nativo' },
    { name: 'Inglês', level: 'Avançado (C1 — EC New York)' },
    { name: 'Coreano', level: 'Básico (Céu Azul)' },
  ],
  certificates: [
    { title: 'English Course — C1 Level', institution: 'EC New York' },
    { title: 'English Course', institution: 'Cultura Inglesa' },
    { title: 'Korean Language Course (Basic)', institution: 'Céu Azul' },
    { title: 'Programming and Robotics Course', institution: 'SuperGeeks' },
  ],
};
