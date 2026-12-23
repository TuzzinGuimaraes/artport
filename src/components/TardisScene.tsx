import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { TardisExterior } from './TardisExterior';
import { CapaldiConsoleRoom } from './CapaldiConsoleRoom';
import { LivingSpaceBackdrop } from './LivingSpaceBackdrop';
import type { PortfolioProject } from '../data/projects';
import type { ScenePhase } from '../types';

interface TardisSceneProps {
  phase: ScenePhase;
  materializeProgress: number;
  doorProgress: number;
  enterProgress: number;
  exitProgress: number;
  interiorDoorProgress: number;
  portalBlend: number;
  onTriggerOpen: () => void;
  onExitTardis: () => void;
  projects: PortfolioProject[];
  selectedProjectId: string | null;
  onSelectProject: (id: string) => void;
  libraryOpen: boolean;
  onOpenLibrary: () => void;
}

/**
 * Alinhamento exato entre exterior e interior:
 * - Patamar de entrada com 2 degraus (local y = +0.36) = mundo y = 0.00 (mesmo nível da porta externa!).
 * - Parede da sala (local z = +8.5) = mundo z = -0.30 (atrás do portal em z = -0.02!).
 * - Console central (local [0, 0, 0]) = mundo [0, -0.36, -8.8].
 */
const ROOM_CENTER = new THREE.Vector3(0, -0.36, -8.8);
const INTERIOR_TARGET = new THREE.Vector3(0, 1.59, -8.8);
const OVERVIEW_CAM_POS = new THREE.Vector3(0, 2.02, -3.75);

// Pontos da saída: frente aos 2 degraus -> subindo os 2 degraus -> porta azul dentro da moldura Gallifreyan
const STAIR_FOOT_POS = new THREE.Vector3(0, 1.42, -4.5);
const DOOR_THRESHOLD_POS = new THREE.Vector3(0, 1.56, -0.88);
const DOOR_LOOK_TARGET = new THREE.Vector3(0, 1.56, 0.7);

