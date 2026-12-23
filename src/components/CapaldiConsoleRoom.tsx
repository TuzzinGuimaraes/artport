import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import {
  createBookshelfTexture,
  createChalkboardTexture,
  createCogwheelWellTexture,
  createDeckGrateTexture,
  createDoorFrameGallifreyTexture,
  createLibraryPlaqueTexture,
  createLowerSublevelFloorTexture,
  createMainConsoleFloorTexture,
  createOvalScannerTexture,
  createRainbowKeyboardTexture,
  createReversedTransomTexture,
  createRoundelWallTexture,
  createSideConsoleTopTexture,
  createTelepathicCircuitsTexture,
  createUpperGalleryWallTexture,
  createWhirligigDrumTexture,
} from '../textures/proceduralTextures';
import type { PortfolioProject } from '../data/projects';

interface CapaldiConsoleRoomProps {
  position?: [number, number, number];
  projects: PortfolioProject[];
  selectedProjectId: string | null;
  onSelectProject: (id: string) => void;
  interactive: boolean;
  hideEntranceDoor?: boolean;
  interiorDoorProgress?: number; // 0 = fechada, 1 = aberta para sair
  onClickInteriorDoor?: () => void;
  libraryOpen?: boolean;
  onOpenLibrary?: () => void;
}

/*
 * Convenção angular da sala: φ = 0 aponta para a porta (+Z); x = sin φ, z = cos φ.
 */
const TAU = Math.PI * 2;
const UP_STAIR_PHI = THREE.MathUtils.degToRad(62); // escadas que sobem ao mezanino (±)
const DOWN_STAIR_PHI = THREE.MathUtils.degToRad(82); // escadas que descem ao subnível (±)

type AngularGap = [center: number, halfWidth: number];

/** Complemento de uma lista de vãos: devolve arcos abertos [início, comprimento] em [0, 2π). */
function openArcs(gaps: AngularGap[]): Array<[number, number]> {
  const blocked: Array<[number, number]> = [];
  for (const [c, h] of gaps) {
    const a = (((c - h) % TAU) + TAU) % TAU;
    const b = a + 2 * h;
    if (b > TAU) blocked.push([a, TAU], [0, b - TAU]);
    else blocked.push([a, b]);
  }
  blocked.sort((p, q) => p[0] - q[0]);
  const open: Array<[number, number]> = [];
  let cur = 0;
  for (const [a, b] of blocked) {
    if (a > cur) open.push([cur, a - cur]);
    cur = Math.max(cur, b);
  }
  if (cur < TAU) open.push([cur, TAU - cur]);
  // Junta o último arco ao primeiro quando ambos tocam 0/2π
  if (open.length > 1 && open[0][0] === 0) {
    const last = open[open.length - 1];
    if (Math.abs(last[0] + last[1] - TAU) < 1e-9) {
      open.pop();
      open[0] = [last[0], last[1] + open[0][1]];
    }
  }
  return open;
}

function isInGap(phi: number, gaps: AngularGap[]): boolean {
  return gaps.some(([c, h]) => {
    const d = Math.abs(((phi - c + Math.PI) % TAU + TAU) % TAU - Math.PI);
    return d < h;
  });
}

/** Arco de toro horizontal cobrindo φ ∈ [phiStart, phiStart + phiLength] na altura y. */
function ArcTorus({
  radius,
  tube,
  y,
  phiStart,
  phiLength,
  children,
}: {
  radius: number;
  tube: number;
  y: number;
  phiStart: number;
  phiLength: number;
  children: React.ReactNode;
}) {
  return (
    <group position={[0, y, 0]} rotation={[0, phiStart + phiLength - Math.PI / 2, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, tube, 8, Math.max(6, Math.ceil(phiLength * 14)), phiLength]} />
        {children}
      </mesh>
    </group>
  );
}

/**
 * Textura do monitor único da TARDIS (standby galáxia azul ou projeto ativo).
 */
