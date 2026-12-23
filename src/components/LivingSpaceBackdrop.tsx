import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Gera textura realista de exoplaneta distante (bandas atmosféricas azul-douradas + nuvens sutis).
 */
function createDistantPlanetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#10203a');
  grad.addColorStop(0.22, '#24456e');
  grad.addColorStop(0.38, '#5b7ea1');
  grad.addColorStop(0.52, '#a89684');
  grad.addColorStop(0.68, '#38587a');
  grad.addColorStop(0.84, '#1b3152');
  grad.addColorStop(1, '#0c1628');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Faixas sutis de nuvens atmosféricas
  for (let i = 0; i < 45; i++) {
    const y = Math.random() * 256;
    const h = 2 + Math.random() * 7;
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(235, 215, 190, 0.12)' : 'rgba(130, 185, 240, 0.11)';
    ctx.fillRect(0, y, 512, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Gera textura translúcida para anéis planetários finos.
 */
function createPlanetRingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 32);

  for (let x = 0; x < 512; x++) {
    const t = x / 512;
    const edgeFade = Math.sin(t * Math.PI);
    const band =
      0.45 +
      0.35 * Math.sin(t * 42) +
      0.2 * Math.cos(t * 95);
    const alpha = Math.max(0, Math.min(0.62, edgeFade * band * 0.65));
    ctx.fillStyle = `rgba(218, 206, 190, ${alpha})`;
    ctx.fillRect(x, 0, 1, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Gera textura de cauda luminosa para cometas/estrelas cadentes.
 */
function createCometTailTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 32);

  const grad = ctx.createLinearGradient(0, 16, 256, 16);
  grad.addColorStop(0, 'rgba(120, 195, 255, 0)');
  grad.addColorStop(0.55, 'rgba(165, 220, 255, 0.35)');
  grad.addColorStop(0.88, 'rgba(235, 248, 255, 0.85)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 1)');

  const vGrad = ctx.createRadialGradient(246, 16, 1, 246, 16, 15);
  vGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  vGrad.addColorStop(0.5, 'rgba(180, 228, 255, 0.7)');
  vGrad.addColorStop(1, 'rgba(120, 195, 255, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 13, 250, 6);
  ctx.fillStyle = vGrad;
  ctx.beginPath();
  ctx.arc(246, 16, 12, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface CometState {
  active: boolean;
  startX: number;
  startY: number;
  vx: number;
  vy: number;
  age: number;
  duration: number;
  cooldown: number;
  length: number;
}

/**
 * Estrelas vivas em GLSL: piscando em fases individuais e se deslocando suavemente no espaço.
 */
function TwinklingDriftingStars() {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const count = 680;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);

    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#cfe4ff'),
      new THREE.Color('#ffe8c4'),
      new THREE.Color('#9fc8ff'),
      new THREE.Color('#ffd39e'),
    ];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 26 + 1.8;
      positions[i * 3 + 2] = -14 - Math.random() * 3.2;

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      sizes[i] = 1.6 + Math.pow(Math.random(), 3.2) * 8.5;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.8 + Math.random() * 2.8;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    return geo;
  }, []);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    }),
    []
  );

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <points geometry={geometry} renderOrder={-8}>
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={uniforms}
        vertexShader={`
          attribute vec3 aColor;
          attribute float aSize;
          attribute float aPhase;
          attribute float aSpeed;
          uniform float uTime;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vTwinkle;

          void main() {
            vec3 pos = position;
            // Deriva contínua suave da direita para a esquerda com wrap invisível
            float drift = mod(pos.x + 22.0 - uTime * (0.14 + aSize * 0.015), 44.0) - 22.0;
            pos.x = drift;
            pos.y += sin(uTime * 0.18 + aPhase) * 0.08;

            vColor = aColor;
            // Cintilação natural (twinkling) em frequências distintas por estrela
            float tw = 0.48 + 0.52 * sin(uTime * aSpeed + aPhase) * cos(uTime * aSpeed * 0.43 + aPhase);
            vTwinkle = clamp(tw, 0.15, 1.0);

            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = aSize * uPixelRatio * (16.0 / -mvPosition.z) * (0.78 + 0.32 * vTwinkle);
            gl_Position = projectionMatrix * mvPosition;
          }
        `}
        fragmentShader={`
          varying vec3 vColor;
          varying float vTwinkle;

          void main() {
            vec2 uv = gl_PointCoord - vec2(0.5);
            float d = length(uv);
            if (d > 0.5) discard;

            // Núcleo pontual + brilho cruzado estilo telescópio espacial
            float core = exp(-d * 10.5);
            float spikeX = exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 6.5) * 0.55;
            float spikeY = exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 6.5) * 0.55;
            float alpha = clamp((core + spikeX + spikeY) * vTwinkle, 0.0, 1.0);

            gl_FragColor = vec4(vColor * (1.15 + core * 0.6), alpha);
          }
        `}
      />
    </points>
  );
}

/**
 * Cometas / estrelas cadentes ocasionais cruzando o céu profundo em ângulos naturais.
 */