function CameraRig({
  phase,
  doorProgress,
  enterProgress,
  exitProgress,
  projects,
  selectedProjectId,
  libraryOpen,
}: {
  phase: ScenePhase;
  doorProgress: number;
  enterProgress: number;
  exitProgress: number;
  projects: PortfolioProject[];
  selectedProjectId: string | null;
  libraryOpen: boolean;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const focusGoalPos = useRef<THREE.Vector3 | null>(null);
  const focusGoalTarget = useRef<THREE.Vector3 | null>(null);
  const userDragging = useRef(false);
  const prevSelectedRef = useRef<string | null>(null);
  const prevLibraryRef = useRef<boolean>(false);

  const exitStartPos = useRef(new THREE.Vector3().copy(OVERVIEW_CAM_POS));
  const exitStartLook = useRef(new THREE.Vector3().copy(INTERIOR_TARGET));

  // Foco ao selecionar ou desmarcar projeto
  useEffect(() => {
    if (phase !== 'interior') {
      prevSelectedRef.current = selectedProjectId;
      return;
    }

    if (selectedProjectId) {
      const idx = projects.findIndex((p) => p.id === selectedProjectId);
      if (idx >= 0) {
        const panelIdx = idx % 6;
        const angle = (panelIdx / 6) * Math.PI * 2;
        const camR = 4.55;

        focusGoalPos.current = new THREE.Vector3(
          ROOM_CENTER.x + Math.sin(angle) * camR,
          ROOM_CENTER.y + 2.55,
          ROOM_CENTER.z + Math.cos(angle) * camR
        );
        focusGoalTarget.current = new THREE.Vector3(
          ROOM_CENTER.x + Math.sin(angle) * 1.15,
          ROOM_CENTER.y + 1.75,
          ROOM_CENTER.z + Math.cos(angle) * 1.15
        );
      }
    } else if (prevSelectedRef.current !== null) {
      focusGoalPos.current = OVERVIEW_CAM_POS.clone();
      focusGoalTarget.current = INTERIOR_TARGET.clone();
    }

    prevSelectedRef.current = selectedProjectId;
  }, [phase, selectedProjectId, projects]);

  // Foco suave olhando para as estantes de livros do mezanino quando a Biblioteca (Currículo) abre
  useEffect(() => {
    if (phase !== 'interior') {
      prevLibraryRef.current = libraryOpen;
      return;
    }

    if (libraryOpen) {
      focusGoalPos.current = new THREE.Vector3(
        ROOM_CENTER.x,
        ROOM_CENTER.y + 3.05,
        ROOM_CENTER.z + 2.4
      );
      focusGoalTarget.current = new THREE.Vector3(
        ROOM_CENTER.x,
        ROOM_CENTER.y + 3.15,
        ROOM_CENTER.z - 7.8
      );
    } else if (prevLibraryRef.current && !selectedProjectId) {
      focusGoalPos.current = OVERVIEW_CAM_POS.clone();
      focusGoalTarget.current = INTERIOR_TARGET.clone();
    }

    prevLibraryRef.current = libraryOpen;
  }, [phase, libraryOpen, selectedProjectId]);

  useEffect(() => {
    if (phase === 'interior') {
      camera.position.copy(OVERVIEW_CAM_POS);
      camera.lookAt(INTERIOR_TARGET);
      focusGoalPos.current = null;
      focusGoalTarget.current = null;
      if (controlsRef.current) {
        controlsRef.current.target.copy(INTERIOR_TARGET);
        controlsRef.current.update();
      }
    } else if (phase === 'materializing') {
      camera.position.set(0, 1.88, 5.45);
      camera.lookAt(0, 1.7, 0);
      focusGoalPos.current = null;
      focusGoalTarget.current = null;
    } else if (phase === 'exiting') {
      exitStartPos.current.copy(camera.position);
      if (controlsRef.current) {
        exitStartLook.current.copy(controlsRef.current.target);
      } else {
        exitStartLook.current.copy(INTERIOR_TARGET);
      }
      focusGoalPos.current = null;
      focusGoalTarget.current = null;
    } else if (phase === 'closing') {
      camera.position.set(0, 1.78, 2.75);
      camera.lookAt(0, 1.68, 0);
    }
  }, [phase, camera]);

  const tempVec = useMemo(() => new THREE.Vector3(), []);
  const lookVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    if (phase === 'materializing' || phase === 'ready') {
      const mx = state.pointer.x * 0.36;
      const my = state.pointer.y * 0.18;
      tempVec.set(mx, 1.88 + my, 5.45);
      camera.position.lerp(tempVec, dt * 3.0);
      lookVec.set(0, 1.7, 0);
      camera.lookAt(lookVec);
      return;
    }

    if (phase === 'opening') {
      // Aproxima suavemente da porta aberta olhando de cima para dentro do console room
      const e = THREE.MathUtils.smoothstep(doorProgress, 0, 1);
      camera.position.set(
        THREE.MathUtils.lerp(camera.position.x, 0, dt * 6),
        THREE.MathUtils.lerp(1.88, 1.72, e),
        THREE.MathUtils.lerp(5.45, 2.45, e)
      );
      lookVec.set(
        0,
        THREE.MathUtils.lerp(1.7, INTERIOR_TARGET.y + 0.45, e),
        THREE.MathUtils.lerp(0, ROOM_CENTER.z, e)
      );
      camera.lookAt(lookVec);
      return;
    }

    if (phase === 'entering') {
      // Atravessa a moldura Gallifreyan da porta, desce os 2 degraus e chega à visão ampla da sala
      const e = THREE.MathUtils.smoothstep(enterProgress, 0, 1);
      const z = THREE.MathUtils.lerp(2.45, OVERVIEW_CAM_POS.z, e);
      const y = THREE.MathUtils.lerp(1.72, OVERVIEW_CAM_POS.y, THREE.MathUtils.smoothstep(enterProgress, 0.3, 1.0));

      camera.position.set(0, y, z);
      lookVec.set(
        0,
        THREE.MathUtils.lerp(INTERIOR_TARGET.y + 0.15, INTERIOR_TARGET.y, e),
        ROOM_CENTER.z
      );
      camera.lookAt(lookVec);
      return;
    }

    if (phase === 'exiting') {
      // 0.0 -> 0.38: gira de frente para a moldura Gallifreyan da porta e os 2 degraus
      // 0.38 -> 1.0: sobe os 2 degraus de frente e atravessa a porta azul aberta rumo ao espaço!
      if (exitProgress <= 0.38) {
        const t = THREE.MathUtils.smoothstep(exitProgress / 0.38, 0, 1);
        camera.position.lerpVectors(exitStartPos.current, STAIR_FOOT_POS, t);
        lookVec.lerpVectors(exitStartLook.current, DOOR_LOOK_TARGET, t);
        camera.lookAt(lookVec);
      } else {
        const t = THREE.MathUtils.smoothstep((exitProgress - 0.38) / 0.62, 0, 1);
        camera.position.lerpVectors(STAIR_FOOT_POS, DOOR_THRESHOLD_POS, t);
        camera.position.y += Math.sin(t * Math.PI * 2) * 0.03;
        camera.lookAt(DOOR_LOOK_TARGET);
      }
      return;
    }

    if (phase === 'closing') {
      const closedAmt = 1 - THREE.MathUtils.smoothstep(doorProgress, 0, 1);
      camera.position.set(
        0,
        THREE.MathUtils.lerp(1.78, 1.88, closedAmt),
        THREE.MathUtils.lerp(2.75, 5.45, closedAmt)
      );
      lookVec.set(0, THREE.MathUtils.lerp(1.68, 1.7, closedAmt), 0);
      camera.lookAt(lookVec);
      return;
    }

    // phase === 'interior': OrbitControls 360° livres; glide suave ao focar projeto
    if (phase === 'interior' && controlsRef.current && !userDragging.current) {
      if (focusGoalPos.current && focusGoalTarget.current) {
        camera.position.lerp(focusGoalPos.current, dt * 4.2);
        controlsRef.current.target.lerp(focusGoalTarget.current, dt * 4.8);
        controlsRef.current.update();

        if (
          camera.position.distanceTo(focusGoalPos.current) < 0.08 &&
          controlsRef.current.target.distanceTo(focusGoalTarget.current) < 0.06
        ) {
          focusGoalPos.current = null;
          focusGoalTarget.current = null;
        }
      }
    }
  });

  if (phase !== 'interior') return null;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      rotateSpeed={0.85}
      zoomSpeed={0.85}
      minDistance={2.6}
      maxDistance={6.6}
      minPolarAngle={0.2}
      maxPolarAngle={Math.PI * 0.65}
      onStart={() => {
        userDragging.current = true;
        focusGoalPos.current = null;
        focusGoalTarget.current = null;
      }}
      onEnd={() => {
        userDragging.current = false;
      }}
    />
  );
}

