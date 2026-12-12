// Oceanest — scène 3D du héros : océan au coucher du soleil + logo en relief.
// Le défilement fait plonger la caméra vers la maison, la souris l'incline légèrement.
import * as THREE from './assets/vendor/three.module.min.js';

const MOBILE = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MOBILE ? 1.25 : 1.6));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const fogColor = new THREE.Color('#0a2c52');
  scene.fog = new THREE.FogExp2(fogColor, 0.0042);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 2000);

  const sunDir = new THREE.Vector3(-0.35, 0.09, -1).normalize();

  // ---------- Ciel : dégradé marine -> horizon doré ----------
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uSun: { value: sunDir } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec3 vDir; uniform vec3 uSun;
        void main(){
          float h = vDir.y;
          vec3 top = vec3(0.004,0.10,0.22);
          vec3 mid = vec3(0.10,0.24,0.40);
          vec3 hor = vec3(0.98,0.62,0.34);
          vec3 col = mix(hor, mid, smoothstep(-0.02, 0.18, h));
          col = mix(col, top, smoothstep(0.18, 0.6, h));
          float s = max(dot(normalize(vDir), uSun), 0.0);
          col += vec3(1.0,0.72,0.42) * pow(s, 18.0) * 0.9 + vec3(1.0,0.9,0.7) * pow(s, 600.0) * 3.0;
          col = mix(col, vec3(0.02,0.12,0.24), smoothstep(0.0, -0.25, h));
          gl_FragColor = vec4(col, 1.0);
        }`
    })
  );
  scene.add(sky);

  // ---------- Océan : vagues calculées dans le shader ----------
  const oceanUniforms = {
    uTime: { value: 0 },
    uSun: { value: sunDir },
    uFog: { value: fogColor },
    uFogDensity: { value: 0.0042 }
  };
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(1200, 1200, MOBILE ? 160 : 320, MOBILE ? 160 : 320),
    new THREE.ShaderMaterial({
      uniforms: oceanUniforms,
      vertexShader: `
        uniform float uTime; varying vec3 vWorld; varying vec3 vNormal2; varying float vH;
        vec3 wave(vec2 p, vec2 dir, float amp, float len, float spd, inout vec3 n){
          float k = 6.2831 / len; float f = k * dot(dir, p) - uTime * spd;
          n.x -= dir.x * k * amp * cos(f); n.z -= dir.y * k * amp * cos(f);
          return vec3(0.0, amp * sin(f), 0.0);
        }
        void main(){
          vec3 pos = position.xzy; pos.z *= -1.0;
          vec3 n = vec3(0.0, 1.0, 0.0);
          vec3 d = vec3(0.0);
          d += wave(pos.xz, normalize(vec2(1.0, 0.3)), 1.10, 46.0, 1.1, n);
          d += wave(pos.xz, normalize(vec2(-0.6, 1.0)), 0.55, 23.0, 1.6, n);
          d += wave(pos.xz, normalize(vec2(0.2, -1.0)), 0.30, 11.0, 2.2, n);
          d += wave(pos.xz, normalize(vec2(-1.0, -0.4)), 0.12, 5.5, 3.1, n);
          pos += d; vH = d.y;
          vNormal2 = normalize(n);
          vec4 w = modelMatrix * vec4(pos, 1.0); vWorld = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `
        uniform vec3 uSun; uniform vec3 uFog; uniform float uFogDensity;
        varying vec3 vWorld; varying vec3 vNormal2; varying float vH;
        void main(){
          vec3 V = normalize(cameraPosition - vWorld);
          vec3 N = normalize(vNormal2);
          float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
          vec3 deep = vec3(0.004, 0.07, 0.16);
          vec3 shallow = vec3(0.05, 0.32, 0.42);
          vec3 col = mix(deep, shallow, clamp(vH * 0.35 + 0.35, 0.0, 1.0));
          vec3 skyRef = mix(vec3(0.10,0.24,0.40), vec3(0.98,0.62,0.34), 0.55);
          col = mix(col, skyRef, fres * 0.75);
          vec3 R = reflect(-V, N);
          float spec = pow(max(dot(R, uSun), 0.0), 220.0);
          col += vec3(1.0, 0.78, 0.5) * spec * 2.4;
          col += vec3(1.0,0.95,0.9) * smoothstep(0.9, 1.4, vH) * 0.25;
          float dist = length(cameraPosition - vWorld);
          float fogF = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
          col = mix(col, uFog, fogF);
          gl_FragColor = vec4(col, 1.0);
        }`
    })
  );
  ocean.rotation.x = 0; // la géométrie est déjà couchée dans le shader (position.xzy)
  scene.add(ocean);

  // ---------- Le logo Oceanest en relief ----------
  // Tracé repris du SVG du logo (maison + vague), centré et retourné pour Three.js
  const P = (x, y) => new THREE.Vector2((x - 200) * 0.06, -(y - 113) * 0.06);
  const shapeA = new THREE.Shape();
  shapeA.moveTo(...P(80, 108).toArray());
  shapeA.lineTo(...P(200, 25).toArray());
  shapeA.lineTo(...P(320, 108).toArray());
  shapeA.lineTo(...P(320, 148).toArray());
  shapeA.bezierCurveTo(...P(249, 66).toArray(), ...P(192, 109).toArray(), ...P(80, 202).toArray());
  shapeA.closePath();
  const shapeB = new THREE.Shape();
  shapeB.moveTo(...P(170, 202).toArray());
  shapeB.bezierCurveTo(...P(234, 148).toArray(), ...P(274, 126).toArray(), ...P(320, 148).toArray());
  shapeB.lineTo(...P(320, 202).toArray());
  shapeB.closePath();

  const logoGeo = new THREE.ExtrudeGeometry([shapeA, shapeB], {
    depth: 2.2, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.22, bevelSegments: 6, curveSegments: 48
  });
  logoGeo.center();
  const logoMat = new THREE.MeshStandardMaterial({ color: '#F8EBDC', roughness: 0.38, metalness: 0.05, emissive: '#F8EBDC', emissiveIntensity: 0.28 });
  const logo = new THREE.Mesh(logoGeo, logoMat);
  const logoGroup = new THREE.Group();
  logoGroup.add(logo);
  logoGroup.position.set(0, 11, -40);
  scene.add(logoGroup);

  // Reflet du logo dans l'eau (copie inversée, très transparente)
  const mirror = new THREE.Mesh(logoGeo, new THREE.MeshBasicMaterial({ color: '#F4A65C', transparent: true, opacity: 0.12, depthWrite: false }));
  mirror.scale.y = -1;
  mirror.position.set(0, -11, -40);
  scene.add(mirror);

  // Lumières : soleil couchant + ciel
  const sunLight = new THREE.DirectionalLight('#ffd6ad', 2.2);
  sunLight.position.set(-20, 30, 40);
  scene.add(sunLight);
  const rim = new THREE.DirectionalLight('#5CC3D1', 1.4);
  rim.position.set(30, 10, -80);
  scene.add(rim);
  scene.add(new THREE.HemisphereLight('#6d8fb3', '#04182f', 0.9));

  // ---------- Embruns / poussière lumineuse ----------
  const COUNT = MOBILE ? 500 : 1400;
  const pPos = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 220;
    pPos[i * 3 + 1] = Math.random() * 45 + 1;
    pPos[i * 3 + 2] = (Math.random() - 0.8) * 220;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    color: '#ffd9ae', size: 0.28, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  scene.add(particles);

  // ---------- Trajectoire de la caméra (style FPV) ----------
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6, 26, 80),
    new THREE.Vector3(-20, 13, 45),
    new THREE.Vector3(-8, 6, 12),
    new THREE.Vector3(3, 9, -6),
    new THREE.Vector3(0, 11, -18)
  ]);
  const lookA = new THREE.Vector3(0, 11, -40);
  const tmp = new THREE.Vector3();
  const look = new THREE.Vector3();

  let progress = 0, smooth = 0, mx = 0, my = 0, sx = 0, sy = 0, running = true;
  const clock = new THREE.Clock();

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    lastW = w;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 700 ? 68 : 55;
    camera.updateProjectionMatrix();
  }
  let lastW = 0;
  window.addEventListener('resize', () => { if (!MOBILE || canvas.clientWidth !== lastW) resize(); });
  window.addEventListener('pointermove', (e) => {
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
  });
  resize();

  function frame() {
    if (!running) return;
    const t = clock.getElapsedTime();
    oceanUniforms.uTime.value = t;
    smooth += (progress - smooth) * 0.07;
    sx += (mx - sx) * 0.05; sy += (my - sy) * 0.05;

    path.getPointAt(Math.min(smooth, 0.999), tmp);
    camera.position.set(tmp.x + sx * 3 * (1 - smooth), tmp.y - sy * 1.5 * (1 - smooth), tmp.z);
    look.copy(lookA).add(new THREE.Vector3(sx * 4 - 16, -sy * 2 + 2, 0).multiplyScalar(1 - smooth));
    camera.lookAt(look);
    camera.rotation.z += Math.sin(smooth * Math.PI) * -0.18; // inclinaison façon drone FPV

    logoGroup.position.y = 11 + Math.sin(t * 0.9) * 0.6;
    logoGroup.rotation.y = Math.sin(t * 0.35) * 0.35 + sx * 0.25;
    logoGroup.rotation.x = Math.sin(t * 0.6) * 0.05;
    mirror.position.y = -logoGroup.position.y;
    mirror.rotation.y = logoGroup.rotation.y;

    particles.rotation.y = t * 0.01;
    const arr = pGeo.attributes.position.array;
    for (let i = 1; i < arr.length; i += 3) { arr[i] += 0.015; if (arr[i] > 46) arr[i] = 1; }
    pGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    setProgress(p) { progress = p; },
    setRunning(on) { if (on && !running) { running = true; clock.getDelta(); requestAnimationFrame(frame); } else if (!on) running = false; }
  };
}