function createSingleMonitorTexture(
  project: PortfolioProject | null,
  index: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  if (!project) {
    const bg = ctx.createLinearGradient(0, 0, 768, 480);
    bg.addColorStop(0, '#09182e');
    bg.addColorStop(0.5, '#102b4f');
    bg.addColorStop(1, '#071224');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 768, 480);

    const g = ctx.createRadialGradient(384, 215, 10, 384, 215, 190);
    g.addColorStop(0, 'rgba(215, 248, 255, 0.96)');
    g.addColorStop(0.32, 'rgba(68, 175, 255, 0.74)');
    g.addColorStop(0.7, 'rgba(24, 92, 185, 0.25)');
    g.addColorStop(1, 'rgba(8, 22, 46, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 768, 480);

    ctx.strokeStyle = 'rgba(130, 210, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(384, 215, 122, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(384, 215, 76, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fe2ff';
    ctx.font = '700 22px "Orbitron", monospace';
    ctx.fillText('TARDIS TYPE-40 // CONSOLE SCANNER', 384, 52);

    ctx.fillStyle = '#fff5e4';
    ctx.font = '700 34px "Oswald", sans-serif';
    ctx.fillText('ARTUR GUIMARAES PORTFOLIO HUB', 384, 412);

    ctx.fillStyle = '#a4d4ff';
    ctx.font = '500 19px "Inter", sans-serif';
    ctx.fillText('Selecione um projeto ao lado ou clique em um painel do console', 384, 446);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 768, 480);
    bg.addColorStop(0, '#1a1410');
    bg.addColorStop(1, '#0d1a26');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 768, 480);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    for (let y = 0; y < 480; y += 6) {
      ctx.fillRect(0, y, 768, 2);
    }

    ctx.strokeStyle = project.accentColor;
    ctx.lineWidth = 7;
    ctx.strokeRect(16, 16, 736, 448);

    ctx.strokeStyle = `${project.accentColor}77`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(675, 88, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(690, 76, 18, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = project.accentColor;
    ctx.font = '700 24px "Orbitron", monospace';
    ctx.fillText(`PANEL 0${index + 1} // ${project.status.toUpperCase()}`, 46, 74);

    ctx.fillStyle = '#fff9ee';
    ctx.font = '700 48px "Inter", sans-serif';
    ctx.fillText(project.title, 46, 146);

    ctx.fillStyle = '#bccad8';
    ctx.font = '500 26px "Inter", sans-serif';
    ctx.fillText(project.subtitle, 46, 190);

    ctx.fillStyle = '#e5ecf4';
    ctx.font = '400 24px "Inter", sans-serif';
    const words = project.description.split(' ');
    let line = '';
    let y = 250;
    let lineCount = 0;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 668 && lineCount < 3) {
        ctx.fillText(line, 46, y);
        line = w;
        y += 34;
        lineCount++;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 46, y);

    let tx = 46;
    ctx.font = '600 20px "Inter", sans-serif';
    project.tags.slice(0, 4).forEach((tag) => {
      const w = ctx.measureText(tag).width + 26;
      ctx.fillStyle = 'rgba(255, 174, 76, 0.18)';
      ctx.fillRect(tx, 394, w, 38);
      ctx.strokeStyle = `${project.accentColor}aa`;
      ctx.lineWidth = 2;
      ctx.strokeRect(tx, 394, w, 38);
      ctx.fillStyle = '#ffe5bc';
      ctx.fillText(tag, tx + 13, 420);
      tx += w + 14;
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function lerpAngle(current: number, target: number, factor: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
}

/**
 * Monitor único articulado girando ao redor da coluna central conforme o projeto selecionado.
 */
function SingleSwingingMonitor({
  project,
  projectIndex,
  targetAngle,
  interactive,
  onClickMonitor,
}: {
  project: PortfolioProject | null;
  projectIndex: number;
  targetAngle: number;
  interactive: boolean;
  onClickMonitor: () => void;
}) {
  const pivotRef = useRef<THREE.Group>(null);
  const currentAngleRef = useRef(0);
  const [hovered, setHovered] = useState(false);

  const screenTex = useMemo(
    () => createSingleMonitorTexture(project, projectIndex),
    [project, projectIndex]
  );

  useEffect(() => {
    return () => screenTex.dispose();
  }, [screenTex]);

  useEffect(() => {
    if (!interactive) return;
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered, interactive]);

  useFrame((_, delta) => {
    if (!pivotRef.current) return;
    currentAngleRef.current = lerpAngle(currentAngleRef.current, targetAngle, Math.min(1, delta * 5.2));
    pivotRef.current.rotation.y = currentAngleRef.current;
  });

  return (
    <group ref={pivotRef} position={[0, 1.38, 0]}>
      <mesh position={[0, 0.12, 0.98]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.036, 0.036, 0.62, 12]} />
        <meshStandardMaterial color="#dce2ea" metalness={0.92} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.42, 1.27]}>
        <cylinderGeometry args={[0.036, 0.036, 0.62, 12]} />
        <meshStandardMaterial color="#dce2ea" metalness={0.92} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.12, 1.27]}>
        <sphereGeometry args={[0.048, 12, 12]} />
        <meshStandardMaterial color="#dce2ea" metalness={0.92} roughness={0.2} />
      </mesh>

      <group
        position={[0, 0.84, 1.35]}
        rotation={[-0.12, 0, 0]}
        onClick={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          onClickMonitor();
        }}
        onPointerOver={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        <mesh>
          <boxGeometry args={[1.38, 0.88, 0.09]} />
          <meshStandardMaterial
            color={project ? '#c4cbd4' : '#adb5bf'}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0, 0, 0.048]}>
          <boxGeometry args={[1.32, 0.82, 0.02]} />
          <meshStandardMaterial color="#2a2e36" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.062]}>
          <planeGeometry args={[1.24, 0.76]} />
          <meshStandardMaterial
            map={screenTex}
            emissiveMap={screenTex}
            emissive={project ? '#ffe6c4' : '#8fd2ff'}
            emissiveIntensity={hovered ? 1.15 : 0.95}
            roughness={0.18}
          />
        </mesh>
        {[-0.75, 0.75].map((hx, i) => (
          <group key={i} position={[hx, 0, -0.01]}>
            <mesh>
              <boxGeometry args={[0.032, 0.48, 0.032]} />
              <meshStandardMaterial color="#dce2ea" metalness={0.92} roughness={0.18} />
            </mesh>
            <mesh position={[hx > 0 ? -0.04 : 0.04, 0.22, 0]}>
              <boxGeometry args={[0.09, 0.03, 0.03]} />
              <meshStandardMaterial color="#dce2ea" metalness={0.92} roughness={0.18} />
            </mesh>
            <mesh position={[hx > 0 ? -0.04 : 0.04, -0.22, 0]}>
              <boxGeometry args={[0.09, 0.03, 0.03]} />
              <meshStandardMaterial color="#dce2ea" metalness={0.92} roughness={0.18} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * 6 painéis únicos e fiéis do console central do 12º Doctor.
 */
function AuthenticPanelDetails({
  panelIndex,
  textures,
  active,
}: {
  panelIndex: number;
  textures: {
    cogwheel: THREE.CanvasTexture;
    ovalScanner: THREE.CanvasTexture;
    telepathic: THREE.CanvasTexture;
    rainbowKeyboard: THREE.CanvasTexture;
  };
  active: boolean;
}) {
  const gearsRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (gearsRef.current) {
      gearsRef.current.rotation.y += delta * (active ? 0.9 : 0.25);
    }
  });

  switch (panelIndex) {
    case 0:
      return (
        <group>
          <mesh position={[0, 0.035, 0.05]}>
            <boxGeometry args={[0.78, 0.025, 0.48]} />
            <meshStandardMaterial color="#2c2f34" metalness={0.75} roughness={0.4} />
          </mesh>
          {[-0.28, -0.17, -0.06, 0.05, 0.16, 0.27].map((sx, i) => (
            <group key={i} position={[sx, 0.055, 0.08]}>
              <mesh>
                <boxGeometry args={[0.028, 0.024, 0.34]} />
                <meshStandardMaterial color="#181a1f" metalness={0.8} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.025, ((i % 3) - 1) * 0.07]}>
                <boxGeometry args={[0.052, 0.036, 0.05]} />
                <meshStandardMaterial color="#aeb4bd" metalness={0.88} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.015, -0.25]}>
                <boxGeometry args={[0.05, 0.016, 0.05]} />
                <meshStandardMaterial
                  color="#38f57a"
                  emissive="#19e05e"
                  emissiveIntensity={active ? 2.6 : 1.7}
                />
              </mesh>
            </group>
          ))}
          {[-0.56, 0.56].map((lx, i) => (
            <group key={i} position={[lx, 0.06, 0.04]}>
              <mesh>
                <boxGeometry args={[0.14, 0.06, 0.22]} />
                <meshStandardMaterial color="#42454c" metalness={0.8} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.14, -0.04]} rotation={[-0.35, 0, 0]}>
                <cylinderGeometry args={[0.014, 0.014, 0.26, 8]} />
                <meshStandardMaterial color="#d8dde6" metalness={0.92} roughness={0.18} />
              </mesh>
              <mesh position={[0, 0.27, -0.09]} rotation={[-0.35, 0, 0]}>
                <cylinderGeometry args={[0.026, 0.024, 0.1, 10]} />
                <meshStandardMaterial color="#c92a2a" roughness={0.3} metalness={0.2} />
              </mesh>
            </group>
          ))}
          <mesh position={[0.42, 0.055, -0.18]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.07, 0.02, 10, 20]} />
            <meshStandardMaterial color="#b82c2c" roughness={0.35} />
          </mesh>
          <mesh position={[-0.44, 0.055, 0.26]}>
            <boxGeometry args={[0.1, 0.03, 0.1]} />
            <meshStandardMaterial color="#eceef2" emissive="#ffffff" emissiveIntensity={0.45} />
          </mesh>
        </group>
      );

    case 1:
      return (
        <group>
          <mesh position={[0, 0.046, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.38, 32]} />
            <meshStandardMaterial
              map={textures.cogwheel}
              emissiveMap={textures.cogwheel}
              emissive="#2fb8ff"
              emissiveIntensity={active ? 1.0 : 0.6}
              roughness={0.2}
              metalness={0.2}
            />
          </mesh>
          <group ref={gearsRef} position={[0, 0.068, 0.02]}>
            {[
              [0.12, 0.08, 0.09],
              [-0.12, -0.06, 0.11],
              [0.02, -0.13, 0.075],
            ].map(([gx, gz, r], i) => (
              <mesh key={i} position={[gx, 0, gz]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[r, 0.016, 8, 18]} />
                <meshStandardMaterial color="#d4d9e0" metalness={0.92} roughness={0.22} />
              </mesh>
            ))}
          </group>
          {[
            [-0.52, -0.14],
            [0.52, -0.14],
            [0.54, 0.14],
            [-0.5, 0.2],
          ].map(([bx, bz], i) => (
            <mesh key={i} position={[bx, 0.075, bz]}>
              <cylinderGeometry args={[0.055, 0.065, 0.07, 16]} />
              <meshStandardMaterial color="#b2925a" metalness={0.85} roughness={0.3} />
            </mesh>
          ))}
        </group>
      );

    case 2:
      return (
        <group>
          <mesh position={[-0.08, 0.048, 0.04]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.62, 0.38]} />
            <meshStandardMaterial
              map={textures.rainbowKeyboard}
              emissiveMap={textures.rainbowKeyboard}
              emissive="#ffffff"
              emissiveIntensity={active ? 0.85 : 0.55}
              roughness={0.3}
            />
          </mesh>
          <group position={[-0.56, 0.07, 0.18]} rotation={[0, 0.3, Math.PI / 2]}>
            {[-0.1, -0.05, 0, 0.05, 0.1].map((cy, i) => (
              <mesh key={i} position={[0, cy, 0]}>
                <torusGeometry args={[0.065, 0.018, 8, 16]} />
                <meshStandardMaterial color="#14161a" roughness={0.65} />
              </mesh>
            ))}
          </group>
          <mesh position={[0.42, 0.065, 0.2]}>
            <sphereGeometry args={[0.048, 12, 12]} />
            <meshStandardMaterial color="#ffbe3b" emissive="#ff9914" emissiveIntensity={2.2} />
          </mesh>
          <mesh position={[0.53, 0.065, 0.14]}>
            <sphereGeometry args={[0.042, 12, 12]} />
            <meshStandardMaterial color="#ff3b3b" emissive="#e01e1e" emissiveIntensity={2.0} />
          </mesh>
          {[-0.24, -0.12, 0, 0.12, 0.24].map((kx, i) => (
            <mesh key={i} position={[0.42, 0.08, kx - 0.06]} rotation={[0, 0, -0.25]}>
              <cylinderGeometry args={[0.012, 0.012, 0.09, 8]} />
              <meshStandardMaterial color="#cfd5de" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>
      );

    case 3:
      return (
        <group>
          <group position={[-0.5, 0.08, -0.12]}>
            <mesh>
              <cylinderGeometry args={[0.11, 0.13, 0.08, 16]} />
              <meshStandardMaterial color="#8c8f96" metalness={0.85} roughness={0.3} />
            </mesh>
            <mesh position={[0.1, 0.12, 0]} rotation={[0, 0, -0.8]}>
              <cylinderGeometry args={[0.018, 0.018, 0.28, 8]} />
              <meshStandardMaterial color="#d4dae2" metalness={0.92} roughness={0.2} />
            </mesh>
            <mesh position={[0.21, 0.21, 0]} rotation={[0, 0, -0.8]}>
              <cylinderGeometry args={[0.028, 0.024, 0.12, 10]} />
              <meshStandardMaterial color="#181b20" roughness={0.45} />
            </mesh>
          </group>
          {[-0.18, -0.06, 0.06, 0.18].map((cx, i) => (
            <mesh key={i} position={[cx + 0.14, 0.085, -0.06]}>
              <boxGeometry args={[0.065, 0.09, 0.18]} />
              <meshStandardMaterial color="#585b62" metalness={0.82} roughness={0.32} />
            </mesh>
          ))}
          {[-0.22, -0.11, 0, 0.11, 0.22].map((mx, i) => (
            <mesh key={i} position={[mx - 0.16, 0.055, 0.18]}>
              <boxGeometry args={[0.05, 0.03, 0.07]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#f5c23b' : '#e04238'}
                emissive={i % 2 === 0 ? '#d99814' : '#b82018'}
                emissiveIntensity={active ? 1.6 : 0.9}
              />
            </mesh>
          ))}
          {[0.32, 0.48].map((ux, i) => (
            <mesh key={i} position={[ux, 0.09, 0.22]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.06, 0.016, 8, 16, Math.PI]} />
              <meshStandardMaterial color="#ebeef2" roughness={0.35} metalness={0.3} />
            </mesh>
          ))}
        </group>
      );

    case 4:
      return (
        <group>
          <mesh position={[0, 0.048, 0.04]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.18, 0.68]} />
            <meshStandardMaterial
              map={textures.telepathic}
              emissiveMap={textures.telepathic}
              emissive="#c49eff"
              emissiveIntensity={active ? 1.25 : 0.78}
              roughness={0.18}
              metalness={0.15}
            />
          </mesh>
        </group>
      );

    default:
      return (
        <group>
          <mesh position={[0, 0.048, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.96, 0.5]} />
            <meshStandardMaterial
              map={textures.ovalScanner}
              emissiveMap={textures.ovalScanner}
              emissive="#3ad2ff"
              emissiveIntensity={active ? 1.05 : 0.68}
              transparent
              roughness={0.16}
            />
          </mesh>
          {[
            [-0.54, -0.18],
            [-0.54, 0.16],
            [0.54, -0.18],
            [0.54, 0.16],
            [0, -0.32],
          ].map(([dx, dz], i) => (
            <mesh key={i} position={[dx, 0.068, dz]}>
              <cylinderGeometry args={[0.042, 0.048, 0.055, 14]} />
              <meshStandardMaterial color="#8f9299" metalness={0.86} roughness={0.28} />
            </mesh>
          ))}
        </group>
      );
  }
}

