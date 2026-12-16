import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ==========================================
// 1. КОНФІГУРАЦІЯ ДИСТАНЦІЇ (РЕДАГУЙ ТУТ)
// ==========================================
const CONFIG = {
  venueTitle: 'Спортзал №1 • Дистанція III класу',
  // Коли відскануєш зал у Scaniverse, збережи файл у папку models/gym.glb
  // і зміни modelPath: './models/gym.glb'
  modelPath: null,
  modelScale: 1,
  eyeHeight: 1.75, // Висота очей учасника (м)
  walkSpeed: 5.5,

  // Точки опори та етапи (координати [x, y, z] легко брати через кнопку "Координати")
  waypoints: [
    {
      id: 'start',
      tag: 'СТАРТ',
      title: 'Зона старту та маркування спорядження',
      desc: 'Перевірка ІСС, касок та вусів самостраховки. Вхід у робочу зону строго за сигналом судді.',
      meta: 'КВ етапу: 2 хв • Обмеження: не заступати за червону лінію',
      color: '#22c55e',
      pos: [0, 1.5, 9],
      camPos: [0, 1.75, 12]
    },
    {
      id: 'to1',
      tag: 'ТО-1 • Етап 1',
      title: 'Підйом по скельній стінці з верхньою страховкою',
      desc: 'Суддівський карабін закріплений на фермі (висота 6.2 м). Зачепи дозволені тільки в межах зеленого сектора.',
      meta: 'Висота ТО: 6.2 м • Організація ВКС учасниками',
      color: '#f97316',
      pos: [-5.5, 4.2, 2],
      camPos: [-2, 1.75, 5]
    },
    {
      id: 'to2',
      tag: 'ТО-2 • Етап 2',
      title: 'Навісна переправа через умовну річку',
      desc: 'Початок переправи з балкона/ферми. Обов’язковий супровід та фіксація на цільовому березі перед зняттям з перила.',
      meta: 'Довжина прольоту: 14 м • Діаметр мотузки: 10 мм',
      color: '#38bdf8',
      pos: [0, 5.5, -2],
      camPos: [-4, 2.2, 2]
    },
    {
      id: 'to3',
      tag: 'ТО-3 • Етап 3',
      title: 'Спуск по схилу (дюльфер) із самостраховкою',
      desc: 'Суддівська станція на верхній балці. Приземлення строго в зону мату №2 без виходу за обмежувач.',
      meta: 'Висота спуску: 5.8 м • Прусик / Shunt обов’язковий',
      color: '#eab308',
      pos: [6, 4.5, -5],
      camPos: [3, 1.75, -1]
    }
  ]
};

// ==========================================
// 2. ІНІЦІАЛІЗАЦІЯ СЦЕНИ ТА КАМЕРИ
// ==========================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x161e29);
scene.fog = new THREE.Fog(0x161e29, 25, 65);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 150);
camera.position.set(0, CONFIG.eyeHeight, 13);
camera.rotation.order = 'YXZ';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

// Освітлення
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 1.1);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
dirLight.position.set(8, 16, 10);
dirLight.castShadow = true;
scene.add(dirLight);

// ==========================================
// 3. ЗАВАНТАЖЕННЯ СКАНУ АБО ДЕМО-ЗАЛУ
// ==========================================
const worldObjects = [];

function buildDemoGym() {
  const gymGroup = new THREE.Group();

  // Підлога залу (24 x 30 м)
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x3b4a5e, roughness: 0.8 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 30), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  gymGroup.add(floor);

  // Розмітка та сітка для відчуття масштабу (крок 1 метр)
  const grid = new THREE.GridHelper(24, 24, 0x64748b, 0x475569);
  grid.position.y = 0.01;
  gymGroup.add(grid);

  // Стіни
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x263140, roughness: 0.9 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 0.3), wallMat);
  backWall.position.set(0, 4.5, -15);
  gymGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 9, 30), wallMat);
  leftWall.position.set(-12, 4.5, 0);
  gymGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 9, 30), wallMat);
  rightWall.position.set(12, 4.5, 0);
  gymGroup.add(rightWall);

  // Стельові ферми для підвісу етапів
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.4 });
  for (let z = -10; z <= 10; z += 5) {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.45, 0.35), trussMat);
    truss.position.set(0, 7.8, z);
    gymGroup.add(truss);
  }

  // Скеледромний щит біля ТО-1
  const climbWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 6.5, 5),
    new THREE.MeshStandardMaterial({ color: 0x475569 })
  );
  climbWall.position.set(-6.2, 3.25, 2);
  gymGroup.add(climbWall);

  // Гімнастичні мати
  const matMaterial = new THREE.MeshStandardMaterial({ color: 0x1d4ed8 });
  const mat1 = new THREE.Mesh(new THREE.BoxGeometry(3, 0.25, 4), matMaterial);
  mat1.position.set(-4.5, 0.125, 2);
  gymGroup.add(mat1);

  const mat2 = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.25, 3.5), matMaterial);
  mat2.position.set(6, 0.125, -5);
  gymGroup.add(mat2);

  // Умовна натягнута мотузка переправи
  const ropePoints = [new THREE.Vector3(-5.5, 5.5, -2), new THREE.Vector3(6, 5.5, -2)];
  const ropeGeo = new THREE.BufferGeometry().setFromPoints(ropePoints);
  const rope = new THREE.Line(ropeGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
  gymGroup.add(rope);

  scene.add(gymGroup);
  worldObjects.push(gymGroup);
}

