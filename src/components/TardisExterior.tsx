import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshPortalMaterial, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import {
  createPullToOpenTexture,
  createStJohnBadgeTexture,
  createTardisWoodTexture,
  createTopSignTexture,
} from '../textures/proceduralTextures';
import type { ScenePhase } from '../types';
import { CapaldiConsoleRoom } from './CapaldiConsoleRoom';
import type { PortfolioProject } from '../data/projects';

interface TardisExteriorProps {
  phase: ScenePhase;
  doorProgress: number; // 0 = fechado, 1 = aberto para dentro
  portalBlend: number; // 0 = portal apenas na moldura da porta, 1 = tela cheia
  materializeProgress: number; // 0..1
  onClickTardis: () => void;
  projects: PortfolioProject[];
  selectedProjectId: string | null;
  onSelectProject: (id: string) => void;
}

/**
 * Avalia a curva clássica de materialização da TARDIS (3 ondas "vworp").
 */
function getMaterializeOpacity(t: number): { opacity: number; lampPulse: number; vortexStrength: number } {
  if (t >= 1) return { opacity: 1, lampPulse: 0.45, vortexStrength: 0 };
  if (t <= 0) return { opacity: 0.02, lampPulse: 0.1, vortexStrength: 1 };

  // 3 pulsos crescentes até solidificar em t = 1
  const wave = Math.sin(t * Math.PI * 5.5);
  const envelope = Math.pow(t, 0.72);
  const oscillation = (1 - t) * 0.28 * wave;
  const opacity = THREE.MathUtils.clamp(envelope + oscillation, 0.04, 1);
  const lampPulse = 0.6 + Math.abs(Math.sin(t * Math.PI * 6)) * 2.6 * (1 - t * 0.45);
  const vortexStrength = Math.sin(t * Math.PI);

  return { opacity, lampPulse, vortexStrength };
}

function WindowPane({
  position,
  opacity,
  warmGlow,
}: {
  position: [number, number, number];
  opacity: number;
  warmGlow: number;
}) {
  return (
    <group position={position}>
      {/* Vidro iluminado internamente */}
      <mesh>
        <planeGeometry args={[0.42, 0.54]} />
        <meshStandardMaterial
          color="#fff4d6"
          emissive="#ffcf78"
          emissiveIntensity={warmGlow}
          roughness={0.25}
          transparent
          opacity={opacity}
        />
      </mesh>
      {/* Grades (6 vidraças clássicas: 3x2) */}
      <mesh position={[0, 0, 0.008]}>
        <boxGeometry args={[0.44, 0.026, 0.02]} />
        <meshStandardMaterial color="#e8edf5" roughness={0.4} transparent opacity={opacity} />
      </mesh>
      <mesh position={[-0.072, 0, 0.008]}>
        <boxGeometry args={[0.022, 0.56, 0.02]} />
        <meshStandardMaterial color="#e8edf5" roughness={0.4} transparent opacity={opacity} />
      </mesh>
      <mesh position={[0.072, 0, 0.008]}>
        <boxGeometry args={[0.022, 0.56, 0.02]} />
        <meshStandardMaterial color="#e8edf5" roughness={0.4} transparent opacity={opacity} />
      </mesh>
      {/* Moldura externa branca */}
      <mesh position={[0, 0.275, 0.008]}>
        <boxGeometry args={[0.46, 0.028, 0.024]} />
        <meshStandardMaterial color="#dce4f0" roughness={0.45} transparent opacity={opacity} />
      </mesh>
      <mesh position={[0, -0.275, 0.008]}>
        <boxGeometry args={[0.46, 0.028, 0.024]} />
        <meshStandardMaterial color="#dce4f0" roughness={0.45} transparent opacity={opacity} />
      </mesh>
    </group>
  );
}