/**
 * Cadeira futurista em balanço (cantilever) que ladeia os consoles laterais.
 */
function CantileverChair({
  position,
  rotationY,
}: {
  position: [number, number, number];
  rotationY: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.04, 0.04]}>
        <boxGeometry args={[0.52, 0.06, 0.58]} />
        <meshStandardMaterial color="#8a8580" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.28, -0.18]} rotation={[0.32, 0, 0]}>
        <boxGeometry args={[0.42, 0.5, 0.07]} />
        <meshStandardMaterial color="#96918c" metalness={0.72} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.5, 0.02]} rotation={[-0.08, 0, 0]}>
        <boxGeometry args={[0.54, 0.08, 0.52]} />
        <meshStandardMaterial color="#4a403a" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.92, 0.25]} rotation={[-0.2, 0, 0]}>
        <boxGeometry args={[0.52, 0.82, 0.08]} />
        <meshStandardMaterial color="#554a43" roughness={0.74} />
      </mesh>
    </group>
  );
}

/**
 * Console lateral curvo com 2 cadeiras em ambos os lados.
 */
function SideConsoleStation({
  angle,
  topTexture,
}: {
  angle: number;
  topTexture: THREE.CanvasTexture;
}) {
  const radius = 4.45;
  const x = Math.sin(angle) * radius;
  const z = Math.cos(angle) * radius;

  return (
    <group position={[x, 0, z]} rotation={[0, angle + Math.PI, 0]}>
      {[-0.86, 0.86].map((lx, i) => (
        <mesh key={i} position={[lx, 0.48, -0.06]} rotation={[0.18, 0, lx > 0 ? -0.14 : 0.14]}>
          <boxGeometry args={[0.14, 1.0, 0.42]} />
          <meshStandardMaterial color="#b4aea6" metalness={0.65} roughness={0.32} />
        </mesh>
      ))}
      <group position={[0, 0.98, 0]} rotation={[0.34, 0, 0]}>
        <mesh>
          <boxGeometry args={[2.55, 0.16, 0.78]} />
          <meshStandardMaterial color="#5c595c" metalness={0.72} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.086, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.44, 0.7]} />
          <meshStandardMaterial
            map={topTexture}
            emissiveMap={topTexture}
            emissive="#ffe2b4"
            emissiveIntensity={0.55}
            roughness={0.3}
            metalness={0.42}
          />
        </mesh>
      </group>
      <CantileverChair position={[-1.62, 0, 0.18]} rotationY={0.45} />
      <CantileverChair position={[1.62, 0, 0.18]} rotationY={-0.45} />
    </group>
  );
}

/**
 * Constrói um lance de escada 100% RETO matematicamente ligado do ponto A até o ponto B
 * (impossível girar errado ou soltar do piso/mezanino!).
 */
