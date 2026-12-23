import { useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  ChevronRight,
  Code2,
  ExternalLink,
  FolderGit2,
  Globe,
  GraduationCap,
  HelpCircle,
  LayoutGrid,
  LogOut,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { PortfolioProject } from '../data/projects';
import { ARTUR_PROFILE } from '../data/profile';
import type { TardisAudioStatus } from '../audio/tardisAudio';
import type { ScenePhase } from '../types';

interface PortfolioHudProps {
  phase: ScenePhase;
  projects: PortfolioProject[];
  selectedProjectId: string | null;
  onSelectProject: (id: string) => void;
  onClearFocus: () => void;
  onTriggerOpen: () => void;
  onReplayMaterialize: () => void;
  onExitTardis: () => void;
  audioStatus: TardisAudioStatus;
  autoplayBlocked: boolean;
  libraryOpen: boolean;
  onOpenLibrary: () => void;
  onCloseLibrary: () => void;
  onToggleMute: () => void;
}

export function PortfolioHud({
  phase,
  projects,
  selectedProjectId,
  onSelectProject,
  onClearFocus,
  onTriggerOpen,
  onReplayMaterialize,
  onExitTardis,
  audioStatus,
  autoplayBlocked,
  libraryOpen,
  onOpenLibrary,
  onCloseLibrary,
  onToggleMute,
}: PortfolioHudProps) {
  const [panelOpen, setPanelOpen] = useState(true);
  const [showAudioGuide, setShowAudioGuide] = useState(false);

  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? null;

  return (
    <div className="hud-root">
      {/* Barra superior minimalista */}
      <header className="hud-topbar">
        <div className="brand-pill">
          <span className="brand-dot" data-phase={phase} />
          <div className="brand-copy">
            <span className="brand-title">ARTUR GUIMARÃES</span>
            <span className="brand-sub">
              {phase === 'interior' ? 'TARDIS CONSOLE • TWELFTH EDITION' : 'PORTFOLIO HUB'}
            </span>
          </div>
        </div>

        <div className="topbar-actions">
          {phase === 'interior' ? (
            <>
              <button
                type="button"
                className={`hud-btn ${libraryOpen ? 'active' : ''}`}
                onClick={() => (libraryOpen ? onCloseLibrary() : onOpenLibrary())}
                title="Abrir Currículo na Biblioteca da TARDIS (ou clique nas estantes de livros)"
              >
                <BookOpen size={15} />
                <span>Currículo</span>
              </button>
              <button
                type="button"
                className="hud-btn"
                onClick={() => setPanelOpen((v) => !v)}
                title="Mostrar ou ocultar painel de projetos"
              >
                <LayoutGrid size={15} />
                <span>{panelOpen ? 'Ocultar Projetos' : `Projetos (${projects.length})`}</span>
              </button>
              <button
                type="button"
                className="hud-btn"
                onClick={onExitTardis}
                title="Sair e fechar as portas da TARDIS"
              >
                <LogOut size={15} />
                <span>Sair</span>
              </button>
            </>
          ) : phase === 'ready' || phase === 'materializing' ? (
            <button
              type="button"
              className="hud-btn"
              onClick={(e) => {
                e.stopPropagation();
                onReplayMaterialize();
              }}
              title="Repetir animação de materialização"
            >
              <RotateCcw size={15} />
              <span>Rematerializar</span>
            </button>
          ) : null}

          <button
            type="button"
            className="hud-btn icon-only"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            title={audioStatus.muted ? 'Ativar áudio' : 'Silenciar áudio'}
            aria-label={audioStatus.muted ? 'Ativar áudio' : 'Silenciar áudio'}
          >
            {audioStatus.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          <button
            type="button"
            className={`hud-btn audio-badge ${audioStatus.doorCustom ? 'custom' : 'synth'}`}
            onClick={(e) => {
              e.stopPropagation();
              setShowAudioGuide(true);
            }}
            title="Status dos áudios originais da TARDIS"
          >
            <HelpCircle size={14} />
            <span>{audioStatus.doorCustom ? 'Áudio Original Ativo' : 'Áudio Synth (Substituível)'}</span>
          </button>
        </div>
      </header>

      {/* Prompts de estado no exterior e transições */}
      {phase === 'materializing' && (
        <div className="exterior-prompt materializing">
          <div className="prompt-pill">
            <Sparkles size={15} className="spin-slow" />
            <span>
              {autoplayBlocked
                ? 'Materializando... clique para liberar o som'
                : 'Materializando no espaço-tempo...'}
            </span>
          </div>
        </div>
      )}

      {phase === 'ready' && (
        <div className="exterior-prompt ready">
          <button
            type="button"
            className="enter-cta"
            onClick={(e) => {
              e.stopPropagation();
              onTriggerOpen();
            }}
          >
            <span className="cta-ring" />
            <span className="cta-text">Clique na tela para abrir a TARDIS</span>
            <ChevronRight size={17} />
          </button>
          <p className="exterior-subhint">Som ligado recomendado • Maior por dentro</p>
        </div>
      )}

      {(phase === 'opening' || phase === 'entering') && (
        <div className="exterior-prompt entering">
          <div className="prompt-pill warm">
            <span>Entrando na sala do console...</span>
          </div>
        </div>
      )}

      {(phase === 'exiting' || phase === 'closing') && (
        <div className="exterior-prompt entering">
          <div className="prompt-pill">
            <span>Saindo da TARDIS...</span>
          </div>
        </div>
      )}

      {/* ============================================================
          INTERIOR DO 12º DOCTOR: PAINEL RETRÁTIL DE PROJETOS
         ============================================================ */}
      {phase === 'interior' && (
        <>
          <aside className={`projects-drawer ${panelOpen && !libraryOpen ? 'open' : 'closed'}`}>
            <div className="drawer-header">
              <div>
                <p className="drawer-kicker">TARDIS SCANNER // PROJECTS</p>
                <h2>Meus Projetos</h2>
              </div>
              <button
                type="button"
                className="close-mini"
                onClick={() => setPanelOpen(false)}
                aria-label="Minimizar painel"
              >
                <X size={16} />
              </button>
            </div>

            <div className="projects-list">
              {projects.map((project, idx) => {
                const isSelected = selectedProjectId === project.id;
                const sameRepoLink = !project.repoUrl || project.repoUrl === project.url;
                return (
                  <article
                    key={project.id}
                    className={`project-card ${isSelected ? 'selected' : ''}`}
                    style={{ '--accent': project.accentColor } as React.CSSProperties}
                    onClick={() => onSelectProject(project.id)}
                    title={
                      isSelected
                        ? 'Clique novamente para remover o foco'
                        : 'Clique para focar no monitor 3D'
                    }
                  >
                    <div className="card-top">
                      <span className="card-index">0{idx + 1}</span>
                      <span className="card-status">{project.status}</span>
                      {isSelected && <span className="card-focus-pill">Em foco</span>}
                      <span className="card-year">{project.year}</span>
                    </div>

                    <h3 className="card-title">{project.title}</h3>
                    <p className="card-subtitle">{project.subtitle}</p>
                    <p className="card-desc">{project.description}</p>

                    <div className="card-tags">
                      {project.tags.map((tag) => (
                        <span key={tag} className="tag-chip">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="card-actions">
                      <a
                        href={project.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="project-link primary"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {sameRepoLink ? <FolderGit2 size={14} /> : <ExternalLink size={14} />}
                        <span>{sameRepoLink ? 'Ver no GitHub' : 'Abrir Projeto'}</span>
                        <ExternalLink size={13} />
                      </a>
                      {!sameRepoLink && project.repoUrl && (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="project-link secondary"
                          onClick={(e) => e.stopPropagation()}
                          title="Ver código fonte"
                        >
                          <FolderGit2 size={14} />
                          <span>GitHub</span>
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}

              {/* Atalho diegético convidando a explorar as estantes de livros (Currículo) */}
              <button
                type="button"
                className="library-shortcut-card"
                onClick={onOpenLibrary}
              >
                <BookOpen size={18} />
                <div>
                  <strong>Biblioteca da TARDIS — Currículo</strong>
                  <span>Clique aqui ou nas estantes de livros do mezanino para me conhecer</span>
                </div>
                <ChevronRight size={16} />
              </button>
            </div>
          </aside>

          {/* Barra inferior de orientação dentro do 3D */}
          <footer className="interior-footer">
            <div className="nav-hint">
              <span>Arraste 360°</span>
              <span className="sep">•</span>
              <span>Clique nos painéis para projetos</span>
              <span className="sep">•</span>
              <span>Clique nas estantes de livros para o Currículo</span>
            </div>
            {selectedProject && (
              <div className="focus-bar">
                <a
                  href={selectedProject.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="quick-launch"
                >
                  <span>Foco: {selectedProject.title}</span>
                  <ExternalLink size={14} />
                </a>
                <button
                  type="button"
                  className="clear-focus-btn"
                  onClick={onClearFocus}
                  title="Remover foco e voltar à visão geral"
                  aria-label="Remover foco"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </footer>
        </>
      )}

      {/* ============================================================
          BIBLIOTECA DA TARDIS — CURRÍCULO & SOBRE MIM (ESTANTES DO MEZANINO)
         ============================================================ */}
      {phase === 'interior' && libraryOpen && (
        <div
          className="modal-backdrop library-backdrop"
          onClick={onCloseLibrary}
        >
          <section
            className="library-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Currículo de Artur Guimarães"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="library-head">
              <div>
                <p className="drawer-kicker">TARDIS LIBRARY // CURRICULUM VITAE</p>
                <h2>{ARTUR_PROFILE.fullName}</h2>
                <p className="library-headline">{ARTUR_PROFILE.headline}</p>
              </div>
              <button
                type="button"
                className="close-mini"
                onClick={onCloseLibrary}
                aria-label="Fechar biblioteca"
              >
                <X size={17} />
              </button>
            </div>

            <div className="library-body">
              {/* Contato e status acadêmico */}
              <div className="profile-meta-row">
                <span className="meta-pill highlight">
                  <GraduationCap size={14} />
                  <span>
                    {ARTUR_PROFILE.education.status} • Engenharia de Software (UCB)
                  </span>
                </span>
                <span className="meta-pill">
                  <MapPin size={14} />
                  <span>{ARTUR_PROFILE.location}</span>
                </span>
                <a
                  href={ARTUR_PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="meta-pill link"
                >
                  <FolderGit2 size={14} />
                  <span>github.com/TuzzinGuimaraes</span>
                  <ExternalLink size={12} />
                </a>
                <a href={`mailto:${ARTUR_PROFILE.email}`} className="meta-pill link">
                  <Mail size={14} />
                  <span>{ARTUR_PROFILE.email}</span>
                </a>
                <a
                  href={`tel:${ARTUR_PROFILE.phone.replace(/[^\d+]/g, '')}`}
                  className="meta-pill link"
                >
                  <Phone size={14} />
                  <span>{ARTUR_PROFILE.phone}</span>
                </a>
              </div>

              {/* Sobre mim */}
              <div className="cv-section">
                <h3>
                  <BookOpen size={15} />
                  <span>Sobre Mim</span>
                </h3>
                <p className="cv-summary">{ARTUR_PROFILE.summary}</p>
                <div className="interest-chips">
                  {ARTUR_PROFILE.areasOfInterest.map((area) => (
                    <span key={area} className="interest-chip">
                      {area}
                    </span>
                  ))}
                </div>
              </div>

              {/* Experiência Profissional */}
              <div className="cv-section">
                <h3>
                  <Briefcase size={15} />
                  <span>Experiência Profissional</span>
                </h3>
                {ARTUR_PROFILE.experience.map((exp) => (
                  <div key={exp.company} className="exp-card">
                    <div className="exp-header">
                      <strong>{exp.company}</strong>
                      <span className="exp-period">{exp.period}</span>
                    </div>
                    <div className="exp-timeline">
                      {exp.progression.map((m) => (
                        <span key={m.role} className="milestone-pill">
                          <strong>{m.role}</strong>
                          <small>{m.period}</small>
                        </span>
                      ))}
                    </div>
                    <ul className="exp-list">
                      {exp.highlights.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Formação Acadêmica */}
              <div className="cv-section">
                <h3>
                  <GraduationCap size={15} />
                  <span>Formação Acadêmica</span>
                </h3>
                <div className="edu-card">
                  <div>
                    <strong>{ARTUR_PROFILE.education.degree}</strong>
                    <p>
                      {ARTUR_PROFILE.education.institution} — {ARTUR_PROFILE.education.location}
                    </p>
                  </div>
                  <span className="edu-badge">{ARTUR_PROFILE.education.graduationDate}</span>
                </div>
              </div>

              {/* Stack Técnica */}
              <div className="cv-section">
                <h3>
                  <Code2 size={15} />
                  <span>Stack Técnica & Engenharia</span>
                </h3>
                <div className="skills-grid">
                  {ARTUR_PROFILE.skills.map((group) => (
                    <div key={group.category} className="skill-group-card">
                      <h4>{group.category}</h4>
                      <div className="card-tags">
                        {group.items.map((skill) => (
                          <span key={skill} className="tag-chip">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Idiomas & Certificações */}
              <div className="cv-two-col">
                <div className="cv-section">
                  <h3>
                    <Globe size={15} />
                    <span>Idiomas</span>
                  </h3>
                  <ul className="compact-list">
                    {ARTUR_PROFILE.languages.map((lang) => (
                      <li key={lang.name}>
                        <strong>{lang.name}</strong>
                        <span>{lang.level}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="cv-section">
                  <h3>
                    <Award size={15} />
                    <span>Certificações & Cursos</span>
                  </h3>
                  <ul className="compact-list">
                    {ARTUR_PROFILE.certificates.map((cert) => (
                      <li key={`${cert.title}-${cert.institution}`}>
                        <strong>{cert.title}</strong>
                        <span>{cert.institution}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Modal de status dos áudios */}
      {showAudioGuide && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            e.stopPropagation();
            setShowAudioGuide(false);
          }}
        >
          <div className="audio-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Áudios Originais da TARDIS</h3>
              <button
                type="button"
                className="close-mini"
                onClick={() => setShowAudioGuide(false)}
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </div>
            <p>
              Arquivos ativos em <code>public/audio/</code>:
            </p>
            <ul className="audio-checklist">
              <li className={audioStatus.doorCustom ? 'ok' : ''}>
                <code>tardis-door-open.mp3</code> — Porta abrindo{' '}
                <strong>({audioStatus.doorCustom ? 'Original' : 'Synth'})</strong>
              </li>
              <li className={audioStatus.doorCloseCustom ? 'ok' : ''}>
                <code>tardis-door-close.mp3</code> — Porta fechando ao sair{' '}
                <strong>({audioStatus.doorCloseCustom ? 'Original' : 'Synth'})</strong>
              </li>
              <li className={audioStatus.materializeCustom ? 'ok' : ''}>
                <code>tardis-materialize.mp3</code> — Materialização{' '}
                <strong>({audioStatus.materializeCustom ? 'Original' : 'Synth'})</strong>
              </li>
              <li className={audioStatus.humCustom ? 'ok' : ''}>
                <code>tardis-hum.mp3</code> — Loop interno{' '}
                <strong>({audioStatus.humCustom ? 'Original' : 'Synth'})</strong>
              </li>
            </ul>
            <p className="modal-note">
              Formatos aceitos: <code>.mp3</code>, <code>.wav</code> ou <code>.ogg</code>.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