function ExteriorEnvironment() {
  return (
    <group>
      <color attach="background" args={['#02040a']} />

      <ambientLight intensity={0.36} color="#8ab4f8" />
      <directionalLight position={[5, 7, 5.5]} intensity={1.85} color="#dbeaff" castShadow />
      <directionalLight position={[-5.5, 3.5, -4]} intensity={1.15} color="#4d8dff" />
      <directionalLight position={[0, -4, 3]} intensity={0.45} color="#284c82" />

      <Suspense fallback={null}>
        <LivingSpaceBackdrop />
      </Suspense>
    </group>
  );
}

export function TardisScene({
  phase,
  materializeProgress,
  doorProgress,
  enterProgress,
  exitProgress,
  interiorDoorProgress,
  portalBlend,
  onTriggerOpen,
  onExitTardis,
  projects,
  selectedProjectId,
  onSelectProject,
  libraryOpen,
  onOpenLibrary,
}: TardisSceneProps) {
  // Assim que o portal atinge blend=1 (câmera passou o batente), já troca para a cena real com Bloom/Vignette
  const showInteriorDirect =
    phase === 'interior' || phase === 'exiting' || (phase === 'entering' && portalBlend >= 0.995);
  const hideDoorBehindEntry = phase === 'entering' && enterProgress < 0.55;

  return (
    <div
      className="canvas-wrapper"
      onClick={() => {
        if (phase === 'ready') {
          onTriggerOpen();
        }
      }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 1.88, 5.45], fov: 46, near: 0.1, far: 80 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}
      >
        <CameraRig
          phase={phase}
          doorProgress={doorProgress}
          enterProgress={enterProgress}
          exitProgress={exitProgress}
          projects={projects}
          selectedProjectId={selectedProjectId}
          libraryOpen={libraryOpen}
        />

        {!showInteriorDirect ? (
          <>
            <ExteriorEnvironment />
            <TardisExterior
              phase={phase}
              doorProgress={doorProgress}
              portalBlend={portalBlend}
              materializeProgress={materializeProgress}
              onClickTardis={onTriggerOpen}
              projects={projects}
              selectedProjectId={selectedProjectId}
              onSelectProject={onSelectProject}
            />
          </>
        ) : (
          <Suspense fallback={null}>
            <CapaldiConsoleRoom
              position={[ROOM_CENTER.x, ROOM_CENTER.y, ROOM_CENTER.z]}
              projects={projects}
              selectedProjectId={selectedProjectId}
              onSelectProject={onSelectProject}
              interactive={phase === 'interior'}
              hideEntranceDoor={hideDoorBehindEntry}
              interiorDoorProgress={interiorDoorProgress}
              onClickInteriorDoor={onExitTardis}
              libraryOpen={libraryOpen}
              onOpenLibrary={onOpenLibrary}
            />
          </Suspense>
        )}

        <EffectComposer multisampling={4}>
          <Bloom
            mipmapBlur
            luminanceThreshold={1.02}
            intensity={showInteriorDirect ? 0.62 : 0.78}
            radius={0.6}
          />
          <Vignette eskil={false} offset={0.25} darkness={showInteriorDirect ? 0.38 : 0.55} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
