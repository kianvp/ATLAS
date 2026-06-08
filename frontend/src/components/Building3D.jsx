import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

/**
 * Upgraded stacked-building visualization.
 *  - completed floors  → green glass facade (lit windows)
 *  - in-progress floor  → orange, with exposed rebar on top + a pulsing ring
 *  - not-started floors → translucent gray shell
 * Extras for a believable demo: structural corner frame, foundation slab,
 * a slowly-slewing tower crane, rooftop water tank when topped out, soft
 * shadows, fog depth and filmic tone mapping. Drag to orbit, scroll to zoom.
 */

// Build a reusable facade texture (window grid) for a given base colour + state.
function makeFacade(baseHex, state) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 128, 128);

  // subtle vertical shading for depth
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "rgba(255,255,255,0.10)");
  grad.addColorStop(1, "rgba(0,0,0,0.18)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);

  const cols = 4;
  const pad = 14;
  const gap = 8;
  const wW = (128 - pad * 2 - gap * (cols - 1)) / cols;
  const wH = 40;
  const y = (128 - wH) / 2;

  for (let i = 0; i < cols; i++) {
    const x = pad + i * (wW + gap);
    if (state === "done") {
      // warm lit windows
      g.fillStyle = Math.random() > 0.35 ? "rgba(255,224,160,0.92)" : "rgba(180,210,200,0.55)";
    } else if (state === "progress") {
      // half-installed glazing
      g.fillStyle = "rgba(255,255,255,0.18)";
    } else {
      // bare openings
      g.fillStyle = "rgba(10,12,18,0.45)";
    }
    g.fillRect(x, y, wW, wH);
    g.strokeStyle = "rgba(0,0,0,0.35)";
    g.lineWidth = 1.5;
    g.strokeRect(x, y, wW, wH);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function Building3D({ totalFloors = 10, completedFloors = 0, height = 420 }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#171a24");
    scene.fog = new THREE.Fog("#171a24", 18, 46);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    mount.appendChild(renderer.domElement);

    // ---- lighting ----
    scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x202434, 0.7));
    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    const key = new THREE.DirectionalLight(0xfff1e0, 1.25);
    key.position.set(9, 18, 11);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 70;
    key.shadow.camera.left = -16;
    key.shadow.camera.right = 16;
    key.shadow.camera.top = 24;
    key.shadow.camera.bottom = -8;
    key.shadow.bias = -0.0004;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xe67e22, 0.5);
    rim.position.set(-12, 7, -9);
    scene.add(rim);

    // ---- dimensions ----
    const floorH = 0.72;
    const floorGap = 0.05;
    const unit = floorH + floorGap;
    const w = 3.0;
    const d = 3.0;
    const totalH = totalFloors * unit;

    const root = new THREE.Group();
    scene.add(root);

    const facades = {
      done: makeFacade("#27AE60", "done"),
      progress: makeFacade("#E67E22", "progress"),
      todo: makeFacade("#3a3f52", "todo"),
    };
    const disposables = [facades.done, facades.progress, facades.todo];

    // ---- foundation slab ----
    const found = new THREE.Mesh(
      new THREE.BoxGeometry(w + 1.1, 0.35, d + 1.1),
      new THREE.MeshStandardMaterial({ color: 0x10131c, roughness: 0.95 })
    );
    found.position.y = 0.17;
    found.castShadow = true;
    found.receiveShadow = true;
    root.add(found);

    // ---- floors ----
    let pulseRing = null;
    const rebarGroup = new THREE.Group();
    for (let i = 0; i < totalFloors; i++) {
      const state = i < completedFloors ? "done" : i === completedFloors ? "progress" : "todo";
      const geo = new THREE.BoxGeometry(w, floorH, d);
      const mat = new THREE.MeshStandardMaterial({
        map: facades[state],
        color: 0xffffff,
        roughness: state === "done" ? 0.25 : 0.6,
        metalness: state === "done" ? 0.35 : 0.05,
        transparent: state === "todo",
        opacity: state === "todo" ? 0.5 : 1,
      });
      const box = new THREE.Mesh(geo, mat);
      box.position.y = 0.35 + i * unit + floorH / 2;
      box.castShadow = true;
      box.receiveShadow = true;
      root.add(box);

      // slab line between floors
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.08, 0.06, d + 0.08),
        new THREE.MeshStandardMaterial({ color: 0xd8dbe2, roughness: 0.8 })
      );
      slab.position.y = box.position.y + floorH / 2;
      slab.castShadow = true;
      root.add(slab);

      // pulsing ring on the active floor
      if (state === "progress") {
        pulseRing = new THREE.Mesh(
          new THREE.TorusGeometry(2.45, 0.045, 12, 56),
          new THREE.MeshBasicMaterial({ color: 0xf1c40f, transparent: true })
        );
        pulseRing.rotation.x = Math.PI / 2;
        pulseRing.position.y = box.position.y;
        root.add(pulseRing);

        // exposed rebar sticking up from the top in-progress floor
        const topY = box.position.y + floorH / 2;
        const rebarMat = new THREE.MeshStandardMaterial({ color: 0x8a8f9c, metalness: 0.6, roughness: 0.5 });
        for (let rx = -1; rx <= 1; rx++) {
          for (let rz = -1; rz <= 1; rz++) {
            const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), rebarMat);
            bar.position.set((rx * w) / 3, topY + 0.25, (rz * d) / 3);
            rebarGroup.add(bar);
          }
        }
      }
    }
    root.add(rebarGroup);

    // ---- structural corner frame (full height) ----
    const colMat = new THREE.MeshStandardMaterial({ color: 0x2a2f40, roughness: 0.85 });
    const colGeo = new THREE.BoxGeometry(0.16, totalH + 0.4, 0.16);
    [
      [w / 2, d / 2],
      [-w / 2, d / 2],
      [w / 2, -d / 2],
      [-w / 2, -d / 2],
    ].forEach(([x, z]) => {
      const col = new THREE.Mesh(colGeo, colMat);
      col.position.set(x, 0.35 + (totalH + 0.4) / 2 - 0.2, z);
      col.castShadow = true;
      root.add(col);
    });

    // ---- rooftop water tank when topped out ----
    if (completedFloors >= totalFloors) {
      const roofY = 0.35 + totalH;
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 0.6, 16),
        new THREE.MeshStandardMaterial({ color: 0x9aa0ac, metalness: 0.5, roughness: 0.4 })
      );
      tank.position.set(0.7, roofY + 0.5, 0.6);
      tank.castShadow = true;
      root.add(tank);
      for (let l = 0; l < 4; l++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4), tank.material);
        const a = (l / 4) * Math.PI * 2;
        leg.position.set(0.7 + Math.cos(a) * 0.3, roofY + 0.2, 0.6 + Math.sin(a) * 0.3);
        root.add(leg);
      }
    }

    // ---- tower crane (only while under construction) ----
    let crane = null;
    if (completedFloors < totalFloors) {
      crane = new THREE.Group();
      const yellow = new THREE.MeshStandardMaterial({ color: 0xf1c40f, metalness: 0.3, roughness: 0.5 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x2a2f40, roughness: 0.8 });
      const mastH = 0.35 + totalH + 2.2;
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.16, mastH, 0.16), yellow);
      mast.position.y = mastH / 2;
      mast.castShadow = true;
      crane.add(mast);

      const slew = new THREE.Group();
      slew.position.y = mastH;
      crane.add(slew);

      const jib = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.1, 0.1), yellow);
      jib.position.x = 1.8;
      jib.castShadow = true;
      slew.add(jib);
      const counterJib = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), dark);
      counterJib.position.x = -0.8;
      slew.add(counterJib);
      const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.3), dark);
      counterWeight.position.set(-1.5, -0.05, 0);
      slew.add(counterWeight);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25, 0.25), dark);
      cab.position.y = -0.05;
      slew.add(cab);
      // hook cable
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.4), dark);
      cable.position.set(3.2, -0.7, 0);
      slew.add(cable);
      const hook = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), dark);
      hook.position.set(3.2, -1.4, 0);
      slew.add(hook);

      // place crane just off one corner
      crane.position.set(-(w / 2 + 1.4), 0.35, -(d / 2 + 1.0));
      crane.userData.slew = slew;
      root.add(crane);
    }

    // ---- ground ----
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(11, 60),
      new THREE.MeshStandardMaterial({ color: 0x10131c, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    root.add(ground);
    const grid = new THREE.GridHelper(22, 22, 0x2a2f42, 0x1b1f2c);
    grid.position.y = 0.01;
    root.add(grid);

    // center the whole rig vertically so it orbits nicely
    root.position.y = -totalH / 2;

    // ---- camera + controls ----
    const camDist = Math.max(9, totalH * 1.0 + 5);
    camera.position.set(camDist * 0.75, totalH * 0.12 + 2.5, camDist * 0.75);
    camera.lookAt(0, 0, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.85;
    controls.enablePan = false;
    controls.minDistance = 5;
    controls.maxDistance = camDist * 1.9;
    controls.maxPolarAngle = Math.PI / 1.95;

    // ---- animate ----
    let raf;
    const clock = new THREE.Clock();
    const animate = () => {
      const t = clock.getElapsedTime();
      if (pulseRing) {
        const s = 1 + Math.sin(t * 3) * 0.05;
        pulseRing.scale.set(s, s, s);
        pulseRing.material.opacity = 0.55 + Math.sin(t * 3) * 0.4;
      }
      if (crane?.userData.slew) crane.userData.slew.rotation.y = Math.sin(t * 0.18) * 0.9;
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    animate();

    // ---- resize ----
    const onResize = () => {
      const wNew = mount.clientWidth;
      camera.aspect = wNew / height;
      camera.updateProjectionMatrix();
      renderer.setSize(wNew, height);
    };
    window.addEventListener("resize", onResize);

    // ---- cleanup ----
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      disposables.forEach((tex) => tex.dispose());
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode) mount.removeChild(renderer.domElement);
    };
  }, [totalFloors, completedFloors, height]);

  return (
    <div className="relative overflow-hidden rounded-2xl" style={{ height }}>
      <div ref={mountRef} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-3 rounded-xl bg-black/45 px-3 py-2 text-[11px] font-medium text-white backdrop-blur">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "#27AE60" }} /> Completed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "#E67E22" }} /> In progress
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "#3a3f52" }} /> Not started
        </span>
      </div>
      <div className="pointer-events-none absolute right-3 top-3 rounded-lg bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white/80 backdrop-blur">
        Drag to rotate · scroll to zoom
      </div>
    </div>
  );
}
