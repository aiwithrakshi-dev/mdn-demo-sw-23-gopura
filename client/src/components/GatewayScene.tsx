/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import ErrorBoundary from "./ErrorBoundary";

type ScenePalette = {
  bg: string;
  surface: string;
  surface2: string;
  line: string;
  ink: string;
  ink2: string;
  illumination: string;
  shadow: string;
  primary: string;
  limit: string;
};

type Tilt = { x: number; y: number };

type GatewayCanvasProps = {
  label: string;
  tilt: Tilt;
};

export interface GatewaySceneProps {
  /** Accessible description for the scene and its SVG fallback. */
  label?: string;
  /** Optional consumer-owned fallback. The default is the token-coloured SVG gateway. */
  fallback?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** CSS aspect-ratio value. The component defaults to a wide 4:3 stage. */
  aspectRatio?: CSSProperties["aspectRatio"];
}

const DEFAULT_LABEL =
  "Five-tier stylised granite gateway with a warm turmeric doorway";
const MAX_TILT = Math.PI / 30;
const PACKET_COUNT = 8;
const MODEL_BASE_Y = -1.05;
const FLOOR_OFFSET_Y = -0.03;

function tokenValue(name: string): string {
  if (typeof document === "undefined") return `var(${name})`;
  return (
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
    `var(${name})`
  );
}

function readScenePalette(): ScenePalette {
  return {
    bg: tokenValue("--bg"),
    surface: tokenValue("--surface"),
    surface2: tokenValue("--surface-2"),
    line: tokenValue("--line"),
    ink: tokenValue("--ink"),
    ink2: tokenValue("--ink-2"),
    illumination: tokenValue(
      typeof document !== "undefined" &&
        document.documentElement.classList.contains("light")
        ? "--surface"
        : "--ink"
    ),
    shadow: tokenValue(
      typeof document !== "undefined" &&
        document.documentElement.classList.contains("light")
        ? "--ink"
        : "--bg"
    ),
    primary: tokenValue("--primary"),
    limit: tokenValue("--limit"),
  };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function GatewayFallback({ label }: { label: string }) {
  return (
    <svg
      viewBox="0 0 320 240"
      width="320"
      height="240"
      role="img"
      aria-label={label}
      preserveAspectRatio="xMidYMid meet"
      style={{ display: "block", width: "100%", height: "100%" }}
    >
      <title>{label}</title>
      <path d="M22 211h276" fill="none" stroke="var(--line)" strokeWidth="2" />
      <path
        d="M56 194h208v17H56z"
        fill="var(--surface-2)"
        stroke="var(--line)"
        strokeWidth="2"
      />
      <path
        d="M72 166h176v28H72z"
        fill="var(--surface)"
        stroke="var(--line)"
        strokeWidth="2"
      />
      <path
        d="M88 138h144v28H88z"
        fill="var(--surface)"
        stroke="var(--line)"
        strokeWidth="2"
      />
      <path
        d="M104 110h112v28H104z"
        fill="var(--surface)"
        stroke="var(--line)"
        strokeWidth="2"
      />
      <path
        d="M122 82h76v28h-76z"
        fill="var(--surface)"
        stroke="var(--line)"
        strokeWidth="2"
      />
      <path
        d="M137 57h46v25h-46z"
        fill="var(--surface)"
        stroke="var(--line)"
        strokeWidth="2"
      />
      <path
        d="M116 194v-34c0-24 20-43 44-43s44 19 44 43v34h-18v-34c0-14-12-25-26-25s-26 11-26 25v34z"
        fill="var(--primary)"
        fillOpacity=".94"
      />
      <path
        d="M133 194v-34c0-15 12-27 27-27s27 12 27 27v34z"
        fill="var(--bg)"
        stroke="var(--primary)"
        strokeWidth="3"
      />
      <circle cx="92" cy="205" r="4" fill="var(--limit)" />
      <circle cx="228" cy="205" r="4" fill="var(--limit)" />
      <path
        d="M76 216h168"
        fill="none"
        stroke="var(--limit)"
        strokeWidth="2"
        strokeDasharray="4 6"
      />
    </svg>
  );
}

function useSceneEnvironment() {
  const [environment, setEnvironment] = useState({
    reducedMotion: true,
    mobile: true,
    saveData: true,
    lowMemory: true,
  });

  useEffect(() => {
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileQuery = window.matchMedia("(max-width: 767px)");
    const update = () => {
      const navigatorWithHints = navigator as Navigator & {
        connection?: { saveData?: boolean };
        deviceMemory?: number;
      };
      setEnvironment({
        reducedMotion: reducedQuery.matches,
        mobile: mobileQuery.matches,
        saveData: navigatorWithHints.connection?.saveData === true,
        lowMemory:
          typeof navigatorWithHints.deviceMemory === "number" &&
          navigatorWithHints.deviceMemory <= 4,
      });
    };

    update();
    const listen = (query: MediaQueryList) => {
      query.addEventListener?.("change", update);
      return () => query.removeEventListener?.("change", update);
    };
    const removeReducedListener = listen(reducedQuery);
    const removeMobileListener = listen(mobileQuery);
    return () => {
      removeReducedListener();
      removeMobileListener();
    };
  }, []);

  return environment;
}

function canUseWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl")
    );
  } catch {
    return false;
  }
}