function StraightFlight({
  start,
  end,
  steps,
  width,
  stepColor,
  edgeColor,
}: {
  start: [number, number, number];
  end: [number, number, number];
  steps: number;
  width: number;
  stepColor: string;
  edgeColor: string;
}) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const dz = end[2] - start[2];
  const run = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz); // alinha +Z local exatamente de start -> end!
  const midX = (start[0] + end[0]) * 0.5;
  const midY = (start[1] + end[1]) * 0.5;
  const midZ = (start[2] + end[2]) * 0.5;

  const stepH = Math.abs(dy) / steps;
  const stepD = run / steps;
  const slopeAngle = Math.atan2(dy, run); // positivo subindo, negativo descendo
  const hyp = Math.hypot(dy, run);

  return (
    <group position={[midX, midY, midZ]} rotation={[0, yaw, 0]}>
      {/* Degraus retos exatos ligando start -> end */}
      {Array.from({ length: steps }, (_, i) => {
        const t = (i + 0.5) / steps - 0.5; // -0.5 -> +0.5
        const sy = t * dy;
        const sz = t * run;
        return (
          <group key={i} position={[0, sy, sz]}>
            <mesh receiveShadow>
              <boxGeometry args={[width, stepH * 0.96, stepD + 0.04]} />
              <meshStandardMaterial color={stepColor} roughness={0.6} metalness={0.22} />
            </mesh>
            <mesh position={[0, stepH * 0.44, -stepD * 0.51]}>
              <boxGeometry args={[width, 0.024, 0.02]} />
              <meshStandardMaterial color={edgeColor} roughness={0.48} metalness={0.28} />
            </mesh>
          </group>
        );
      })}

      {/* Longarinas laterais + corrimãos cromados paralelos ao lance */}
      {[-width * 0.5, width * 0.5].map((rx, idx) => (
        <group key={idx}>
          {/* Longarina estrutural acompanhando a inclinação exata */}
          <mesh position={[rx, -0.06, 0]} rotation={[-slopeAngle, 0, 0]}>
            <boxGeometry args={[0.085, 0.22, hyp + 0.16]} />
            <meshStandardMaterial color="#23324a" metalness={0.72} roughness={0.38} />
          </mesh>
          {/* Corrimão superior tubular CROMADO perfeitamente paralelo aos degraus */}
          <mesh position={[rx, 0.92, 0]} rotation={[Math.PI / 2 - slopeAngle, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, hyp + 0.26, 10]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
          </mesh>
          {/* 3 pilares verticais ligando longarina ao corrimão */}
          {[-0.42, 0, 0.42].map((frac, pi) => (
            <mesh key={pi} position={[rx, frac * dy + 0.44, frac * run]}>
              <boxGeometry args={[0.045, 0.92, 0.055]} />
              <meshStandardMaterial color="#1f2e46" metalness={0.78} roughness={0.35} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/**
 * ESCADA RETA DE 7 DEGRAUS subindo do deck central (y = 0) ao mezanino (y = 1.95)
 * + ESCADA RETA DE 6 DEGRAUS logo ao lado descendo ao SUBNÍVEL INFERIOR (y = -1.55)
 * + QUADRO-NEGRO COMPLETO E AFASTADO DA PAREDE (zero clipping!) + ARCO DE CORREDOR!
 */
function StraightStairsAndSublevel({
  side, // +1 (esquerda) ou -1 (direita)
  chalkTexture,
}: {
  side: 1 | -1;
  chalkTexture: THREE.CanvasTexture;
}) {
  // 1) Lance RETO RADIAL de 7 degraus: sobe do deck (r = 4.0, y = 0) em direção à parede
  //    e chega exatamente na borda interna do mezanino (r = 6.1, y = +1.95)!
  const upPhi = UP_STAIR_PHI * side;
  const upStart: [number, number, number] = [Math.sin(upPhi) * 4.0, 0, Math.cos(upPhi) * 4.0];
  const upEnd: [number, number, number] = [Math.sin(upPhi) * 6.1, 1.95, Math.cos(upPhi) * 6.1];

  // 2) Lance RETO RADIAL de 6 degraus logo ao lado, descendo da borda do deck (r = 5.32, y = 0)
  //    até o piso do subnível (r = 7.1, y = -1.55)!
  const dnPhi = DOWN_STAIR_PHI * side;
  const dnStart: [number, number, number] = [Math.sin(dnPhi) * 5.32, 0, Math.cos(dnPhi) * 5.32];
  const dnEnd: [number, number, number] = [Math.sin(dnPhi) * 7.1, -1.55, Math.cos(dnPhi) * 7.1];

  // 3) Quadro-negro no subnível em r = 6.85 (bem afastado da parede r = 8.5 -> 1.6m de folga, ZERO corte!)
  const chalkAngle = THREE.MathUtils.degToRad(122 * side);
  const chalkR = 6.85;
  const chalkX = Math.sin(chalkAngle) * chalkR;
  const chalkZ = Math.cos(chalkAngle) * chalkR;

  // 4) Arco de corredor alaranjado na parede inferior (r = 8.28)
  const archAngle = THREE.MathUtils.degToRad(164 * side);
  const archR = 8.26;
  const archX = Math.sin(archAngle) * archR;
  const archZ = Math.cos(archAngle) * archR;

  return (
    <group>
      <StraightFlight
        start={upStart}
        end={upEnd}
        steps={7}
        width={1.45}
        stepColor="#937867"
        edgeColor="#b89f8d"
      />

      <StraightFlight
        start={dnStart}
        end={dnEnd}
        steps={6}
        width={1.28}
        stepColor="#826c5e"
        edgeColor="#a68f7f"
      />

      {/* QUADRO-NEGRO COMPLETO DO 12º DOCTOR EM CAVALETE ALTO NO SUBNÍVEL (100% VISÍVEL E LIVRE!) */}
      <group
        position={[chalkX, -1.55, chalkZ]}
        rotation={[0, chalkAngle + Math.PI, 0]}
      >
        {[-0.92, 0.92].map((lx, li) => (
          <group key={li}>
            <mesh position={[lx, 1.05, 0]}>
              <cylinderGeometry args={[0.032, 0.038, 2.1, 8]} />
              <meshStandardMaterial color="#4b382a" metalness={0.4} roughness={0.6} />
            </mesh>
            <mesh position={[lx, 0.05, 0]}>
              <boxGeometry args={[0.12, 0.08, 0.68]} />
              <meshStandardMaterial color="#3c2d22" roughness={0.65} />
            </mesh>
          </group>
        ))}
        <group position={[0, 1.82, 0]} rotation={[-0.08, 0, 0]}>
          <mesh>
            <boxGeometry args={[2.16, 1.38, 0.09]} />
            <meshStandardMaterial color="#5c3e28" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[2.0, 1.24]} />
            <meshStandardMaterial map={chalkTexture} roughness={0.9} />
          </mesh>
        </group>
      </group>

      {/* ARCO DE CORREDOR INTERNO NO SUBNÍVEL */}
      <group position={[archX, -1.55, archZ]} rotation={[0, archAngle + Math.PI, 0]}>
        <mesh position={[-0.95, 1.25, 0]}>
          <boxGeometry args={[0.24, 2.5, 0.42]} />
          <meshStandardMaterial color="#755c4d" metalness={0.5} roughness={0.5} />
        </mesh>
        <mesh position={[0.95, 1.25, 0]}>
          <boxGeometry args={[0.24, 2.5, 0.42]} />
          <meshStandardMaterial color="#755c4d" metalness={0.5} roughness={0.5} />
        </mesh>
        <mesh position={[0, 2.42, 0]}>
          <boxGeometry args={[2.14, 0.24, 0.42]} />
          <meshStandardMaterial color="#755c4d" metalness={0.5} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.2, -0.16]}>
          <planeGeometry args={[1.7, 2.35]} />
          <meshStandardMaterial
            color="#381f12"
            emissive="#c4621d"
            emissiveIntensity={0.65}
            roughness={0.8}
          />
        </mesh>
        <pointLight position={[0, 1.35, 1.1]} color="#ff9d47" intensity={3.8} distance={9} decay={1.5} />
      </group>
    </group>
  );
}

/**
 * Nervuras estruturais curvas arqueadas com borda prateada clara subindo até o teto abobadado.
 */
function ArchedCeilingRibs({ angles }: { angles: number[] }) {
  const { darkGeo, trimGeo } = useMemo(() => {
    const outerPts = [
      new THREE.Vector3(0, -1.55, -8.32),
      new THREE.Vector3(0, 1.95, -8.3),
      new THREE.Vector3(0, 4.65, -8.12),
      new THREE.Vector3(0, 6.45, -6.75),
      new THREE.Vector3(0, 7.55, -4.3),
      new THREE.Vector3(0, 7.75, -2.55),
    ];
    const innerPts = [
      new THREE.Vector3(0, -1.55, -8.08),
      new THREE.Vector3(0, 1.95, -8.06),
      new THREE.Vector3(0, 4.55, -7.86),
      new THREE.Vector3(0, 6.22, -6.52),
      new THREE.Vector3(0, 7.3, -4.18),
      new THREE.Vector3(0, 7.5, -2.55),
    ];
    return {
      darkGeo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outerPts), 28, 0.16, 6, false),
      trimGeo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(innerPts), 28, 0.068, 6, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      darkGeo.dispose();
      trimGeo.dispose();
    };
  }, [darkGeo, trimGeo]);

  return (
    <group>
      {angles.map((ang, i) => (
        <group key={i} rotation={[0, ang, 0]}>
          <mesh geometry={darkGeo}>
            <meshStandardMaterial color="#1d2838" metalness={0.72} roughness={0.4} />
          </mesh>
          <mesh geometry={trimGeo}>
            <meshStandardMaterial color="#d2cac0" metalness={0.48} roughness={0.38} />
          </mesh>
          {/* Filete luminoso azul-branco vertical no nível inferior entre os hexágonos */}
          <mesh position={[0, 0.3, -8.05]}>
            <boxGeometry args={[0.045, 2.95, 0.038]} />
            <meshStandardMaterial color="#e0f0ff" emissive="#90ccff" emissiveIntensity={2.0} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Interior 3D fiel ao 12º Doctor (Peter Capaldi — Series 8–10):
 * - Escadas RETAS de 7 degraus (cor taupe-terracota + corrimãos cromados)
 * - Ponte + 2 degraus da porta em cor taupe-cinza quente + portas internas CREME + letreiro invertido
 * - Subnível aberto e iluminado (y = -1.55) com piso radial, arcos de corredor e quadros-negros inteiros
 * - Iluminação natural potencializada APENAS pelas fontes canônicas reais (rotor, Whirligig, piso perfurado,
 *   LEDs do mezanino, barras superiores, roundels hexagonais e LEDs da alcova da porta)
 */
export function CapaldiConsoleRoom({
  position = [0, 0, 0],
  projects,
  selectedProjectId,
  onSelectProject,
  interactive,
  hideEntranceDoor = false,
  interiorDoorProgress = 0,
  onClickInteriorDoor,
  libraryOpen = false,
  onOpenLibrary,
}: CapaldiConsoleRoomProps) {
  const upperRodsRef = useRef<THREE.Group>(null);
  const lowerRodsRef = useRef<THREE.Group>(null);
  const tier1Ref = useRef<THREE.Group>(null);
  const tier2Ref = useRef<THREE.Group>(null);
  const tier3Ref = useRef<THREE.Group>(null);
  const rotorLightRef = useRef<THREE.PointLight>(null);
  const innerLeftDoorRef = useRef<THREE.Group>(null);
  const innerRightDoorRef = useRef<THREE.Group>(null);
  const [doorHovered, setDoorHovered] = useState(false);
  const [shelfHovered, setShelfHovered] = useState(false);

  useEffect(() => {
    if (!interactive) return;
    document.body.style.cursor = doorHovered || shelfHovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [doorHovered, shelfHovered, interactive]);

  const selectedIndex = useMemo(
    () => (selectedProjectId ? projects.findIndex((p) => p.id === selectedProjectId) : -1),
    [projects, selectedProjectId]
  );

  const selectedProject = selectedIndex >= 0 ? projects[selectedIndex] : null;
  const activePanelIndex = selectedIndex >= 0 ? selectedIndex % 6 : 0;
  const monitorTargetAngle = (activePanelIndex / 6) * Math.PI * 2;

  const spaceDoorTex = useTexture('/images/space-backdrop.jpg');
  useEffect(() => {
    spaceDoorTex.colorSpace = THREE.SRGBColorSpace;
  }, [spaceDoorTex]);

  const textures = useMemo(() => {
    const mainFloor = createMainConsoleFloorTexture();
    return {
      roundels: createRoundelWallTexture(),
      upperWall: createUpperGalleryWallTexture(),
      doorFrame: createDoorFrameGallifreyTexture(),
      mainFloorMap: mainFloor.map,
      mainFloorEmissive: mainFloor.emissiveMap,
      lowerFloor: createLowerSublevelFloorTexture(),
      reversedTransom: createReversedTransomTexture(),
      sideConsoleTop: createSideConsoleTopTexture(),
      bookshelf: createBookshelfTexture(),
      libraryPlaque: createLibraryPlaqueTexture(),
      whirligig: createWhirligigDrumTexture(),
      chalk0: createChalkboardTexture(0),
      chalk1: createChalkboardTexture(1),
      deckGrate: createDeckGrateTexture(),
      cogwheel: createCogwheelWellTexture(),
      ovalScanner: createOvalScannerTexture(),
      telepathic: createTelepathicCircuitsTexture(),
      rainbowKeyboard: createRainbowKeyboardTexture(),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (upperRodsRef.current) {
      upperRodsRef.current.position.y = Math.sin(t * 1.9) * 0.22;
      upperRodsRef.current.rotation.y += delta * 0.28;
    }
    if (lowerRodsRef.current) {
      lowerRodsRef.current.position.y = -Math.sin(t * 1.9) * 0.22;
      lowerRodsRef.current.rotation.y -= delta * 0.22;
    }

    if (tier1Ref.current) tier1Ref.current.rotation.y += delta * 0.22;
    if (tier2Ref.current) tier2Ref.current.rotation.y -= delta * 0.16;
    if (tier3Ref.current) tier3Ref.current.rotation.y += delta * 0.11;

    if (rotorLightRef.current) {
      rotorLightRef.current.intensity = 9.2 + Math.sin(t * 2.5) * 1.1;
    }

    const doorEase = THREE.MathUtils.smoothstep(interiorDoorProgress, 0, 1);
    if (innerLeftDoorRef.current) {
      innerLeftDoorRef.current.rotation.y = doorEase * 1.65;
    }
    if (innerRightDoorRef.current) {
      innerRightDoorRef.current.rotation.y = -doorEase * 1.65;
    }
  });

  const ribAngles = useMemo(
    () => Array.from({ length: 12 }, (_, i) => ((i + 0.5) / 12) * Math.PI * 2),
    []
  );
  const consoleSides = useMemo(() => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2), []);
  const collarLeds = useMemo(() => Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2), []);
  const rotorRodAngles = useMemo(() => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2), []);

  // Pontinhos brancos de LED na borda do mezanino (pulando a porta e a chegada das escadas)
  const mezzanineGaps = useMemo<AngularGap[]>(
    () => [
      [0, 0.32],
      [UP_STAIR_PHI, 0.15],
      [-UP_STAIR_PHI, 0.15],
    ],
    []
  );
  const mezzanineArcs = useMemo(() => openArcs(mezzanineGaps), [mezzanineGaps]);
  const mezzanineDots = useMemo(() => {
    const dots: Array<{ x: number; z: number }> = [];
    const total = 112;
    for (let i = 0; i < total; i++) {
      const ang = (i / total) * TAU;
      if (isInGap(ang, mezzanineGaps)) continue;
      dots.push({ x: Math.sin(ang) * 6.08, z: Math.cos(ang) * 6.08 });
    }
    return dots;
  }, [mezzanineGaps]);

  // Guarda-corpo cromado na borda do deck principal (aberto na ponte da porta e nas 4 escadas)
  const deckRailArcs = useMemo(
    () =>
      openArcs([
        [0, 0.24],
        [UP_STAIR_PHI, 0.17],
        [-UP_STAIR_PHI, 0.17],
        [DOWN_STAIR_PHI, 0.16],
        [-DOWN_STAIR_PHI, 0.16],
      ]),
    []
  );
  const deckRailPosts = useMemo(() => {
    const posts: number[] = [];
    for (const [start, len] of deckRailArcs) {
      const n = Math.max(1, Math.round(len / 0.32));
      for (let i = 0; i <= n; i++) posts.push(start + (len * i) / n);
    }
    return posts;
  }, [deckRailArcs]);

  const upperBays = useMemo(
    () => [0, 0.52, 1.05, 1.57, 2.09, -0.52, -1.05, -1.57, -2.09],
    []
  );

  const tierBulbs = useMemo(
    () => ({
      t1: Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2),
      t2: Array.from({ length: 20 }, (_, i) => (i / 20) * Math.PI * 2),
      t3: Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2),
    }),
    []
  );

  const coneFlutes = useMemo(() => Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2), []);

  return (
    <group position={position}>
      <color attach="background" args={['#120d0d']} />
      <fog attach="fog" args={['#140e0e', 16, 32]} />

      {/* ============================================================
          ILUMINAÇÃO CANÔNICA (EXCLUSIVAMENTE DAS FONTES REAIS DA TARDIS!)
         ============================================================ */}
      {/* Rebote natural das superfícies quentes da sala */}
      <ambientLight intensity={0.72} color="#ffe3c2" />
      <hemisphereLight args={['#ffd29e', '#3a2d28', 1.15]} />

      {/* 1. Luz real do Time Rotor laranja central */}
      <pointLight
        ref={rotorLightRef}
        position={[0, 2.9, 0]}
        color="#ff9938"
        intensity={9.4}
        distance={26}
        decay={1.2}
      />

      {/* 2. Luz real dos tubos laranja sob o console + placas perfuradas do piso */}
      <pointLight position={[0, 0.65, 0]} color="#ff8e30" intensity={6.8} distance={15} decay={1.35} />

      {/* 3. Luz real dos 60 spots sob os 3 anéis do Whirligig of Time iluminando teto, tambores e deck */}
      <pointLight position={[0, 5.25, 0]} color="#fff1d2" intensity={11.0} distance={28} decay={1.15} />

      {/* 4. Luz real das barras horizontais brancas do topo do mezanino (4 quadrantes) */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((ang, i) => (
        <pointLight
          key={i}
          position={[Math.sin(ang) * 6.2, 3.85, Math.cos(ang) * 6.2]}
          color="#ffe2ba"
          intensity={4.6}
          distance={16}
          decay={1.4}
        />
      ))}

      {/* ============================================================
          1. PAREDES EM 2 NÍVEIS (HEXÁGONOS ÂMBAR ATÉ O SUBNÍVEL + ROUNDELS SUPERIORES AZUL-LARANJA)
         ============================================================ */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[8.5, 8.5, 3.55, 48, 1, true]} />
        <meshStandardMaterial
          map={textures.roundels}
          emissiveMap={textures.roundels}
          emissive="#ff9230"
          emissiveIntensity={0.78}
          side={THREE.BackSide}
          roughness={0.48}
          metalness={0.32}
        />
      </mesh>

      <mesh position={[0, 3.45, 0]} rotation={[0, Math.PI / 12, 0]}>
        <cylinderGeometry args={[8.5, 8.5, 3.0, 48, 1, true]} />
        <meshStandardMaterial
          map={textures.upperWall}
          emissiveMap={textures.upperWall}
          emissive="#ffbe7a"
          emissiveIntensity={0.46}
          side={THREE.BackSide}
          roughness={0.52}
          metalness={0.25}
        />
      </mesh>

      {/* Cúpula abobadada no TETO (para CIMA a partir de y = 4.90 — SEM rotação invertida!) */}
      <mesh position={[0, 4.9, 0]} scale={[1, 0.42, 1]}>
        <sphereGeometry args={[8.58, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
        <meshStandardMaterial color="#211815" roughness={0.65} metalness={0.3} side={THREE.BackSide} />
      </mesh>

      <ArchedCeilingRibs angles={ribAngles} />

      {/* ============================================================
          2. SUBNÍVEL INFERIOR ABERTO (y = -1.55) + DECK PRINCIPAL COM PLACAS LUMINOSAS (r = 5.35)
         ============================================================ */}
      {/* Chão do subnível inferior com textura radial arquitetônica e profundidade real */}
      <mesh position={[0, -1.55, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[8.55, 48]} />
        <meshStandardMaterial
          map={textures.lowerFloor}
          roughness={0.62}
          metalness={0.38}
        />
      </mesh>

      {/* Deck principal circular (r = 5.35 -> deixa 3.15m abertos ao redor revelando todo o subnível!) */}
      <mesh position={[0, -0.07, 0]} receiveShadow>
        <cylinderGeometry args={[5.35, 5.45, 0.14, 48]} />
        <meshStandardMaterial
          map={textures.mainFloorMap}
          emissiveMap={textures.mainFloorEmissive}
          emissive="#ffe2a8"
          emissiveIntensity={1.55}
          roughness={0.46}
          metalness={0.42}
        />
      </mesh>

      {/* Borda metálica sutil do deck principal */}
      <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[5.38, 0.06, 8, 64]} />
        <meshStandardMaterial color="#3c3430" metalness={0.78} roughness={0.36} />
      </mesh>

      {/* Guarda-corpo cromado na borda do deck (vãos exatos na ponte da porta e nas 4 escadas) */}
      {deckRailArcs.map(([start, len], i) => (
        <ArcTorus key={i} radius={5.3} tube={0.03} y={0.92} phiStart={start} phiLength={len}>
          <meshStandardMaterial color="#dce2ea" metalness={0.92} roughness={0.18} />
        </ArcTorus>
      ))}
      {deckRailPosts.map((phi, i) => (
        <mesh key={i} position={[Math.sin(phi) * 5.3, 0.46, Math.cos(phi) * 5.3]}>
          <boxGeometry args={[0.045, 0.92, 0.045]} />
          <meshStandardMaterial color="#1f2e46" metalness={0.78} roughness={0.35} />
        </mesh>
      ))}

      {/* ============================================================
          3. MEZANINO A MEIA ALTURA DA PORTA (y = +1.95) + LEDS PONTILHADOS + ESTANTES
         ============================================================ */}
      <group position={[0, 1.95, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[6.1, 8.48, 48, 1, -Math.PI / 2 + 0.32, Math.PI * 2 - 0.64]} />
          <meshStandardMaterial color="#463a35" metalness={0.55} roughness={0.48} side={THREE.DoubleSide} />
        </mesh>

        {/* Borda estrutural + corrimão cromado do mezanino (abertos na porta e na chegada das escadas) */}
        {mezzanineArcs.map(([start, len], i) => (
          <group key={i}>
            <ArcTorus radius={6.1} tube={0.1} y={-0.09} phiStart={start} phiLength={len}>
              <meshStandardMaterial color="#3c3230" metalness={0.72} roughness={0.38} />
            </ArcTorus>
            <ArcTorus radius={6.12} tube={0.034} y={0.88} phiStart={start} phiLength={len}>
              <meshStandardMaterial color="#cfd5de" metalness={0.9} roughness={0.22} />
            </ArcTorus>
          </group>
        ))}

        {mezzanineDots.map((d, i) => (
          <mesh key={i} position={[d.x, -0.04, d.z]}>
            <boxGeometry args={[0.068, 0.068, 0.068]} />
            <meshStandardMaterial color="#ffffff" emissive="#fff8e8" emissiveIntensity={3.0} />
          </mesh>
        ))}

        {upperBays.map((ang, i) => {
          const r = 7.82;
          const isCenterBay = ang === 0;
          const highlight = shelfHovered || libraryOpen;
          return (
            <group
              key={i}
              position={[Math.sin(ang) * r, 1.15, -Math.cos(ang) * r]}
              rotation={[0, -ang, 0]}
              onClick={(e) => {
                if (!interactive || !onOpenLibrary) return;
                e.stopPropagation();
                onOpenLibrary();
              }}
              onPointerOver={(e) => {
                if (!interactive || !onOpenLibrary) return;
                e.stopPropagation();
                setShelfHovered(true);
              }}
              onPointerOut={() => setShelfHovered(false)}
            >
              <mesh>
                <boxGeometry args={[1.42, 2.25, 0.38]} />
                <meshStandardMaterial
                  color={highlight ? '#5c3c24' : '#3b281c'}
                  roughness={0.62}
                  metalness={0.22}
                />
              </mesh>
              <mesh position={[0, 0, 0.2]}>
                <planeGeometry args={[1.3, 2.1]} />
                <meshStandardMaterial
                  map={textures.bookshelf}
                  roughness={0.72}
                  emissive={highlight ? '#a66524' : '#633a1a'}
                  emissiveIntensity={highlight ? 0.78 : 0.4}
                />
              </mesh>
              {/* Placa de latão gravada na estante central convidando a abrir o Currículo */}
              {isCenterBay && (
                <mesh position={[0, 1.24, 0.23]}>
                  <planeGeometry args={[1.28, 0.28]} />
                  <meshStandardMaterial
                    map={textures.libraryPlaque}
                    emissiveMap={textures.libraryPlaque}
                    emissive="#ffcf78"
                    emissiveIntensity={highlight ? 1.35 : 0.75}
                    roughness={0.35}
                    metalness={0.5}
                  />
                </mesh>
              )}
              <mesh position={[0, 1.48, 0.24]}>
                <boxGeometry args={[1.18, 0.11, 0.09]} />
                <meshStandardMaterial
                  color="#ffffff"
                  emissive={highlight ? '#ffd27a' : '#fff2dc'}
                  emissiveIntensity={highlight ? 3.8 : 3.2}
                />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* ============================================================
          4. ESCADAS RETAS DE 7 DEGRAUS + ESCADAS RETAS PRO SUBNÍVEL + QUADROS-NEGROS INTEIROS
         ============================================================ */}
      <StraightStairsAndSublevel side={1} chalkTexture={textures.chalk0} />
      <StraightStairsAndSublevel side={-1} chalkTexture={textures.chalk1} />

      {/* ============================================================
          5. DOIS CONSOLES LATERAIS CURVOS COM CADEIRAS EM AMBOS OS LADOS
         ============================================================ */}
      <SideConsoleStation angle={THREE.MathUtils.degToRad(144)} topTexture={textures.sideConsoleTop} />
      <SideConsoleStation angle={THREE.MathUtils.degToRad(-144)} topTexture={textures.sideConsoleTop} />

      {/* ============================================================
          6. MOLDURA GALLIFREYAN + PONTE E 2 DEGRAUS TAUPE QUENTE + PORTAS INTERNAS CREME (+Z)
         ============================================================ */}
      <group position={[0, 0, 0]}>
        {/* 2 degraus largos + ponte elevada em cor taupe-cinza quente (cor real, NUNCA preto!) */}
        <mesh position={[0, 0.09, 5.56]} receiveShadow>
          <boxGeometry args={[2.18, 0.18, 0.42]} />
          <meshStandardMaterial color="#8c7769" roughness={0.58} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0.27, 5.96]} receiveShadow>
          <boxGeometry args={[2.18, 0.18, 0.42]} />
          <meshStandardMaterial color="#968173" roughness={0.58} metalness={0.25} />
        </mesh>
        {/* Ponte reta elevada até a alcova da porta (y = +0.36, z = 6.16 -> 8.32) */}
        <mesh position={[0, 0.27, 7.24]} receiveShadow>
          <boxGeometry args={[2.12, 0.18, 2.24]} />
          <meshStandardMaterial color="#8f7a6d" roughness={0.56} metalness={0.26} />
        </mesh>

        {/* Corrimãos CROMADOS brilhantes flanqueando a ponte e os 2 degraus (como em 66aaa8799c.jpg!) */}
        {[-1.08, 1.08].map((rx, i) => (
          <group key={i}>
            <mesh position={[rx, 1.15, 6.85]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.032, 0.032, 1.65, 10]} />
              <meshStandardMaterial color="#e0e6ee" metalness={0.92} roughness={0.18} />
            </mesh>
            <mesh position={[rx, 0.96, 5.72]} rotation={[1.28, 0, 0]}>
              <cylinderGeometry args={[0.032, 0.032, 0.9, 10]} />
              <meshStandardMaterial color="#e0e6ee" metalness={0.92} roughness={0.18} />
            </mesh>
            {[5.45, 6.25, 7.35].map((pz, pi) => (
              <mesh key={pi} position={[rx, pi === 0 ? 0.45 : 0.72, pz]}>
                <boxGeometry args={[0.045, 0.88, 0.06]} />
                <meshStandardMaterial color="#1f2e46" metalness={0.78} roughness={0.35} />
              </mesh>
            ))}
          </group>
        ))}

        {/* MOLDURA RETANGULAR GRAVADA COM GLIFOS GALLIFREYAN */}
        <group position={[0, 0.36, 7.12]}>
          <mesh position={[-1.08, 1.66, 0]}>
            <boxGeometry args={[0.34, 3.38, 0.26]} />
            <meshStandardMaterial map={textures.doorFrame} metalness={0.48} roughness={0.42} />
          </mesh>
          <mesh position={[1.08, 1.66, 0]}>
            <boxGeometry args={[0.34, 3.38, 0.26]} />
            <meshStandardMaterial map={textures.doorFrame} metalness={0.48} roughness={0.42} />
          </mesh>
          <mesh position={[0, 3.24, 0]}>
            <boxGeometry args={[2.5, 0.32, 0.28]} />
            <meshStandardMaterial map={textures.doorFrame} metalness={0.48} roughness={0.42} />
          </mesh>

          {/* Alcova interna cinza-metálica */}
          <mesh position={[-0.94, 1.62, 0.54]}>
            <boxGeometry args={[0.08, 3.24, 1.12]} />
            <meshStandardMaterial color="#58585c" metalness={0.55} roughness={0.48} />
          </mesh>
          <mesh position={[0.94, 1.62, 0.54]}>
            <boxGeometry args={[0.08, 3.24, 1.12]} />
            <meshStandardMaterial color="#58585c" metalness={0.55} roughness={0.48} />
          </mesh>
          <mesh position={[0, 3.16, 0.54]}>
            <boxGeometry args={[1.94, 0.08, 1.12]} />
            <meshStandardMaterial color="#4e4e52" metalness={0.55} roughness={0.48} />
          </mesh>

          {/* Fitas de LED brancas verticais reais dentro da alcova */}
          {[-0.86, 0.86].map((lx, i) => (
            <mesh key={i} position={[lx, 1.56, 0.92]}>
              <boxGeometry args={[0.048, 2.94, 0.048]} />
              <meshStandardMaterial color="#ffffff" emissive="#fff8e8" emissiveIntensity={3.2} />
            </mesh>
          ))}
        </group>

        {/* Luz real das fitas de LED da alcova iluminando as portas creme e os 2 degraus */}
        <pointLight position={[0, 2.5, 7.1]} color="#fff3dc" intensity={6.0} distance={10} decay={1.45} />

        {/* PORTAS INTERNAS CREME/OFF-WHITE DA TARDIS + LETREIRO INVERTIDO (fiel às fotos!) */}
        {!hideEntranceDoor && (
          <group
            position={[0, 0.36, 8.12]}
            onClick={(e) => {
              if (!interactive || !onClickInteriorDoor) return;
              e.stopPropagation();
              onClickInteriorDoor();
            }}
            onPointerOver={(e) => {
              if (!interactive || !onClickInteriorDoor) return;
              e.stopPropagation();
              setDoorHovered(true);
            }}
            onPointerOut={() => setDoorHovered(false)}
          >
            {/* Letreiro invertido retroiluminado acima das portas internas */}
            <mesh position={[0, 2.96, -0.04]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[1.52, 0.24]} />
              <meshStandardMaterial
                map={textures.reversedTransom}
                emissiveMap={textures.reversedTransom}
                emissive="#fff2d2"
                emissiveIntensity={1.6}
              />
            </mesh>

            {/* Espaço real visível atrás das portas quando elas abrem para sair */}
            <mesh position={[0, 1.42, 0.14]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[1.64, 2.86]} />
              <meshBasicMaterial map={spaceDoorTex} toneMapped={false} fog={false} />
            </mesh>

            {/* Folha direita interna (madeira pintada creme-claro igual a Capaldi-TARDIS.jpg!) */}
            <group ref={innerRightDoorRef} position={[0.76, 1.42, 0]}>
              <group position={[-0.375, 0, 0]}>
                <mesh>
                  <boxGeometry args={[0.74, 2.8, 0.09]} />
                  <meshStandardMaterial
                    color={doorHovered ? '#f0e9dc' : '#ded6c8'}
                    roughness={0.55}
                    metalness={0.08}
                  />
                </mesh>
                <mesh position={[0, 0.84, -0.052]} rotation={[0, Math.PI, 0]}>
                  <planeGeometry args={[0.48, 0.54]} />
                  <meshStandardMaterial
                    color="#d8ecff"
                    emissive="#8fc6ff"
                    emissiveIntensity={doorHovered ? 1.5 : 0.9}
                    roughness={0.2}
                  />
                </mesh>
                <mesh position={[0, 0.84, -0.056]}>
                  <boxGeometry args={[0.5, 0.028, 0.02]} />
                  <meshStandardMaterial color="#f2ece0" roughness={0.45} />
                </mesh>
                <mesh position={[-0.08, 0.84, -0.056]}>
                  <boxGeometry args={[0.024, 0.56, 0.02]} />
                  <meshStandardMaterial color="#f2ece0" roughness={0.45} />
                </mesh>
                <mesh position={[0.08, 0.84, -0.056]}>
                  <boxGeometry args={[0.024, 0.56, 0.02]} />
                  <meshStandardMaterial color="#f2ece0" roughness={0.45} />
                </mesh>
                {[0.2, -0.4, -1.0].map((py, pi) => (
                  <mesh key={pi} position={[0, py, -0.048]}>
                    <boxGeometry args={[0.5, 0.46, 0.022]} />
                    <meshStandardMaterial color="#c4bbb0" roughness={0.6} />
                  </mesh>
                ))}
                <mesh position={[-0.27, -0.04, -0.075]}>
                  <boxGeometry args={[0.032, 0.16, 0.05]} />
                  <meshStandardMaterial color="#c8ced6" metalness={0.9} roughness={0.22} />
                </mesh>
              </group>
            </group>

            {/* Folha esquerda interna (creme-claro) */}
            <group ref={innerLeftDoorRef} position={[-0.76, 1.42, 0]}>
              <group position={[0.375, 0, 0]}>
                <mesh>
                  <boxGeometry args={[0.74, 2.8, 0.09]} />
                  <meshStandardMaterial
                    color={doorHovered ? '#f0e9dc' : '#ded6c8'}
                    roughness={0.55}
                    metalness={0.08}
                  />
                </mesh>
                <mesh position={[0, 0.84, -0.052]} rotation={[0, Math.PI, 0]}>
                  <planeGeometry args={[0.48, 0.54]} />
                  <meshStandardMaterial
                    color="#d8ecff"
                    emissive="#8fc6ff"
                    emissiveIntensity={doorHovered ? 1.5 : 0.9}
                    roughness={0.2}
                  />
                </mesh>
                <mesh position={[0, 0.84, -0.056]}>
                  <boxGeometry args={[0.5, 0.028, 0.02]} />
                  <meshStandardMaterial color="#f2ece0" roughness={0.45} />
                </mesh>
                <mesh position={[-0.08, 0.84, -0.056]}>
                  <boxGeometry args={[0.024, 0.56, 0.02]} />
                  <meshStandardMaterial color="#f2ece0" roughness={0.45} />
                </mesh>
                <mesh position={[0.08, 0.84, -0.056]}>
                  <boxGeometry args={[0.024, 0.56, 0.02]} />
                  <meshStandardMaterial color="#f2ece0" roughness={0.45} />
                </mesh>
                {[0.2, -0.4, -1.0].map((py, pi) => (
                  <mesh key={pi} position={[0, py, -0.048]}>
                    <boxGeometry args={[0.5, 0.46, 0.022]} />
                    <meshStandardMaterial color="#c4bbb0" roughness={0.6} />
                  </mesh>
                ))}
                <mesh position={[0.27, -0.04, -0.075]}>
                  <boxGeometry args={[0.032, 0.16, 0.05]} />
                  <meshStandardMaterial color="#c8ced6" metalness={0.9} roughness={0.22} />
                </mesh>
              </group>
            </group>
          </group>
        )}
      </group>

      {/* ============================================================
          7. CONSOLE CENTRAL DO 12º DOCTOR + MONITOR ÚNICO + TIME ROTOR + WHIRLIGIG OF TIME
         ============================================================ */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.72, 0.72, 0.9, 28, 1, true]} />
          <meshPhysicalMaterial
            color="#ffd4a8"
            transparent
            opacity={0.22}
            roughness={0.1}
            depthWrite={false}
          />
        </mesh>
        {rotorRodAngles.map((ang, i) => (
          <mesh key={i} position={[Math.sin(ang) * 0.34, 0.45, Math.cos(ang) * 0.34]}>
            <cylinderGeometry args={[0.055, 0.055, 0.86, 12]} />
            <meshStandardMaterial color="#ffbc52" emissive="#ff8518" emissiveIntensity={3.2} />
          </mesh>
        ))}

        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[1.05, 1.18, 0.12, 24]} />
          <meshStandardMaterial color="#6e6a66" metalness={0.75} roughness={0.34} />
        </mesh>

        {/* Corpo hexagonal do console em pewter/cinza-pedra mais claro */}
        <mesh position={[0, 0.92, 0]} rotation={[0, Math.PI / 6, 0]}>
          <cylinderGeometry args={[2.32, 1.32, 0.34, 6]} />
          <meshStandardMaterial color="#706d6a" metalness={0.72} roughness={0.34} />
        </mesh>
        <mesh position={[0, 1.14, 0]} rotation={[0, Math.PI / 6, 0]}>
          <cylinderGeometry args={[2.34, 2.34, 0.14, 6]} />
          <meshStandardMaterial color="#87837e" metalness={0.74} roughness={0.3} />
        </mesh>

        {/* Colar central com 24 LEDs azuis */}
        <mesh position={[0, 1.32, 0]} rotation={[0, Math.PI / 6, 0]}>
          <cylinderGeometry args={[1.02, 1.16, 0.24, 6]} />
          <meshStandardMaterial color="#58595e" metalness={0.78} roughness={0.3} />
        </mesh>
        {collarLeds.map((ang, i) => (
          <mesh key={i} position={[Math.sin(ang) * 1.07, 1.35, Math.cos(ang) * 1.07]}>
            <boxGeometry args={[0.04, 0.028, 0.04]} />
            <meshStandardMaterial color="#86c6ff" emissive="#54a2ff" emissiveIntensity={2.8} />
          </mesh>
        ))}

        {/* 6 Painéis únicos clicáveis */}
        {consoleSides.map((ang, idx) => {
          const panelProject = projects[idx];
          const isActive = selectedProjectId !== null && panelProject?.id === selectedProjectId;
          return (
            <group key={idx} rotation={[0, ang, 0]}>
              <group
                position={[0, 1.24, 1.56]}
                rotation={[0.24, 0, 0]}
                onClick={(e) => {
                  if (!interactive || !panelProject) return;
                  e.stopPropagation();
                  onSelectProject(panelProject.id);
                }}
              >
                <mesh>
                  <boxGeometry args={[1.46, 0.06, 0.88]} />
                  <meshStandardMaterial
                    color={isActive ? '#968f86' : '#85827e'}
                    metalness={0.72}
                    roughness={0.34}
                  />
                </mesh>
                {isActive && (
                  <mesh position={[0, 0.036, 0.43]}>
                    <boxGeometry args={[1.38, 0.02, 0.025]} />
                    <meshStandardMaterial
                      color={panelProject.accentColor}
                      emissive={panelProject.accentColor}
                      emissiveIntensity={2.8}
                    />
                  </mesh>
                )}
                <AuthenticPanelDetails panelIndex={idx} textures={textures} active={isActive} />
              </group>
            </group>
          );
        })}

        <SingleSwingingMonitor
          project={selectedProject}
          projectIndex={selectedIndex >= 0 ? selectedIndex : 0}
          targetAngle={monitorTargetAngle}
          interactive={interactive}
          onClickMonitor={() => {
            if (selectedProject) {
              window.open(selectedProject.url, '_blank', 'noopener,noreferrer');
            } else if (projects[0]) {
              onSelectProject(projects[0].id);
            }
          }}
        />

        {/* Coluna central de vidro + tubos laranja brilhantes */}
        <mesh position={[0, 2.88, 0]}>
          <cylinderGeometry args={[0.74, 0.74, 2.9, 32, 1, true]} />
          <meshPhysicalMaterial
            color="#ffe4c4"
            transparent
            opacity={0.2}
            roughness={0.07}
            metalness={0.14}
            clearcoat={1}
            clearcoatRoughness={0.06}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 1.45, 0]}>
          <cylinderGeometry args={[0.84, 0.9, 0.14, 28]} />
          <meshStandardMaterial color="#6e6b68" metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[0, 4.32, 0]}>
          <cylinderGeometry args={[0.92, 0.82, 0.18, 28]} />
          <meshStandardMaterial color="#968f87" metalness={0.74} roughness={0.28} />
        </mesh>

        <group ref={lowerRodsRef}>
          {rotorRodAngles.map((ang, i) => (
            <mesh key={i} position={[Math.sin(ang) * 0.34, 2.22, Math.cos(ang) * 0.34]}>
              <cylinderGeometry args={[0.062, 0.062, 1.28, 12]} />
              <meshStandardMaterial color="#ffc45c" emissive="#ff8818" emissiveIntensity={3.6} />
            </mesh>
          ))}
        </group>
        <group ref={upperRodsRef}>
          {rotorRodAngles.map((ang, i) => (
            <mesh key={i} position={[Math.sin(ang + 0.52) * 0.34, 3.55, Math.cos(ang + 0.52) * 0.34]}>
              <cylinderGeometry args={[0.062, 0.062, 1.28, 12]} />
              <meshStandardMaterial color="#ffd070" emissive="#ff9220" emissiveIntensity={3.6} />
            </mesh>
          ))}
        </group>

        <mesh position={[0, 2.88, 0]}>
          <sphereGeometry args={[0.24, 18, 18]} />
          <meshStandardMaterial color="#fff9e0" emissive="#ffc85a" emissiveIntensity={3.8} />
        </mesh>

        {/* Funil dourado-claro canelado + 3 tambores claros pedra/metal do Whirligig of Time */}
        <group position={[0, 4.92, 0]}>
          <mesh>
            <cylinderGeometry args={[2.08, 0.86, 1.05, 36]} />
            <meshStandardMaterial color="#b59468" metalness={0.62} roughness={0.34} />
          </mesh>
          {coneFlutes.map((ang, i) => (
            <group key={i} rotation={[0, ang, 0]}>
              <mesh position={[0, 0, 1.48]} rotation={[0.86, 0, 0]}>
                <boxGeometry args={[0.032, 1.62, 0.04]} />
                <meshStandardMaterial color="#594735" metalness={0.75} roughness={0.4} />
              </mesh>
            </group>
          ))}
        </group>

        <group ref={tier1Ref} position={[0, 5.66, 0]}>
          <mesh>
            <cylinderGeometry args={[2.22, 2.22, 0.52, 36]} />
            <meshStandardMaterial map={textures.whirligig} metalness={0.42} roughness={0.42} />
          </mesh>
          {tierBulbs.t1.map((ang, i) => (
            <mesh key={i} position={[Math.sin(ang) * 2.08, -0.27, Math.cos(ang) * 2.08]}>
              <cylinderGeometry args={[0.085, 0.085, 0.04, 10]} />
              <meshStandardMaterial color="#fff9e2" emissive="#ffde8a" emissiveIntensity={3.2} />
            </mesh>
          ))}
        </group>

        <group ref={tier2Ref} position={[0, 6.22, 0]}>
          <mesh>
            <cylinderGeometry args={[2.76, 2.76, 0.56, 36]} />
            <meshStandardMaterial map={textures.whirligig} metalness={0.42} roughness={0.42} />
          </mesh>
          {tierBulbs.t2.map((ang, i) => (
            <mesh key={i} position={[Math.sin(ang) * 2.54, -0.29, Math.cos(ang) * 2.54]}>
              <cylinderGeometry args={[0.09, 0.09, 0.04, 10]} />
              <meshStandardMaterial color="#fff9e2" emissive="#ffde8a" emissiveIntensity={3.2} />
            </mesh>
          ))}
        </group>

        <group ref={tier3Ref} position={[0, 6.82, 0]}>
          <mesh>
            <cylinderGeometry args={[3.32, 3.32, 0.62, 36]} />
            <meshStandardMaterial map={textures.whirligig} metalness={0.42} roughness={0.42} />
          </mesh>
          {tierBulbs.t3.map((ang, i) => (
            <mesh key={i} position={[Math.sin(ang) * 3.06, -0.32, Math.cos(ang) * 3.06]}>
              <cylinderGeometry args={[0.095, 0.095, 0.04, 10]} />
              <meshStandardMaterial color="#fff9e2" emissive="#ffde8a" emissiveIntensity={3.2} />
            </mesh>
          ))}
        </group>
      </group>

      <Sparkles
        count={70}
        scale={[14, 7.5, 14]}
        position={[0, 2.6, 0]}
        size={2.0}
        speed={0.26}
        opacity={0.35}
        color="#ffca7a"
      />
    </group>
  );
}
