import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { PORTFOLIO_PROJECTS } from './data/projects';
import { tardisAudio, type TardisAudioStatus } from './audio/tardisAudio';
import { TardisScene } from './components/TardisScene';
import { PortfolioHud } from './components/PortfolioHud';
import type { ScenePhase } from './types';

export function App() {
  const [phase, setPhase] = useState<ScenePhase>('materializing');
  const [materializeProgress, setMaterializeProgress] = useState(0);
  const [doorProgress, setDoorProgress] = useState(0);
  const [enterProgress, setEnterProgress] = useState(0);
  const [exitProgress, setExitProgress] = useState(0);
  const [interiorDoorProgress, setInteriorDoorProgress] = useState(0);
  const [portalBlend, setPortalBlend] = useState(0);
  const [thresholdVeil, setThresholdVeil] = useState(0);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [audioStatus, setAudioStatus] = useState<TardisAudioStatus>(() => tardisAudio.getStatus());
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const matStartTimeRef = useRef<number>(0);
  const phaseRef = useRef<ScenePhase>('materializing');
  phaseRef.current = phase;

  useEffect(() => {
    const unsub = tardisAudio.subscribe(setAudioStatus);
    void tardisAudio.preload();
    return () => {
      unsub();
      tardisAudio.stopInteriorHum();
    };
  }, []);

  const handleToggleProject = useCallback((id: string) => {
    setLibraryOpen(false);
    setSelectedProjectId((prev) => (prev === id ? null : id));
  }, []);

  const handleClearFocus = useCallback(() => {
    setSelectedProjectId(null);
  }, []);

  const handleOpenLibrary = useCallback(() => {
    setSelectedProjectId(null);
    setLibraryOpen(true);
  }, []);

  const handleCloseLibrary = useCallback(() => {
    setLibraryOpen(false);
  }, []);

  useEffect(() => {
    if (!libraryOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLibraryOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [libraryOpen]);

  const runMaterialization = useCallback((withSound = true) => {
    timelineRef.current?.kill();
    tardisAudio.stopInteriorHum();
    tardisAudio.stopMaterialize();

    setPhase('materializing');
    setSelectedProjectId(null);
    setLibraryOpen(false);
    setDoorProgress(0);
    setEnterProgress(0);
    setExitProgress(0);
    setInteriorDoorProgress(0);
    setPortalBlend(0);
    setThresholdVeil(0);
    setMaterializeProgress(0);
    setAutoplayBlocked(false);

    matStartTimeRef.current = performance.now();

    if (withSound) {
      void tardisAudio.playMaterialize(0).then((played) => {
        if (!played && phaseRef.current === 'materializing') {
          setAutoplayBlocked(true);
        }
      });
    }

    const proxy = { t: 0 };
    const tl = gsap.timeline();
    tl.to(proxy, {
      t: 1,
      duration: 4.5,
      ease: 'power1.inOut',
      onUpdate: () => setMaterializeProgress(proxy.t),
      onComplete: () => {
        setMaterializeProgress(1);
        setAutoplayBlocked(false);
        setPhase('ready');
      },
    });
    timelineRef.current = tl;
  }, []);

  useEffect(() => {
    runMaterialization(true);
    return () => {
      timelineRef.current?.kill();
      tardisAudio.stopMaterialize();
    };
  }, [runMaterialization]);

  // Se o navegador bloqueou autoplay na primeira visita fria, o 1º gesto desbloqueia e sincroniza o áudio
  useEffect(() => {
    if (!autoplayBlocked || phase !== 'materializing') return;

    const unlockAndPlay = () => {
      const elapsedSec = (performance.now() - matStartTimeRef.current) / 1000;
      setAutoplayBlocked(false);
      if (phaseRef.current === 'materializing' && elapsedSec < 4.2) {
        void tardisAudio.playMaterialize(elapsedSec);
      }
    };

    window.addEventListener('pointerdown', unlockAndPlay, { once: true });
    window.addEventListener('keydown', unlockAndPlay, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAndPlay);
      window.removeEventListener('keydown', unlockAndPlay);
    };
  }, [autoplayBlocked, phase]);

  // Entrada: portas abrem com áudio tardis-door-open -> câmera desliza limpa para dentro do console (ZERO flash)
  const handleTriggerOpen = useCallback(() => {
    if (phase !== 'ready') return;

    timelineRef.current?.kill();
    setPhase('opening');
    setSelectedProjectId(null);
    setInteriorDoorProgress(0);
    setThresholdVeil(0);

    void tardisAudio.playDoorOpen();

    const stateProxy = { door: 0, enter: 0 };
    const tl = gsap.timeline();

    // 1. Portas externas abrem para dentro (1.5s)
    tl.to(stateProxy, {
      door: 1,
      duration: 1.5,
      ease: 'power2.inOut',
      onUpdate: () => setDoorProgress(stateProxy.door),
    });

    // 2. Câmera atravessa a porta no andar superior e desce a escada até o console;
    //    portalBlend completa em enter = 0.28 (ANTES da câmera cruzar z = 0!)
    tl.add(() => {
      setPhase('entering');
      void tardisAudio.startInteriorHum();
    }, '-=0.12');

    tl.to(stateProxy, {
      enter: 1,
      duration: 2.05,
      ease: 'power2.inOut',
      onUpdate: () => {
        setEnterProgress(stateProxy.enter);
        const mappedBlend = Math.min(1, Math.max(0, (stateProxy.enter - 0.04) / 0.24));
        setPortalBlend(mappedBlend);
      },
      onComplete: () => {
        setEnterProgress(1);
        setPortalBlend(1);
        setInteriorDoorProgress(0);
        setPhase('interior');
      },
    });

    timelineRef.current = tl;
  }, [phase]);

  // Saída cinematográfica: gira de frente para a porta interna, sobe a escada, sai pelo espaço e fecha a porta com tardis-door-close!
  const handleExitTardis = useCallback(() => {
    if (phase !== 'interior') return;

    timelineRef.current?.kill();
    tardisAudio.stopInteriorHum();
    setSelectedProjectId(null);
    setLibraryOpen(false);

    setExitProgress(0);
    setInteriorDoorProgress(0);
    setThresholdVeil(0);
    setPhase('exiting');

    // Som sutil de abrir a porta por dentro antes de subir a escada
    void tardisAudio.playDoorOpen();

    const stateProxy = { exit: 0, innerDoor: 0, veil: 0, outerDoor: 1 };
    const tl = gsap.timeline();

    // 1. Portas internas abrem para dentro revelando o espaço lá fora
    tl.to(
      stateProxy,
      {
        innerDoor: 1,
        duration: 1.05,
        ease: 'power2.inOut',
        onUpdate: () => setInteriorDoorProgress(stateProxy.innerDoor),
      },
      0
    );

    // 2. Câmera gira de frente para a escada e sobe os degraus atravessando a porta aberta
    tl.to(
      stateProxy,
      {
        exit: 1,
        duration: 2.05,
        ease: 'power2.inOut',
        onUpdate: () => setExitProgress(stateProxy.exit),
      },
      0
    );

    // 3. Suave véu estelar de 0.28s exatamente ao cruzar o batente da porta para o espaço exterior
    tl.to(
      stateProxy,
      {
        veil: 1,
        duration: 0.28,
        ease: 'power1.in',
        onUpdate: () => setThresholdVeil(stateProxy.veil),
      },
      1.78
    );

    // 4. Troca para o exterior (já com as portas abertas) e inicia o fechamento + áudio tardis-door-close
    tl.add(() => {
      setMaterializeProgress(1);
      setDoorProgress(1);
      setPortalBlend(0);
      setEnterProgress(0);
      setPhase('closing');
      void tardisAudio.playDoorClose();
    });

    tl.to(stateProxy, {
      veil: 0,
      duration: 0.32,
      ease: 'power1.out',
      onUpdate: () => setThresholdVeil(stateProxy.veil),
    });

    tl.to(
      stateProxy,
      {
        outerDoor: 0,
        duration: 1.75,
        ease: 'power2.inOut',
        onUpdate: () => setDoorProgress(stateProxy.outerDoor),
        onComplete: () => {
          setDoorProgress(0);
          setExitProgress(0);
          setInteriorDoorProgress(0);
          setThresholdVeil(0);
          setPhase('ready');
        },
      },
      '-=0.22'
    );

    timelineRef.current = tl;
  }, [phase]);

  const handleReplayMaterialize = useCallback(() => {
    runMaterialization(true);
  }, [runMaterialization]);

  const handleToggleMute = useCallback(() => {
    tardisAudio.toggleMute();
  }, []);

  return (
    <main className="app-shell">
      <TardisScene
        phase={phase}
        materializeProgress={materializeProgress}
        doorProgress={doorProgress}
        enterProgress={enterProgress}
        exitProgress={exitProgress}
        interiorDoorProgress={interiorDoorProgress}
        portalBlend={portalBlend}
        onTriggerOpen={handleTriggerOpen}
        onExitTardis={handleExitTardis}
        projects={PORTFOLIO_PROJECTS}
        selectedProjectId={selectedProjectId}
        onSelectProject={handleToggleProject}
        libraryOpen={libraryOpen}
        onOpenLibrary={handleOpenLibrary}
      />

      {/* Transição ultrassutil ao cruzar o batente da porta na saída */}
      {thresholdVeil > 0.005 && (
        <div className="threshold-veil" style={{ opacity: thresholdVeil }} />
      )}

      <PortfolioHud
        phase={phase}
        projects={PORTFOLIO_PROJECTS}
        selectedProjectId={selectedProjectId}
        onSelectProject={handleToggleProject}
        onClearFocus={handleClearFocus}
        onTriggerOpen={handleTriggerOpen}
        onReplayMaterialize={handleReplayMaterialize}
        onExitTardis={handleExitTardis}
        audioStatus={audioStatus}
        autoplayBlocked={autoplayBlocked}
        libraryOpen={libraryOpen}
        onOpenLibrary={handleOpenLibrary}
        onCloseLibrary={handleCloseLibrary}
        onToggleMute={handleToggleMute}
      />
    </main>
  );
}

export default App;