if (CONFIG.modelPath) {
  const loader = new GLTFLoader();
  document.getElementById('status-badge').textContent = 'Завантаження 3D-скану...';
  loader.load(
    CONFIG.modelPath,
    (gltf) => {
      const model = gltf.scene;
      model.scale.setScalar(CONFIG.modelScale);
      scene.add(model);
      worldObjects.push(model);
      document.getElementById('status-badge').textContent = 'Реальний скан залу';
    },
    undefined,
    (err) => {
      console.error('Помилка завантаження моделі:', err);
      buildDemoGym();
    }
  );
} else {
  buildDemoGym();
}

// ==========================================
// 4. ІНТЕРАКТИВНІ МАРКЕРИ ТОЧОК ОПОРИ (ТО)
// ==========================================
const markerMeshes = [];
const listEl = document.getElementById('waypoints-list');

CONFIG.waypoints.forEach((wp) => {
  // 3D-сфера на точці опори
  const geo = new THREE.SphereGeometry(0.28, 20, 20);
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

  // Пункт у бічному меню
  const li = document.createElement('li');
  li.innerHTML = `<span class="dot" style="background:${wp.color}"></span><span><strong>${wp.tag}</strong> — ${wp.title}</span>`;
  li.addEventListener('click', () => focusWaypoint(wp));
  listEl.appendChild(li);
});

function focusWaypoint(wp) {
  if (wp.camPos) {
    camera.position.set(...wp.camPos);
  }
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

// ==========================================
// 5. КЕРУВАННЯ РУХОМ (ПК + СМАРТФОН)
// ==========================================
const keys = {};
let isFlyMode = false;
let isCoordMode = false;
let isDraggingMouse = false;
let prevMouse = { x: 0, y: 0 };
const joyInput = { x: 0, y: 0 };

window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

// Огляд мишею (утримуючи ліву кнопку або через PointerLock)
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

// Сенсорний поворот камери пальцем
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

// Сенсорний джойстик ходьби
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
// 6. КЛІК ПО ТОЧКАХ ОПОРИ ТА РЕЖИМ КООРДИНАТ
// ==========================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  // Ігноруємо, якщо це було перетягування камери
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  // Режим отримання координат для розмітки нових ТО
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

  // Перевірка кліку по маркеру ТО
  const markerHits = raycaster.intersectObjects(markerMeshes);
  if (markerHits.length > 0) {
    showInfoCard(markerHits[0].object.userData.waypoint);
  }
});

// Кнопки верхньої панелі
const btnMode = document.getElementById('btn-mode');
btnMode.addEventListener('click', () => {
  isFlyMode = !isFlyMode;
  btnMode.textContent = isFlyMode ? '🦅 Режим: Політ' : '🚶 Режим: Пішохід';
  btnMode.classList.toggle('active', isFlyMode);
  if (!isFlyMode) camera.position.y = CONFIG.eyeHeight;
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
// 7. ГОЛОВНИЙ ЦИКЛ РЕНДЕРУ
// ==========================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);

  const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);
  const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);

  let moveForward = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) - joyInput.y;
  let moveRight = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) + joyInput.x;

  camera.position.addScaledVector(forward, moveForward * CONFIG.walkSpeed * dt);
  camera.position.addScaledVector(right, moveRight * CONFIG.walkSpeed * dt);

  if (isFlyMode) {
    const moveUp = (keys['Space'] ? 1 : 0) - (keys['ShiftLeft'] || keys['ShiftRight'] ? 1 : 0);
    camera.position.y += moveUp * CONFIG.walkSpeed * dt;
  } else {
    camera.position.y = CONFIG.eyeHeight;
  }

  // Легка пульсація маркерів ТО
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