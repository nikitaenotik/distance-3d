import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ==========================================
// 1. БАЗА ЗАЛІВ (ДОДАВАЙ НОВІ ЗАЛИ СЮДИ)
// ==========================================
const GYMS = [
  {
    id: 'nizhyn-gym-3',
    name: 'Ніжин, Ніжинська гімназія №3',
    modelPath: './models/nizhyn.glb', // якщо файл називається інакше — зміни назву тут
    modelScale: 1,
    startPos: [0, 1.75, 4], // стартова точка камери [x, y, z]
    eyeHeight: 1.75,
    walkSpeed: 5.5,
    waypoints: [
      // Приклад — пізніше розставиш свої через кнопку "Координати"
      // {
      //   id: 'to1',
      //   tag: 'ТО-1 • Етап 1',
      //   title: 'Назва етапу',
      //   desc: 'Опис умов проходження.',
      //   meta: 'Висота ТО: ...',
      //   color: '#f97316',
      //   pos: [0, 2.5, 0],
      //   camPos: [0, 1.75, 3]
      // }
    ]
  }
  // Щоб додати ще один зал, розкоментуй та скопіюй блок нижче:
  /*
  ,
  {
    id: 'other-gym',
    name: 'Місто, Назва іншого залу',
    modelPath: './models/other-gym.glb',
    modelScale: 1,
    startPos: [0, 1.75, 4],
    eyeHeight: 1.75,
    walkSpeed: 5.5,
    waypoints: []
  }
  */
];

// ==========================================
// 2. ІНІЦІАЛІЗАЦІЯ СЦЕНИ ТА КАМЕРИ
// ==========================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x161e29);
scene.fog = new THREE.Fog(0x161e29, 30, 80);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 200);
camera.rotation.order = 'YXZ';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

// Освітлення (рівномірне, щоб добре було видно текстури скану)
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x475569, 1.4);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
dirLight.position.set(8, 16, 10);
scene.add(dirLight);

// ==========================================
// 3. ЗАВАНТАЖЕННЯ ЗАЛІВ ТА ПЕРЕМИКАННЯ
// ==========================================
const loader = new GLTFLoader();
let currentGym = GYMS[0];
let currentModel = null;
let worldObjects = [];
let markerMeshes = [];

const gymSelect = document.getElementById('gym-select');
const venueTitle = document.getElementById('venue-title');
const statusBadge = document.getElementById('status-badge');
const listEl = document.getElementById('waypoints-list');

// Заповнюємо випадаючий список залами
GYMS.forEach((gym) => {
  const option = document.createElement('option');
  option.value = gym.id;
  option.textContent = gym.name;
  gymSelect.appendChild(option);
});

gymSelect.addEventListener('change', (e) => {
  const selected = GYMS.find((g) => g.id === e.target.value);
  if (selected) loadGym(selected);
});

function setBadge(text, type = '') {
  statusBadge.textContent = text;
  statusBadge.className = 'badge' + (type ? ` ${type}` : '');
}

function clearCurrentScene() {
  if (currentModel) {
    scene.remove(currentModel);
    currentModel.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material?.dispose();
        }
      }
    });
    currentModel = null;
  }

  markerMeshes.forEach((m) => {
    scene.remove(m);
    m.geometry?.dispose();
    m.material?.dispose();
  });
  markerMeshes = [];
  worldObjects = [];
  listEl.innerHTML = '';
  document.getElementById('info-card').classList.add('hidden');
}

function renderWaypoints(waypoints) {
  if (!waypoints || waypoints.length === 0) {
    const emptyLi = document.createElement('li');
    emptyLi.style.color = '#94a3b8';
    emptyLi.style.cursor = 'default';
    emptyLi.textContent = 'Точки опори ще не додані';
    listEl.appendChild(emptyLi);
    return;
  }

  waypoints.forEach((wp) => {
    const geo = new THREE.SphereGeometry(0.22, 20, 20);
    const mat = new THREE.MeshStandardMaterial({
      color: wp.color,
      emissive: wp.color,
      emissiveIntensity: 0.45
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...wp.pos);
    mesh.userData.waypoint = wp;
    scene.add(mesh);
    markerMeshes.push(mesh);

    const li = document.createElement('li');
    li.innerHTML = `<span class="dot" style="background:${wp.color}"></span><span><strong>${wp.tag}</strong> — ${wp.title}</span>`;
    li.addEventListener('click', () => focusWaypoint(wp));
    listEl.appendChild(li);
  });
}

function loadGym(gym) {
  clearCurrentScene();
  currentGym = gym;
  venueTitle.textContent = gym.name;
  gymSelect.value = gym.id;
  setBadge('Завантаження 3D-скану...');

  camera.position.set(...(gym.startPos || [0, 1.75, 4]));
  camera.rotation.set(0, 0, 0);

  renderWaypoints(gym.waypoints);

  loader.load(
    gym.modelPath,
    (gltf) => {
      const model = gltf.scene;
      model.scale.setScalar(gym.modelScale || 1);
      scene.add(model);
      currentModel = model;
      worldObjects.push(model);

      setBadge('Скан завантажено', 'ok');
    },
    (xhr) => {
      if (xhr.total > 0) {
        const pct = Math.round((xhr.loaded / xhr.total) * 100);
        setBadge(`Завантаження: ${pct}%`);
      }
    },
    (err) => {
      console.error('Помилка завантаження моделі:', err);
      setBadge(`Файл не знайдено: ${gym.modelPath}`, 'error');
    }
  );
}

function focusWaypoint(wp) {
  if (wp.camPos) camera.position.set(...wp.camPos);
  camera.lookAt(new THREE.Vector3(...wp.pos));
  showInfoCard(wp);
}

function showInfoCard(wp) {
  document.getElementById('card-tag').textContent = wp.tag;
  document.getElementById('card-tag').style.background = wp.color;
  document.getElementById('card-title').textContent = wp.title;
  document.getElementById('card-desc').textContent = wp.desc;
  document.getElementById('card-meta').textContent = wp.meta;
  document.getElementById('info-card').classList.remove('hidden');
}

document.getElementById('close-card').addEventListener('click', () => {
  document.getElementById('info-card').classList.add('hidden');
});

// Завантажуємо перший зал зі списку (Ніжин, Ніжинська гімназія №3)
loadGym(GYMS[0]);

// ==========================================
// 4. КЕРУВАННЯ РУХОМ (ПК + СМАРТФОН)
// ==========================================
const keys = {};
let isFlyMode = false;
let isCoordMode = false;
let isDraggingMouse = false;
let prevMouse = { x: 0, y: 0 };
const joyInput = { x: 0, y: 0 };

window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button === 0) {
    isDraggingMouse = true;
    prevMouse = { x: e.clientX, y: e.clientY };
  }
});