export function TardisExterior({
  phase,
  doorProgress,
  portalBlend,
  materializeProgress,
  onClickTardis,
  projects,
  selectedProjectId,
  onSelectProject,
}: TardisExteriorProps) {
  const rootRef = useRef<THREE.Group>(null);
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const vortexRingRef = useRef<THREE.Mesh>(null);
  const lampLightRef = useRef<THREE.PointLight>(null);
  const lampMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const spillLightRef = useRef<THREE.PointLight>(null);
  const [hovered, setHovered] = useState(false);

  const textures = useMemo(() => {
    return {
      wood: createTardisWoodTexture(),
      topSign: createTopSignTexture(),
      pullToOpen: createPullToOpenTexture(),
      stJohn: createStJohnBadgeTexture(),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  useEffect(() => {
    document.body.style.cursor = hovered && phase === 'ready' ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered, phase]);

  const { opacity, lampPulse, vortexStrength } = getMaterializeOpacity(materializeProgress);

  // Animação contínua de flutuação espacial sutil, portas abrindo/fechando e luzes
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (rootRef.current) {
      if (phase === 'materializing') {
        rootRef.current.position.y = Math.sin(t * 5.2) * 0.03 * (1 - materializeProgress);
        rootRef.current.rotation.y = Math.sin(t * 2.0) * 0.05 * (1 - materializeProgress);
        rootRef.current.rotation.z = Math.sin(t * 1.4) * 0.025 * (1 - materializeProgress);
      } else if (phase === 'ready') {
        // Flutuação suave em gravidade zero no espaço profundo
        rootRef.current.position.y = Math.sin(t * 1.15) * 0.055;
        rootRef.current.rotation.y = Math.sin(t * 0.55) * 0.045;
        rootRef.current.rotation.z = Math.cos(t * 0.72) * 0.018;
      } else {
        rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, 0, delta * 5);
        rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, 0, delta * 6);
        rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, 0, delta * 6);
      }
    }

    // As portas da TARDIS abrem PARA DENTRO (detalhe icônico de Doctor Who!)
    const easedDoor = THREE.MathUtils.smoothstep(doorProgress, 0, 1);
    if (leftDoorRef.current) {
      leftDoorRef.current.rotation.y = easedDoor * 1.72;
    }
    if (rightDoorRef.current) {
      rightDoorRef.current.rotation.y = -easedDoor * 1.72;
    }

    if (vortexRingRef.current) {
      vortexRingRef.current.rotation.z += delta * (phase === 'materializing' ? 2.4 : 0.35);
      vortexRingRef.current.rotation.y += delta * 0.25;
    }

    if (lampLightRef.current) {
      const hoverBoost = hovered && phase === 'ready' ? 1.0 : 0;
      const pulse =
        phase === 'materializing'
          ? lampPulse * 2.2
          : 1.4 + Math.sin(t * 2.2) * 0.35 + hoverBoost;
      lampLightRef.current.intensity = pulse;
    }

    if (lampMatRef.current) {
      const hoverBoost = hovered && phase === 'ready' ? 1.2 : 0;
      lampMatRef.current.emissiveIntensity =
        phase === 'materializing' ? lampPulse * 2.4 : 1.8 + Math.sin(t * 2.2) * 0.4 + hoverBoost;
    }

    // Luz âmbar quente escapando do interior do 12º Doctor quando as portas abrem
    if (spillLightRef.current) {
      spillLightRef.current.intensity = easedDoor * 5.5;
    }
  });

  const blueMatProps = {
    map: textures.wood,
    color: hovered && phase === 'ready' ? '#174885' : '#103566',
    roughness: 0.62,
    metalness: 0.14,
    transparent: opacity < 0.995,
    opacity,
  };

  const darkTrimProps = {
    color: '#0a2244',
    roughness: 0.55,
    metalness: 0.2,
    transparent: opacity < 0.995,
    opacity,
  };

  const windowGlow = 0.65 + doorProgress * 0.9;

  return (
    <group>
      {/* Anel energético de vórtice durante a materialização */}
      {vortexStrength > 0.02 && (
        <group position={[0, 1.5, 0]}>
          <mesh ref={vortexRingRef} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.55, 0.045, 16, 64]} />
            <meshBasicMaterial
              color="#63c8ff"
              transparent
              opacity={vortexStrength * 0.65}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          <Sparkles
            count={90}
            scale={[3.4, 4.2, 3.4]}
            size={4.5}
            speed={1.8}
            opacity={vortexStrength * 0.9}
            color="#8fd8ff"
          />
        </group>
      )}

      {/* Grupo principal da TARDIS */}
      <group
        ref={rootRef}
        onClick={(e) => {
          e.stopPropagation();
          onClickTardis();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* Base em dois degraus */}
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.82, 0.12, 1.82]} />
          <meshStandardMaterial {...darkTrimProps} />
        </mesh>
        <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.68, 0.08, 1.68]} />
          <meshStandardMaterial {...blueMatProps} />
        </mesh>

        {/* 4 Pilares de canto */}
        {[
          [-0.72, 1.58, 0.72],
          [0.72, 1.58, 0.72],
          [-0.72, 1.58, -0.72],
          [0.72, 1.58, -0.72],
        ].map((pos, idx) => (
          <mesh key={idx} position={pos as [number, number, number]} castShadow receiveShadow>
            <boxGeometry args={[0.17, 2.78, 0.17]} />
            <meshStandardMaterial {...blueMatProps} />
          </mesh>
        ))}

        {/* Parede traseira + laterais esquerda e direita (fechadas com painéis e janelas) */}
        {[
          { pos: [0, 1.58, -0.68] as [number, number, number], rotY: Math.PI },
          { pos: [-0.68, 1.58, 0] as [number, number, number], rotY: -Math.PI / 2 },
          { pos: [0.68, 1.58, 0] as [number, number, number], rotY: Math.PI / 2 },
        ].map((wall, idx) => (
          <group key={idx} position={wall.pos} rotation={[0, wall.rotY, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.28, 2.74, 0.08]} />
              <meshStandardMaterial {...blueMatProps} />
            </mesh>
            {/* Moldura vertical central */}
            <mesh position={[0, 0, 0.045]}>
              <boxGeometry args={[0.07, 2.72, 0.025]} />
              <meshStandardMaterial {...darkTrimProps} />
            </mesh>
            {/* Janelas superiores */}
            <WindowPane position={[-0.31, 0.88, 0.048]} opacity={opacity} warmGlow={windowGlow} />
            <WindowPane position={[0.31, 0.88, 0.048]} opacity={opacity} warmGlow={windowGlow} />
            {/* Painéis rebaixados inferiores (3 linhas x 2 colunas) */}
            {[-0.95, -0.34, 0.27].map((py, r) =>
              [-0.31, 0.31].map((px, c) => (
                <mesh key={`${r}-${c}`} position={[px, py, 0.044]}>
                  <boxGeometry args={[0.42, 0.48, 0.018]} />
                  <meshStandardMaterial {...darkTrimProps} />
                </mesh>
              ))
            )}
          </group>
        ))}

        {/* PORTAL "BIGGER ON THE INSIDE" — worldUnits={true} mantém coordenadas idênticas ao mundo (sem deslocar +1.56 em Y!) */}
        {(phase === 'opening' || phase === 'entering' || phase === 'closing') && (
          <mesh position={[0, 1.56, -0.02]}>
            <planeGeometry args={[1.34, 2.74]} />
            <MeshPortalMaterial
              blend={portalBlend}
              resolution={1024}
              blur={0}
              worldUnits={true}
            >
              {/* Alinhado em [0, -0.36, -8.8]: o patamar de 2 degraus da porta (y=+0.36) coincide exatamente com y=0 da porta externa! */}
              <Suspense fallback={null}>
                <CapaldiConsoleRoom
                  position={[0, -0.36, -8.8]}
                  projects={projects}
                  selectedProjectId={selectedProjectId}
                  onSelectProject={onSelectProject}
                  interactive={false}
                  hideEntranceDoor={true}
                />
              </Suspense>
            </MeshPortalMaterial>
          </mesh>
        )}

        {/* Luz âmbar quente vazando pela porta ao abrir */}
        <pointLight
          ref={spillLightRef}
          position={[0, 1.65, 1.15]}
          color="#ffaa4c"
          intensity={0}
          distance={8}
          decay={2}
        />

        {/* PORTA FRONTAL ESQUERDA (dobradiça em x = -0.63, abre PARA DENTRO) */}
        <group ref={leftDoorRef} position={[-0.63, 1.58, 0.68]}>
          <group position={[0.315, 0, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.625, 2.74, 0.075]} />
              <meshStandardMaterial {...blueMatProps} />
            </mesh>
            {/* Janela superior */}
            <WindowPane position={[0, 0.88, 0.044]} opacity={opacity} warmGlow={windowGlow} />
            {/* Placa branca personalizada "PORTFOLIO HUB / CLICK TO OPEN" */}
            <mesh position={[0, 0.25, 0.046]}>
              <planeGeometry args={[0.42, 0.5]} />
              <meshStandardMaterial
                map={textures.pullToOpen}
                roughness={0.38}
                emissive="#fff6e0"
                emissiveIntensity={0.14}
                transparent
                opacity={opacity}
              />
            </mesh>
            {/* Painéis inferiores */}
            <mesh position={[0, -0.36, 0.042]}>
              <boxGeometry args={[0.44, 0.48, 0.018]} />
              <meshStandardMaterial {...darkTrimProps} />
            </mesh>
            <mesh position={[0, -0.96, 0.042]}>
              <boxGeometry args={[0.44, 0.48, 0.018]} />
              <meshStandardMaterial {...darkTrimProps} />
            </mesh>
            {/* Maçaneta discreta */}
            <mesh position={[0.24, -0.05, 0.06]}>
              <boxGeometry args={[0.03, 0.14, 0.045]} />
              <meshStandardMaterial color="#cfd8e6" metalness={0.85} roughness={0.25} transparent opacity={opacity} />
            </mesh>
          </group>
        </group>

        {/* PORTA FRONTAL DIREITA (dobradiça em x = +0.63, abre PARA DENTRO) */}
        <group ref={rightDoorRef} position={[0.63, 1.58, 0.68]}>
          <group position={[-0.315, 0, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.625, 2.74, 0.075]} />
              <meshStandardMaterial {...blueMatProps} />
            </mesh>
            {/* Janela superior */}
            <WindowPane position={[0, 0.88, 0.044]} opacity={opacity} warmGlow={windowGlow} />
            {/* Emblema circular St. John Ambulance */}
            <mesh position={[0, 0.26, 0.047]}>
              <planeGeometry args={[0.28, 0.28]} />
              <meshStandardMaterial
                map={textures.stJohn}
                transparent
                opacity={opacity}
                roughness={0.4}
              />
            </mesh>
            {/* Fechadura Yale metálica + maçaneta */}
            <mesh position={[-0.22, 0.03, 0.055]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.034, 0.034, 0.03, 16]} />
              <meshStandardMaterial color="#d8dee9" metalness={0.9} roughness={0.2} transparent opacity={opacity} />
            </mesh>
            <mesh position={[-0.24, -0.14, 0.06]}>
              <boxGeometry args={[0.03, 0.14, 0.045]} />
              <meshStandardMaterial color="#cfd8e6" metalness={0.85} roughness={0.25} transparent opacity={opacity} />
            </mesh>
            {/* Painéis inferiores */}
            <mesh position={[0, -0.36, 0.042]}>
              <boxGeometry args={[0.44, 0.48, 0.018]} />
              <meshStandardMaterial {...darkTrimProps} />
            </mesh>
            <mesh position={[0, -0.96, 0.042]}>
              <boxGeometry args={[0.44, 0.48, 0.018]} />
              <meshStandardMaterial {...darkTrimProps} />
            </mesh>
          </group>
        </group>

        {/* CAIXA DO LETREIRO SUPERIOR ("ARTUR GUIMARAES · PORTFOLIO HUB · WELCOME!") */}
        <group position={[0, 3.06, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.7, 0.28, 1.7]} />
            <meshStandardMaterial {...darkTrimProps} />
          </mesh>

          {/* 4 faces do letreiro retroiluminado */}
          {[
            { pos: [0, 0, 0.855] as [number, number, number], rotY: 0 },
            { pos: [0, 0, -0.855] as [number, number, number], rotY: Math.PI },
            { pos: [-0.855, 0, 0] as [number, number, number], rotY: -Math.PI / 2 },
            { pos: [0.855, 0, 0] as [number, number, number], rotY: Math.PI / 2 },
          ].map((face, idx) => (
            <mesh key={idx} position={face.pos} rotation={[0, face.rotY, 0]}>
              <planeGeometry args={[1.56, 0.23]} />
              <meshStandardMaterial
                map={textures.topSign}
                emissiveMap={textures.topSign}
                emissive="#fff4db"
                emissiveIntensity={1.35}
                roughness={0.25}
                transparent
                opacity={opacity}
              />
            </mesh>
          ))}
        </group>

        {/* TETO ESCALONADO PIRAMIDAL */}
        <mesh position={[0, 3.25, 0]} castShadow>
          <boxGeometry args={[1.54, 0.12, 1.54]} />
          <meshStandardMaterial {...blueMatProps} />
        </mesh>
        <mesh position={[0, 3.36, 0]} castShadow>
          <boxGeometry args={[1.26, 0.11, 1.26]} />
          <meshStandardMaterial {...blueMatProps} />
        </mesh>
        <mesh position={[0, 3.45, 0]} castShadow>
          <boxGeometry args={[0.88, 0.08, 0.88]} />
          <meshStandardMaterial {...darkTrimProps} />
        </mesh>

        {/* LANTERNA FRESNEL NO TOPO DA TARDIS */}
        <group position={[0, 3.63, 0]}>
          {/* Base da lanterna */}
          <mesh position={[0, -0.11, 0]}>
            <cylinderGeometry args={[0.16, 0.19, 0.06, 16]} />
            <meshStandardMaterial {...darkTrimProps} />
          </mesh>
          {/* Cilindro de vidro luminoso */}
          <mesh>
            <cylinderGeometry args={[0.115, 0.115, 0.22, 20]} />
            <meshStandardMaterial
              ref={lampMatRef}
              color="#fff9e8"
              emissive="#ffe3a3"
              emissiveIntensity={1.8}
              roughness={0.15}
              transparent
              opacity={Math.min(1, opacity * 1.15)}
            />
          </mesh>
          {/* 4 hastes da gaiola da lanterna */}
          {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, i) => (
            <mesh key={i} position={[Math.cos(ang) * 0.13, 0, Math.sin(ang) * 0.13]}>
              <cylinderGeometry args={[0.01, 0.01, 0.24, 6]} />
              <meshStandardMaterial {...darkTrimProps} />
            </mesh>
          ))}
          {/* Chapéu superior da lanterna */}
          <mesh position={[0, 0.135, 0]}>
            <coneGeometry args={[0.17, 0.09, 16]} />
            <meshStandardMaterial {...darkTrimProps} />
          </mesh>
          <pointLight
            ref={lampLightRef}
            position={[0, 0.05, 0]}
            color="#ffe9b8"
            intensity={1.6}
            distance={11}
            decay={2}
          />
        </group>
      </group>
    </group>
  );
}