const LazyGatewayCanvas = lazy(async () => {
  const [{ Canvas, useThree }, { ContactShadows }, { RoundedBox }, THREE] =
    await Promise.all([
      import("@react-three/fiber"),
      import("@react-three/drei/core/ContactShadows.js"),
      import("@react-three/drei/core/RoundedBox.js"),
      import("three"),
    ]);

  const makeArchShape = (width: number, height: number) => {
    const shape = new THREE.Shape();
    const halfWidth = width / 2;
    const springLine = height * 0.52;
    shape.moveTo(-halfWidth, 0);
    shape.lineTo(-halfWidth, springLine);
    shape.quadraticCurveTo(-halfWidth, height, 0, height);
    shape.quadraticCurveTo(halfWidth, height, halfWidth, springLine);
    shape.lineTo(halfWidth, 0);
    shape.closePath();
    return shape;
  };

  // One concave U-shaped contour: no filled gold face fighting the doorway.
  const makeArchFrame = () => {
    const shape = new THREE.Shape();
    const outerWidth = 1.26,
      outerHeight = 1.42;
    const innerWidth = 0.82,
      innerHeight = 1.1;
    shape.moveTo(-outerWidth / 2, 0);
    shape.lineTo(-outerWidth / 2, outerHeight * 0.52);
    shape.quadraticCurveTo(-outerWidth / 2, outerHeight, 0, outerHeight);
    shape.quadraticCurveTo(
      outerWidth / 2,
      outerHeight,
      outerWidth / 2,
      outerHeight * 0.52
    );
    shape.lineTo(outerWidth / 2, 0);
    shape.lineTo(innerWidth / 2, 0);
    shape.lineTo(innerWidth / 2, innerHeight * 0.52);
    shape.quadraticCurveTo(innerWidth / 2, innerHeight, 0, innerHeight);
    shape.quadraticCurveTo(
      -innerWidth / 2,
      innerHeight,
      -innerWidth / 2,
      innerHeight * 0.52
    );
    shape.lineTo(-innerWidth / 2, 0);
    shape.closePath();
    return shape;
  };

  const CameraSynchronizer = () => {
    const { camera, invalidate, size } = useThree();

    useEffect(() => {
      if ("aspect" in camera && size.height > 0) {
        camera.aspect = size.width / size.height;
        camera.lookAt(0, 0.8, 0);
        camera.updateProjectionMatrix();
        invalidate();
      }
    }, [camera, invalidate, size.height, size.width]);

    return null;
  };

  const GatewayArch = ({ palette }: { palette: ScenePalette }) => {
    const outerGeometry = useMemo(() => {
      const geometry = new THREE.ExtrudeGeometry(makeArchFrame(), {
        bevelEnabled: true,
        bevelSegments: 1,
        bevelSize: 0.035,
        bevelThickness: 0.035,
        depth: 0.14,
        steps: 1,
      });
      geometry.translate(0, 0, -0.14 / 2);
      return geometry;
    }, []);
    const innerGeometry = useMemo(() => {
      const geometry = new THREE.ExtrudeGeometry(makeArchShape(0.82, 1.1), {
        bevelEnabled: false,
        depth: 0.03,
        steps: 1,
      });
      geometry.translate(0, 0, -0.03 / 2);
      return geometry;
    }, []);

    return (
      <group position={[0, 0.04, 0.76]}>
        <mesh geometry={outerGeometry} castShadow>
          <meshStandardMaterial
            flatShading
            color={palette.primary}
            emissive={palette.primary}
            emissiveIntensity={0.16}
            roughness={0.62}
            metalness={0}
          />
        </mesh>
        <mesh geometry={innerGeometry} position={[0, 0, -0.02]}>
          <meshBasicMaterial color={palette.bg} />
        </mesh>
      </group>
    );
  };

  const PacketTrail = ({ palette }: { palette: ScenePalette }) => {
    const packets = useRef<any>(null);
    const geometry = useMemo(() => new THREE.BoxGeometry(0.12, 0.12, 0.12), []);
    const material = useMemo(
      () =>
        new THREE.MeshStandardMaterial({
          color: palette.primary,
          emissive: palette.primary,
          emissiveIntensity: 0.7,
          roughness: 0.35,
        }),
      [palette.primary]
    );

    useEffect(() => {
      if (!packets.current) return;
      const dummy = new THREE.Object3D();
      for (let index = 0; index < PACKET_COUNT; index += 1) {
        const progress = index / (PACKET_COUNT - 1);
        dummy.position.set(0, 0.26, 2.05 - progress * 1.11);
        dummy.rotation.set(0, progress * 0.6, 0);
        dummy.updateMatrix();
        packets.current.setMatrixAt(index, dummy.matrix);
      }
      packets.current.instanceMatrix.needsUpdate = true;
    }, []);

    return (
      <instancedMesh ref={packets} args={[geometry, material, PACKET_COUNT]} />
    );
  };

  const ConnectorArc = ({ palette }: { palette: ScenePalette }) => (
    <group>
      {Array.from({ length: 10 }, (_, index) => {
        const angle = -1.12 + (index / 9) * 2.24;
        const x = Math.sin(angle) * 3.35;
        const z = -1.72 - Math.cos(angle) * 0.46;
        return (
          <group
            key={index}
            position={[x, 0.15, z]}
            rotation={[0, -angle * 0.32, 0]}
          >
            <RoundedBox
              args={[0.48, 0.16, 0.3]}
              radius={0.035}
              smoothness={1}
              castShadow
            >
              <meshStandardMaterial
                color={palette.ink2}
                roughness={0.88}
                metalness={0}
              />
            </RoundedBox>
            <mesh position={[0, 0.095, 0]}>
              <boxGeometry args={[0.26, 0.018, 0.08]} />
              <meshStandardMaterial
                color={index % 3 === 0 ? palette.primary : palette.line}
                emissive={index % 3 === 0 ? palette.primary : palette.line}
                emissiveIntensity={index % 3 === 0 ? 0.3 : 0.05}
              />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.16, -2.18]}>
        <boxGeometry args={[5.5, 0.025, 0.035]} />
        <meshStandardMaterial
          color={palette.limit}
          emissive={palette.limit}
          emissiveIntensity={0.26}
        />
      </mesh>
      {[-2.65, 2.65].map(x => (
        <mesh key={x} position={[x, 0.2, -2.08]}>
          <boxGeometry args={[0.13, 0.13, 0.22]} />
          <meshStandardMaterial
            color={palette.limit}
            emissive={palette.limit}
            emissiveIntensity={0.44}
            roughness={0.4}
          />
        </mesh>
      ))}
    </group>
  );

  const GatewayModel = ({
    palette,
    tilt,
  }: GatewayCanvasProps & { palette: ScenePalette }) => (
    <>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, MODEL_BASE_Y + FLOOR_OFFSET_Y, 0]}
      >
        <planeGeometry args={[12, 12]} />
        <meshBasicMaterial color={palette.bg} toneMapped={false} />
      </mesh>
      <group rotation={[tilt.x, tilt.y, 0]} position={[0, MODEL_BASE_Y, 0]}>
        <ConnectorArc palette={palette} />
        <PacketTrail palette={palette} />
        {[
          { width: 4.34, y: 0.42, depth: 1.34 },
          { width: 3.68, y: 1.14, depth: 1.22 },
          { width: 3.08, y: 1.86, depth: 1.08 },
          { width: 2.52, y: 2.58, depth: 0.94 },
          { width: 1.98, y: 3.3, depth: 0.8 },
        ].map(tier => (
          <RoundedBox
            key={tier.y}
            args={[tier.width, 0.67, tier.depth]}
            radius={0.075}
            smoothness={1}
            position={[0, tier.y, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              flatShading
              color={palette.ink2}
              roughness={0.88}
              metalness={0}
            />
          </RoundedBox>
        ))}
        <GatewayArch palette={palette} />
        <mesh position={[0, 3.76, 0]} castShadow>
          <boxGeometry args={[0.62, 0.38, 0.56]} />
          <meshStandardMaterial
            flatShading
            color={palette.ink2}
            roughness={0.88}
          />
        </mesh>
      </group>
    </>
  );

  const GatewayCanvas = ({ label, tilt }: GatewayCanvasProps) => {
    const [palette, setPalette] = useState(readScenePalette);

    useEffect(() => {
      const refresh = () => setPalette(readScenePalette());
      const observer = new MutationObserver(refresh);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
      refresh();
      return () => observer.disconnect();
    }, []);

    return (
      <Canvas
        aria-label={label}
        data-scene-bg={palette.bg}
        data-scene-stone={palette.ink2}
        camera={{ position: [5.25, 3.45, 6.75], fov: 34, near: 0.1, far: 30 }}
        dpr={[1, 1.5]}
        frameloop="demand"
        gl={{ antialias: true, powerPreference: "low-power" }}
        shadows
        style={{ display: "block", width: "100%", height: "100%" }}
      >
        <CameraSynchronizer />
        <color attach="background" args={[palette.bg]} />
        <ambientLight color={palette.illumination} intensity={0.75} />
        <hemisphereLight
          color={palette.illumination}
          groundColor={palette.surface2}
          intensity={1.2}
        />
        <directionalLight
          castShadow
          color={palette.primary}
          intensity={2.1}
          position={[4.2, 6.4, 5.2]}
          shadow-mapSize={[1024, 1024]}
        />
        <GatewayModel label={label} palette={palette} tilt={tilt} />
        <ContactShadows
          position={[0, MODEL_BASE_Y + FLOOR_OFFSET_Y + 0.005, 0]}
          color={palette.shadow}
          opacity={0.5}
          scale={8}
          blur={1.65}
          far={4.8}
          resolution={256}
        />
      </Canvas>
    );
  };

  return { default: GatewayCanvas };
});

export default function GatewayScene({
  label = DEFAULT_LABEL,
  fallback,
  className,
  style,
  aspectRatio = "4 / 3",
}: GatewaySceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState<boolean | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [tilt, setTilt] = useState<Tilt>({ x: 0, y: 0 });
  const environment = useSceneEnvironment();
  const motionAllowed =
    !environment.reducedMotion &&
    !environment.mobile &&
    !environment.saveData &&
    !environment.lowMemory;
  const staticFallback =
    environment.reducedMotion ||
    environment.mobile ||
    environment.saveData ||
    environment.lowMemory;
  const suppliedFallback = fallback ?? <GatewayFallback label={label} />;

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "160px 0px", threshold: 0.01 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    if (typeof ResizeObserver === "undefined") {
      setSize({ width: element.clientWidth, height: element.clientHeight });
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || staticFallback) {
      setWebglAvailable(null);
      return;
    }
    setWebglAvailable(canUseWebGL());
  }, [staticFallback, visible]);

  useEffect(() => {
    if (!motionAllowed) setTilt({ x: 0, y: 0 });
  }, [motionAllowed]);

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!motionAllowed || !visible) return;
      const bounds = event.currentTarget.getBoundingClientRect();
      const horizontal =
        ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
      const vertical = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
      setTilt({
        x: -clamp(vertical, -1, 1) * MAX_TILT,
        y: clamp(horizontal, -1, 1) * MAX_TILT,
      });
    },
    [motionAllowed, visible]
  );

  const handlePointerLeave = useCallback(() => {
    if (motionAllowed) setTilt({ x: 0, y: 0 });
  }, [motionAllowed]);

  const showScene = visible && !staticFallback && webglAvailable === true;
  const sceneState = showScene
    ? "loaded"
    : staticFallback
      ? "fallback-static"
      : visible
        ? "fallback-webgl"
        : "fallback-offscreen";

  return (
    <div
      ref={containerRef}
      className={className}
      data-gateway-scene={sceneState}
      data-scene-width={Math.round(size.width) || undefined}
      data-scene-height={Math.round(size.height) || undefined}
      role="img"
      aria-label={label}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        position: "relative",
        width: "100%",
        aspectRatio,
        overflow: "hidden",
        ...style,
      }}
    >
      {showScene ? (
        <ErrorBoundary fallback={suppliedFallback}>
          <Suspense fallback={suppliedFallback}>
            <LazyGatewayCanvas label={label} tilt={tilt} />
          </Suspense>
        </ErrorBoundary>
      ) : (
        suppliedFallback
      )}
    </div>
  );
}