window.addEventListener('mouseup', () => { isDraggingMouse = false; });

window.addEventListener('mousemove', (e) => {
  if (!isDraggingMouse) return;
  const dx = e.clientX - prevMouse.x;
  const dy = e.clientY - prevMouse.y;
  prevMouse = { x: e.clientX, y: e.clientY };

  camera.rotation.y -= dx * 0.0035;
  camera.rotation.x = Math.max(-Math.PI / 2.1, Math.min(Math.PI / 2.1, camera.rotation.x - dy * 0.0035));
});

let lookTouchId = null;
let prevTouch = { x: 0, y: 0 };

renderer.domElement.addEventListener('touchstart', (e) => {
  for (const t of e.changedTouches) {
    if (lookTouchId === null) {
      lookTouchId = t.identifier;
      prevTouch = { x: t.clientX, y: t.clientY };
    }
  }
}, { passive: true });

renderer.domElement.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) {
      const dx = t.clientX - prevTouch.x;
      const dy = t.clientY - prevTouch.y;
      prevTouch = { x: t.clientX, y: t.clientY };
      camera.rotation.y -= dx * 0.005;
      camera.rotation.x = Math.max(-Math.PI / 2.1, Math.min(Math.PI / 2.1, camera.rotation.x - dy * 0.005));
    }
  }
}, { passive: true });

renderer.domElement.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) lookTouchId = null;
  }
});

const joyZone = document.getElementById('joystick-zone');
const joyStick = document.getElementById('joystick-stick');

joyZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const rect = joyZone.getBoundingClientRect();
  const t = e.touches[0];
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = 35;

  let dx = t.clientX - cx;
  let dy = t.clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
  joyInput.x = dx / maxR;
  joyInput.y = dy / maxR;
}, { passive: false });

joyZone.addEventListener('touchend', () => {
  joyStick.style.transform = 'translate(0px, 0px)';
  joyInput.x = 0;
  joyInput.y = 0;
});

// ==========================================
// 5. КЛІК ПО ТОЧКАХ ОПОРИ ТА РЕЖИМ КООРДИНАТ
// ==========================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  if (isCoordMode) {
    const hits = raycaster.intersectObjects(worldObjects, true);
    if (hits.length > 0) {
      const p = hits[0].point;
      const coordStr = `[${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}]`;
      navigator.clipboard?.writeText(coordStr);
      const toast = document.getElementById('coord-toast');
      toast.textContent = `Скопійовано координати ТО: ${coordStr}`;
      toast.classList.remove('hidden');
      setTimeout(() => toast.classList.add('hidden'), 3500);
    }
    return;
  }

  const markerHits = raycaster.intersectObjects(markerMeshes);
  if (markerHits.length > 0) {
    showInfoCard(markerHits[0].object.userData.waypoint);
  }
});

const btnMode = document.getElementById('btn-mode');
btnMode.addEventListener('click', () => {
  isFlyMode = !isFlyMode;
  btnMode.textContent = isFlyMode ? '🦅 Режим: Політ' : '🚶 Режим: Пішохід';
  btnMode.classList.toggle('active', isFlyMode);
  if (!isFlyMode) camera.position.y = currentGym.eyeHeight || 1.75;
});

const btnCoord = document.getElementById('btn-coord');
btnCoord.addEventListener('click', () => {
  isCoordMode = !isCoordMode;
  btnCoord.textContent = isCoordMode ? '📍 Координати: УВІМК' : '📍 Координати: ВИМК';
  btnCoord.classList.toggle('active', isCoordMode);
});

const helpModal = document.getElementById('help-modal');
document.getElementById('btn-help').addEventListener('click', () => helpModal.classList.remove('hidden'));
document.getElementById('close-help').addEventListener('click', () => helpModal.classList.add('hidden'));

// ==========================================
// 6. ГОЛОВНИЙ ЦИКЛ РЕНДЕРУ
// ==========================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  const speed = currentGym.walkSpeed || 5.5;

  const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);
  const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);

  let moveForward = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) - joyInput.y;
  let moveRight = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) + joyInput.x;

  camera.position.addScaledVector(forward, moveForward * speed * dt);
  camera.position.addScaledVector(right, moveRight * speed * dt);

  if (isFlyMode) {
    const moveUp = (keys['Space'] ? 1 : 0) - (keys['ShiftLeft'] || keys['ShiftRight'] ? 1 : 0);
    camera.position.y += moveUp * speed * dt;
  } else {
    camera.position.y = currentGym.eyeHeight || 1.75;
  }

  const pulse = 1 + Math.sin(clock.elapsedTime * 3.5) * 0.12;
  markerMeshes.forEach((m) => m.scale.setScalar(pulse));

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();