function OccasionalComets() {
  const cometMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const tailTex = useMemo(() => createCometTailTexture(), []);

  useEffect(() => {
    return () => tailTex.dispose();
  }, [tailTex]);

  const cometsRef = useRef<CometState[]>([
    { active: false, startX: 0, startY: 0, vx: 0, vy: 0, age: 0, duration: 1.5, cooldown: 1.8, length: 2.6 },
    { active: false, startX: 0, startY: 0, vx: 0, vy: 0, age: 0, duration: 1.8, cooldown: 5.5, length: 2.1 },
  ]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    cometsRef.current.forEach((c, idx) => {
      const mesh = cometMeshRefs.current[idx];
      if (!mesh) return;

      if (!c.active) {
        c.cooldown -= dt;
        mesh.visible = false;
        if (c.cooldown <= 0) {
          const fromLeft = Math.random() > 0.5;
          c.active = true;
          c.age = 0;
          c.duration = 1.4 + Math.random() * 1.1;
          c.startX = fromLeft ? -13 - Math.random() * 4 : 13 + Math.random() * 4;
          c.startY = 3.2 + Math.random() * 5.2;
          const speed = 12 + Math.random() * 7;
          const angle = fromLeft
            ? -0.22 - Math.random() * 0.35
            : Math.PI + 0.22 + Math.random() * 0.35;
          c.vx = Math.cos(angle) * speed;
          c.vy = Math.sin(angle) * speed;
          c.length = 2.0 + Math.random() * 1.6;
        }
        return;
      }

      c.age += dt;
      if (c.age >= c.duration) {
        c.active = false;
        c.cooldown = 3.6 + Math.random() * 5.5;
        mesh.visible = false;
        return;
      }

      const progress = c.age / c.duration;
      const fade = Math.sin(progress * Math.PI);
      mesh.visible = true;
      mesh.position.set(c.startX + c.vx * c.age, c.startY + c.vy * c.age, -13.4 - idx * 0.4);
      mesh.rotation.z = Math.atan2(c.vy, c.vx);
      mesh.scale.set(c.length, 0.16, 1);

      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = fade * 0.92;
    });
  });

  return (
    <group>
      {[0, 1].map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            cometMeshRefs.current[idx] = el;
          }}
          visible={false}
          renderOrder={-7}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={tailTex}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Planeta distante com anéis translúcidos deslizando lentamente ao fundo.
 */
function DistantRingedPlanet() {
  const groupRef = useRef<THREE.Group>(null);
  const sphereRef = useRef<THREE.Mesh>(null);

  const planetTex = useMemo(() => createDistantPlanetTexture(), []);
  const ringTex = useMemo(() => createPlanetRingTexture(), []);

  useEffect(() => {
    return () => {
      planetTex.dispose();
      ringTex.dispose();
    };
  }, [planetTex, ringTex]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (sphereRef.current) {
      sphereRef.current.rotation.y += delta * 0.025;
    }
    if (groupRef.current) {
      // Movimento orbital ultrassutil ao longo do tempo
      groupRef.current.position.x = -8.6 + Math.sin(t * 0.03) * 0.85;
      groupRef.current.position.y = 4.9 + Math.cos(t * 0.025) * 0.35;
    }
  });

  return (
    <group ref={groupRef} position={[-8.6, 4.9, -15.2]} rotation={[0.28, 0.15, -0.32]}>
      <mesh ref={sphereRef}>
        <sphereGeometry args={[1.38, 36, 36]} />
        <meshStandardMaterial
          map={planetTex}
          roughness={0.85}
          metalness={0.05}
          emissive="#1a3254"
          emissiveIntensity={0.22}
        />
      </mesh>
      {/* Anéis planetários delicados */}
      <mesh rotation={[Math.PI * 0.48, 0, 0]}>
        <ringGeometry args={[1.72, 2.78, 64]} />
        <meshBasicMaterial
          map={ringTex}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/**
 * Fundo espacial cinematográfico vivo:
 * - Foto real JWST Deep Field com deriva suave
 * - 680 estrelas cintilando e deslizando em camadas
 * - Cometas ocasionais cruzando o espaço
 * - Exoplaneta distante com anéis em órbita lenta
 */
export function LivingSpaceBackdrop() {
  const texture = useTexture('/images/space-backdrop.jpg');
  const meshRef = useRef<THREE.Mesh>(null);
  const { camera, viewport } = useThree();

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
  }, [texture]);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;

    const backdropZ = -19;
    const vp = viewport.getCurrentViewport(camera, [0, 1.75, backdropZ]);
    const img = texture.image as HTMLImageElement | undefined;
    const imgAspect = img && img.width && img.height ? img.width / img.height : 16 / 9;
    const vpAspect = vp.width / vp.height;

    const overscan = 1.22;
    let w = vp.width * overscan;
    let h = vp.height * overscan;
    if (vpAspect > imgAspect) {
      h = w / imgAspect;
    } else {
      w = h * imgAspect;
    }

    meshRef.current.scale.set(w, h, 1);

    const targetX = -state.pointer.x * 0.4 + Math.sin(t * 0.06) * 0.55;
    const targetY = 1.75 - state.pointer.y * 0.24 + Math.cos(t * 0.05) * 0.25;
    meshRef.current.position.x = THREE.MathUtils.lerp(meshRef.current.position.x, targetX, delta * 1.5);
    meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, targetY, delta * 1.5);
  });

  return (
    <group>
      <mesh ref={meshRef} position={[0, 1.75, -19]} renderOrder={-10}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={texture} toneMapped={false} fog={false} depthWrite={false} />
      </mesh>
      <TwinklingDriftingStars />
      <OccasionalComets />
      <DistantRingedPlanet />
    </group>
  );
}
