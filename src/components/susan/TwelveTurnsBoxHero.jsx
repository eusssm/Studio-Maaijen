'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';

// Exacte Twelve Turns V2 verhoudingen (1 scene-unit = 10 mm)
const S = 0.1;
const INNER_L = 92 * S;
const INNER_W = 62 * S;
const INNER_H = 16 * S;
const WALL_T = 2.4 * S;
const BOTTOM_T = 2.0 * S;
const FLANGE_W = 11 * S;
const CORNER_R = 5 * S;
const LID_T = 3.0 * S;
const RIBBON_W = 14 * S;
const RIBBON_H = 0.85 * S;

const OUTER_L = INNER_L + 2 * WALL_T + 2 * FLANGE_W; // 11.88
const OUTER_W = INNER_W + 2 * WALL_T + 2 * FLANGE_W; // 8.88
const BOX_H = INNER_H + BOTTOM_T;                    // 1.80

const HOLE_X = INNER_L / 2 + WALL_T + FLANGE_W / 2;
const HOLE_Y = INNER_W / 2 + WALL_T + FLANGE_W / 2;

const SCREW_POSITIONS = [
  [-HOLE_X, -HOLE_Y],
  [0, -HOLE_Y],
  [HOLE_X, -HOLE_Y],
  [-HOLE_X / 2, -HOLE_Y],
  [HOLE_X / 2, -HOLE_Y],
  [HOLE_X, 0],
  [HOLE_X, HOLE_Y],
  [HOLE_X / 2, HOLE_Y],
  [0, HOLE_Y],
  [-HOLE_X / 2, HOLE_Y],
  [-HOLE_X, HOLE_Y],
  [-HOLE_X, 0],
];

function createRoundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function createSilkAnisotropyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle FDM silk layer lines
  for (let y = 0; y < 512; y += 2) {
    const shade = 112 + Math.sin(y * 0.45) * 18 + (Math.random() - 0.5) * 8;
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 512, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createEngravingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(28, 12, 5, 0.78)';
  ctx.font = '600 112px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Lobi yu  ♥', canvas.width / 2, canvas.height / 2 + 4);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createVoucherCardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 646;
  const ctx = canvas.getContext('2d');

  // Luxe diepzwarte achtergrond
  const grad = ctx.createLinearGradient(0, 0, 1024, 646);
  grad.addColorStop(0, '#161412');
  grad.addColorStop(0.5, '#0c0b0a');
  grad.addColorStop(1, '#1a1511');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 646);

  // Subtiele koperen randlijn op de kaart zelf (goud-/koperfolie effect)
  ctx.strokeStyle = 'rgba(239, 192, 148, 0.42)';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 952, 574);

  // Tekst (exact dezelfde strakke Helvetica Neue stijl als op het doosje)
  ctx.textAlign = 'center';
  ctx.fillStyle = '#efc094';
  ctx.font = '600 28px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillText('KERSTCADEAU', 512, 182);

  ctx.fillStyle = '#faf5f0';
  ctx.font = '700 118px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillText('Voor Susan', 512, 314);

  ctx.fillStyle = '#e8a876';
  ctx.font = '700 58px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillText('Lobi yu  ♥', 512, 412);

  ctx.fillStyle = 'rgba(246, 239, 233, 0.72)';
  ctx.font = '500 28px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillText('Tik hieronder om je voucher te openen', 512, 514);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function TwelveTurnsBoxHero({ pdfUrl }) {
  const mountRef = useRef(null);
  const sceneStateRef = useRef(null);
  const [phase, setPhase] = useState('closed'); // 'closed' | 'opening' | 'open'
  const [screwsOut, setScrewsOut] = useState(0);

  const runOpen = useCallback(() => {
    const api = sceneStateRef.current;
    if (!api || phase !== 'closed') return;
    setPhase('opening');
    setScrewsOut(0);
    api.open();
  }, [phase]);

  const runClose = useCallback(() => {
    const api = sceneStateRef.current;
    if (!api || phase !== 'open') return;
    setPhase('closed');
    setScrewsOut(0);
    api.close();
  }, [phase]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isMobile = width < 640;

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, isMobile ? 19.5 : 15.8, isMobile ? 33.5 : 26.5);
    camera.lookAt(0, isMobile ? 1.0 : 0.85, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Studio environment voor realistische Koper Silk & Zwart Silk reflecties
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();

    // Belichting (warme key + koele rim + zachte ambient glow)
    const ambient = new THREE.AmbientLight(0xfff1e3, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffdfc2, 2.8);
    keyLight.position.set(8, 16, 11);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const copperRim = new THREE.PointLight(0xffa96b, 38, 36, 1.8);
    copperRim.position.set(-9, 6, -7);
    scene.add(copperRim);

    const innerGlow = new THREE.PointLight(0xffbd80, 0, 14, 1.6);
    innerGlow.position.set(0, 2.2, 0);
    scene.add(innerGlow);

    // Materialen
    const silkBump = createSilkAnisotropyTexture();

    const copperSilk = new THREE.MeshPhysicalMaterial({
      color: 0xcf7c49,
      metalness: 0.9,
      roughness: 0.24,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
      bumpMap: silkBump,
      bumpScale: 0.012,
      emissive: 0x260d04,
      emissiveIntensity: 0.18,
    });

    const blackSilk = new THREE.MeshPhysicalMaterial({
      color: 0x161618,
      metalness: 0.62,
      roughness: 0.28,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
      bumpMap: silkBump,
      bumpScale: 0.008,
    });

    const darkVelvetInner = new THREE.MeshStandardMaterial({
      color: 0x100c09,
      roughness: 0.85,
      metalness: 0.08,
    });

    // Root groep (voor zweven + drag-to-rotate)
    const boxRig = new THREE.Group();
    boxRig.rotation.x = 0.22;
    boxRig.rotation.y = -0.34;
    scene.add(boxRig);

    // --- 1. DE DOOS (KOPER SILK) ---
    const outerShape = createRoundedRectShape(OUTER_L, OUTER_W, CORNER_R);
    const innerHole = createRoundedRectShape(INNER_L, INNER_W, 0.22);
    outerShape.holes.push(innerHole);

    const wallGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: BOX_H - BOTTOM_T,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
      curveSegments: 24,
    });
    wallGeo.rotateX(-Math.PI / 2);

    const baseGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(OUTER_L, OUTER_W, CORNER_R), {
      depth: BOTTOM_T,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
      curveSegments: 24,
    });
    baseGeo.rotateX(-Math.PI / 2);

    const boxGroup = new THREE.Group();
    boxRig.add(boxGroup);

    const baseMesh = new THREE.Mesh(baseGeo, copperSilk);
    baseMesh.position.y = 0;
    baseMesh.receiveShadow = true;
    baseMesh.castShadow = true;
    boxGroup.add(baseMesh);

    const wallMesh = new THREE.Mesh(wallGeo, copperSilk);
    wallMesh.position.y = BOTTOM_T;
    wallMesh.receiveShadow = true;
    wallMesh.castShadow = true;
    boxGroup.add(wallMesh);

    // Donkere fluwelen inleg binnenin de doos
    const linerGeo = new THREE.BoxGeometry(INNER_L - 0.04, 0.06, INNER_W - 0.04);
    const linerMesh = new THREE.Mesh(linerGeo, darkVelvetInner);
    linerMesh.position.y = BOTTOM_T + 0.03;
    boxGroup.add(linerMesh);

    // Donkere schroefgat-randen bovenop de flens (ruim boven wall bevel om z-fighting te voorkomen)
    const socketGeo = new THREE.CylinderGeometry(0.41, 0.36, 0.08, 32);
    const socketMat = new THREE.MeshStandardMaterial({
      color: 0x1a0e08,
      roughness: 0.78,
      metalness: 0.15,
    });
    const socketRingGeo = new THREE.TorusGeometry(0.41, 0.032, 10, 32);
    socketRingGeo.rotateX(Math.PI / 2);
    const socketRingMat = new THREE.MeshStandardMaterial({
      color: 0x8f502a,
      roughness: 0.38,
      metalness: 0.82,
    });
    SCREW_POSITIONS.forEach(([sx, sz]) => {
      const socket = new THREE.Mesh(socketGeo, socketMat);
      socket.position.set(sx, BOX_H + 0.048, sz);
      boxGroup.add(socket);

      const ring = new THREE.Mesh(socketRingGeo, socketRingMat);
      ring.position.set(sx, BOX_H + 0.072, sz);
      boxGroup.add(ring);
    });

    // Gravure "Lobi yu ♥" op de voorwand
    const engravingTex = createEngravingTexture();
    const engravingGeo = new THREE.PlaneGeometry(7.2, 1.8);
    const engravingMat = new THREE.MeshStandardMaterial({
      map: engravingTex,
      transparent: true,
      roughness: 0.65,
      metalness: 0.35,
      depthWrite: false,
    });
    const engravingMesh = new THREE.Mesh(engravingGeo, engravingMat);
    engravingMesh.position.set(0, BOX_H * 0.52, OUTER_W / 2 + 0.065);
    boxGroup.add(engravingMesh);

    // --- 2. VOUCHER KAARTJE BINNENIN ---
    const cardTex = createVoucherCardTexture();
    const cardW = 8.56;
    const cardH = 5.4;
    const cardT = 0.14;
    const cardGeo = new THREE.BoxGeometry(cardW, cardT, cardH);
    const cardFaceMat = new THREE.MeshPhysicalMaterial({
      map: cardTex,
      roughness: 0.28,
      metalness: 0.22,
      clearcoat: 0.55,
    });
    const cardEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xd8905f,
      metalness: 0.88,
      roughness: 0.24,
    });
    const cardMesh = new THREE.Mesh(cardGeo, [
      cardEdgeMat,
      cardEdgeMat,
      cardFaceMat,
      cardFaceMat,
      cardEdgeMat,
      cardEdgeMat,
    ]);
    cardMesh.position.set(0, BOTTOM_T + 0.24, 0);
    cardMesh.castShadow = true;
    boxGroup.add(cardMesh);

    // --- 3. HET DEKSEL (KOPER SILK) + LINT & STRIK (ZWART SILK) ---
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, BOX_H + 0.06, -OUTER_W / 2);
    boxRig.add(lidPivot);

    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 0, OUTER_W / 2);
    lidPivot.add(lidGroup);

    const lidGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(OUTER_L, OUTER_W, CORNER_R), {
      depth: LID_T,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.045,
      bevelSegments: 3,
      curveSegments: 24,
    });
    lidGeo.rotateX(-Math.PI / 2);
    const lidMesh = new THREE.Mesh(lidGeo, copperSilk);
    lidMesh.castShadow = true;
    lidMesh.receiveShadow = true;
    lidGroup.add(lidMesh);

    // Zwart silk kruislint
    const ribLong = new THREE.Mesh(
      new THREE.BoxGeometry(OUTER_L + 0.1, RIBBON_H, RIBBON_W),
      blackSilk
    );
    ribLong.position.set(0, LID_T + RIBBON_H / 2 + 0.02, 0);
    ribLong.castShadow = true;
    lidGroup.add(ribLong);

    const ribShort = new THREE.Mesh(
      new THREE.BoxGeometry(RIBBON_W, RIBBON_H, OUTER_W + 0.1),
      blackSilk
    );
    ribShort.position.set(0, LID_T + RIBBON_H / 2 + 0.02, 0);
    ribShort.castShadow = true;
    lidGroup.add(ribShort);

    // Sculpturale, platte 3D-strik in zwart silk (exact passend bij het echte Twelve Turns deksel)
    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, LID_T + RIBBON_H + 0.025, 0);
    lidGroup.add(bowGroup);

    const bowExtrudeOpts = {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 3,
      curveSegments: 28,
    };

    // Volle, druppelvormige lus met open binnenvorm
    const outerLoop = new THREE.Shape();
    outerLoop.moveTo(0, 0);
    outerLoop.bezierCurveTo(0.85, 0.25, 2.35, 0.75, 2.65, 1.55);
    outerLoop.bezierCurveTo(2.9, 2.22, 2.25, 2.75, 1.55, 2.45);
    outerLoop.bezierCurveTo(0.75, 2.1, 0.28, 0.95, 0, 0);

    const innerLoopHole = new THREE.Path();
    innerLoopHole.moveTo(0.55, 0.58);
    innerLoopHole.bezierCurveTo(1.1, 0.78, 1.98, 1.15, 2.12, 1.6);
    innerLoopHole.bezierCurveTo(2.22, 1.95, 1.88, 2.18, 1.48, 2.02);
    innerLoopHole.bezierCurveTo(1.02, 1.82, 0.72, 1.12, 0.55, 0.58);
    outerLoop.holes.push(innerLoopHole);

    const bowLoopGeo = new THREE.ExtrudeGeometry(outerLoop, bowExtrudeOpts);
    bowLoopGeo.rotateX(-Math.PI / 2);

    // Zwaluwstaart lint-staart
    const tailShape = new THREE.Shape();
    tailShape.moveTo(-0.34, 0);
    tailShape.lineTo(0.34, 0);
    tailShape.lineTo(0.68, -2.25);
    tailShape.lineTo(0.06, -1.78);
    tailShape.lineTo(-0.42, -2.35);
    tailShape.closePath();

    const bowTailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    bowTailGeo.rotateX(-Math.PI / 2);

    // Zwart silk strik-materiaal (DoubleSide voorkomt inverse winding op de gespiegelde lus)
    const bowSilkMat = blackSilk.clone();
    bowSilkMat.side = THREE.DoubleSide;

    [-1, 1].forEach((side) => {
      // Lus (naar links-/rechtsachter op het deksel, rustend op het kruislint)
      const loop = new THREE.Mesh(bowLoopGeo, bowSilkMat);
      loop.scale.set(side, 1, 1);
      loop.position.set(side * 0.18, 0.04, -0.08);
      loop.rotation.y = side * 0.08;
      loop.castShadow = true;
      loop.receiveShadow = true;
      bowGroup.add(loop);

      // Zwaluwstaart (naar links-/rechtsvoor)
      const tail = new THREE.Mesh(bowTailGeo, bowSilkMat);
      tail.position.set(side * 0.25, 0.02, 0.35);
      tail.scale.set(side, 1, 1);
      tail.rotation.y = side * 0.42;
      tail.castShadow = true;
      tail.receiveShadow = true;
      bowGroup.add(tail);
    });

    // Strakke centrale knoop
    const knotGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.18, 0.96, 0.36), {
      depth: 0.26,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 4,
      curveSegments: 20,
    });
    knotGeo.rotateX(-Math.PI / 2);
    const knot = new THREE.Mesh(knotGeo, blackSilk);
    knot.position.set(0, 0.03, 0);
    knot.castShadow = true;
    knot.receiveShadow = true;
    bowGroup.add(knot);

    // --- 4. ALLE 12 SCHROEFJES (ZWART SILK) ---
    const screwHeadGeo = new THREE.CylinderGeometry(0.56, 0.52, 0.38, 12);
    const hexRecessGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.4, 6);
    const screwShaftGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.0, 12);

    const screws = SCREW_POSITIONS.map(([sx, sz]) => {
      const sGroup = new THREE.Group();
      const homeY = BOX_H + LID_T + 0.08;
      sGroup.position.set(sx, homeY, sz);

      const head = new THREE.Mesh(screwHeadGeo, blackSilk);
      head.position.y = 0.19;
      head.castShadow = true;
      sGroup.add(head);

      const recess = new THREE.Mesh(hexRecessGeo, darkVelvetInner);
      recess.position.y = 0.2;
      sGroup.add(recess);

      const shaft = new THREE.Mesh(screwShaftGeo, blackSilk);
      shaft.position.y = -0.5;
      sGroup.add(shaft);

      boxRig.add(sGroup);
      return { group: sGroup, homeY, head, shaft };
    });

    // --- 5. WARME KOPEREN STOFDEELTJES ---
    const particleCount = 60;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 24;
      pPositions[i * 3 + 1] = (Math.random() - 0.25) * 14;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xf2c092,
      size: 0.09,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Drag-to-rotate + klik om te openen
    let dragging = false;
    let moved = false;
    let lastX = 0;
    let lastY = 0;
    let targetRotY = -0.34;
    let targetRotX = 0.22;
    let isOpenState = false;
    let isAnimating = false;
    let activeTimeline = null;

    const resetOpenView = () => {
      targetRotY = 0;
      targetRotX = 0.26;
    };

    const doOpen = () => {
      if (isAnimating || isOpenState) return;
      isAnimating = true;
      if (activeTimeline) activeTimeline.kill();

      if (prefersReduced) {
        screws.forEach((sc) => {
          sc.group.position.y = sc.homeY + 3.2;
          sc.group.visible = false;
        });
        lidPivot.rotation.x = -2.02;
        lidPivot.position.y = BOX_H + 0.9;
        cardMesh.position.y = BOX_H + 4.35;
        cardMesh.rotation.x = -0.82;
        innerGlow.intensity = 22;
        setScrewsOut(12);
        setPhase('open');
        isOpenState = true;
        isAnimating = false;
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          isOpenState = true;
          isAnimating = false;
          setPhase('open');
        },
      });
      activeTimeline = tl;

      resetOpenView();

      // 1. De 12 schroefjes draaien één voor één met een strakke cascade los omhoog
      screws.forEach((sc, idx) => {
        const startAt = idx * 0.095;
        tl.to(
          sc.group.position,
          {
            y: sc.homeY + 3.2,
            duration: 0.62,
            ease: 'power2.in',
          },
          startAt
        );
        tl.to(
          sc.group.rotation,
          {
            y: Math.PI * 4.5,
            duration: 0.62,
            ease: 'power2.inOut',
          },
          startAt
        );
        tl.to(
          sc.group.scale,
          {
            x: 0.01,
            y: 0.01,
            z: 0.01,
            duration: 0.24,
            ease: 'power1.in',
            onComplete: () => {
              sc.group.visible = false;
              setScrewsOut((prev) => Math.max(prev, idx + 1));
            },
          },
          startAt + 0.44
        );
      });

      const lidStart = 1.15;

      // 2. Deksel met zwarte silk strik lift licht en klapt sierlijk open
      tl.to(
        lidPivot.position,
        {
          y: BOX_H + 0.85,
          duration: 0.55,
          ease: 'power2.out',
        },
        lidStart
      );
      tl.to(
        lidPivot.rotation,
        {
          x: -2.02,
          duration: 1.05,
          ease: 'power3.inOut',
        },
        lidStart + 0.12
      );
      tl.to(
        innerGlow,
        {
          intensity: 24,
          duration: 0.9,
          ease: 'power2.out',
        },
        lidStart + 0.25
      );

      // 3. Het luxe zwart-witte voucher-kaartje zweeft omhoog naar de kijker (gecentreerd in beeld)
      tl.to(
        cardMesh.position,
        {
          y: BOX_H + 2.85,
          z: 0.35,
          duration: 1.1,
          ease: 'power3.out',
        },
        lidStart + 0.52
      );
      tl.to(
        cardMesh.rotation,
        {
          x: 1.08,
          duration: 1.1,
          ease: 'power3.out',
        },
        lidStart + 0.52
      );
      tl.to(
        camera.position,
        {
          y: isMobile ? 20.5 : 16.2,
          z: isMobile ? 35.5 : 29.5,
          duration: 1.2,
          ease: 'power2.out',
        },
        lidStart + 0.1
      );
    };

    const doClose = () => {
      if (isAnimating || !isOpenState) return;
      isAnimating = true;
      if (activeTimeline) activeTimeline.kill();

      if (prefersReduced) {
        screws.forEach((sc) => {
          sc.group.visible = true;
          sc.group.scale.set(1, 1, 1);
          sc.group.position.y = sc.homeY;
          sc.group.rotation.y = 0;
        });
        lidPivot.rotation.x = 0;
        lidPivot.position.y = BOX_H + 0.06;
        cardMesh.position.set(0, BOTTOM_T + 0.24, 0);
        cardMesh.rotation.x = 0;
        innerGlow.intensity = 0;
        targetRotY = -0.34;
        targetRotX = 0.22;
        isOpenState = false;
        isAnimating = false;
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          isOpenState = false;
          isAnimating = false;
        },
      });
      activeTimeline = tl;

      tl.to(cardMesh.position, { y: BOTTOM_T + 0.24, z: 0, duration: 0.65, ease: 'power3.inOut' }, 0);
      tl.to(cardMesh.rotation, { x: 0, duration: 0.65, ease: 'power3.inOut' }, 0);
      tl.to(innerGlow, { intensity: 0, duration: 0.55 }, 0.1);
      tl.to(camera.position, { y: isMobile ? 19.5 : 15.8, z: isMobile ? 33.5 : 26.5, duration: 0.9, ease: 'power2.inOut' }, 0.1);
      tl.to(lidPivot.rotation, { x: 0, duration: 0.8, ease: 'power3.inOut' }, 0.25);
      tl.to(lidPivot.position, { y: BOX_H + 0.06, duration: 0.45, ease: 'power2.in' }, 0.72);

      screws.forEach((sc, idx) => {
        sc.group.visible = true;
        const startAt = 0.95 + idx * 0.04;
        tl.to(sc.group.scale, { x: 1, y: 1, z: 1, duration: 0.18, ease: 'power1.out' }, startAt);
        tl.to(sc.group.position, { y: sc.homeY, duration: 0.42, ease: 'power2.out' }, startAt);
        tl.to(sc.group.rotation, { y: 0, duration: 0.42, ease: 'power2.out' }, startAt);
      });

      targetRotY = -0.34;
      targetRotX = 0.22;
    };

    sceneStateRef.current = { open: doOpen, close: doClose };

    const onPointerDown = (e) => {
      dragging = true;
      moved = false;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotY += dx * 0.0085;
      targetRotX = Math.max(-0.2, Math.min(0.95, targetRotX + dy * 0.0065));
    };

    const onPointerUp = () => {
      if (dragging && !moved && !isOpenState && !isAnimating) {
        doOpen();
      }
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const mobile = w < 640;
      camera.aspect = w / h;
      camera.position.set(
        0,
        mobile ? (isOpenState ? 20.5 : 19.5) : isOpenState ? 16.2 : 15.8,
        mobile ? (isOpenState ? 35.5 : 33.5) : isOpenState ? 29.5 : 26.5
      );
      camera.lookAt(0, mobile ? 1.0 : 0.85, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize, { passive: true });

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Subtiele zweefbeweging
      if (!prefersReduced) {
        boxRig.position.y = Math.sin(t * 1.15) * 0.22;
        particles.rotation.y = t * 0.025;
      }

      // Vloeiende rotatie-demping
      boxRig.rotation.y += (targetRotY - boxRig.rotation.y) * 0.085;
      boxRig.rotation.x += (targetRotX - boxRig.rotation.x) * 0.085;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      if (activeTimeline) activeTimeline.kill();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      silkBump.dispose();
      engravingTex.dispose();
      cardTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const progressPct = Math.round((screwsOut / 12) * 100);

  return (
    <>
      <div ref={mountRef} className="susan-stage" aria-label="Interactief Twelve Turns cadeau-doosje in koper silk en zwart silk" />

      <div className="susan-chrome">
        <header className={`susan-header ${phase === 'open' ? 'susan-header-hidden' : ''}`}>
          <p className="susan-eyebrow">Kerstcadeau voor Susan</p>
          <h1 className="susan-title">
            Lobi yu<span className="susan-title-heart" aria-hidden="true">♥</span>
          </h1>
        </header>

        <footer className="susan-footer">
          {phase === 'closed' && (
            <p className="susan-caption">
              Twaalf schroeven, een zwarte strik en iets moois voor jou erin.
            </p>
          )}
          {phase === 'opening' && (
            <>
              <p className="susan-caption">
                Schroeven losdraaien… {screwsOut} van 12
              </p>
              <div className="susan-progress" aria-hidden="true">
                <div className="susan-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </>
          )}
          {phase === 'open' && (
            <p className="susan-caption">
              Jou komt iets bijzonders toe. Open je voucher hieronder en geniet ervan.
            </p>
          )}

          <div className="susan-actions">
            {phase === 'closed' && (
              <button type="button" className="susan-btn susan-btn-primary" onClick={runOpen}>
                Open het doosje
              </button>
            )}
            {phase === 'open' && (
              <>
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="susan-btn susan-btn-primary"
                >
                  Open je voucher (PDF)
                </a>
                <button type="button" className="susan-btn susan-btn-ghost" onClick={runClose}>
                  Sluit het doosje
                </button>
              </>
            )}
          </div>

          <p className="susan-hint">
            {phase === 'closed' ? 'Sleep om het doosje te draaien · tik om te openen' : 'Sleep om rustig rond te kijken'}
          </p>
        </footer>
      </div>
    </>
  );
}
