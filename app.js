import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const $ = (selector) => document.querySelector(selector);
const canvas = $("#visualizer");
const audioInput = $("#audioInput");
const playButton = $("#playButton");
const seekBar = $("#seekBar");
const volumeBar = $("#volumeBar");
const muteButton = $("#muteButton");
const dropOverlay = $("#dropOverlay");
const frequencyLine = $("#frequencyLine");

const palette = {
  halo: { color: 0xc7ff3d, css: "#c7ff3d", rgb: "199, 255, 61", bg: 0x08090d },
  pulse: { color: 0xff5d8f, css: "#ff5d8f", rgb: "255, 93, 143", bg: 0x0b080e },
  void: { color: 0x75d7ff, css: "#75d7ff", rgb: "117, 215, 255", bg: 0x05090e },
};

let audio;
let audioContext;
let analyser;
let source;
let frequencyData = new Uint8Array(128);
let style = "halo";
let dragDepth = 0;
let objectUrl;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(palette.halo.bg);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(palette.halo.bg, 0.045);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 0, 11);

const group = new THREE.Group();
group.position.x = innerWidth > 800 ? 2.2 : 0;
scene.add(group);

const orbGeometry = new THREE.IcosahedronGeometry(2.15, 5);
const orbBase = Float32Array.from(orbGeometry.attributes.position.array);
const orbMaterial = new THREE.MeshBasicMaterial({
  color: palette.halo.color,
  wireframe: true,
  transparent: true,
  opacity: 0.42,
  blending: THREE.AdditiveBlending,
});
const orb = new THREE.Mesh(orbGeometry, orbMaterial);
group.add(orb);

const core = new THREE.Mesh(
  new THREE.SphereGeometry(1.72, 64, 64),
  new THREE.MeshBasicMaterial({ color: 0x0c0e12, transparent: true, opacity: 0.82 })
);
group.add(core);

const rings = new THREE.Group();
for (let i = 0; i < 3; i++) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.15 + i * 0.43, 0.008 + i * 0.004, 8, 180),
    new THREE.MeshBasicMaterial({ color: palette.halo.color, transparent: true, opacity: 0.2 - i * 0.045 })
  );
  ring.rotation.set(Math.PI * (0.28 + i * 0.16), Math.PI * (0.08 + i * 0.24), i * 0.3);
  rings.add(ring);
}
group.add(rings);

const particleCount = 1800;
const particlePositions = new Float32Array(particleCount * 3);
const particleBase = new Float32Array(particleCount * 3);
for (let i = 0; i < particleCount; i++) {
  const radius = 3.4 + Math.random() * 3.2;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  const x = radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.sin(phi) * Math.sin(theta);
  const z = radius * Math.cos(phi) * 0.65;
  particlePositions.set([x, y, z], i * 3);
  particleBase.set([x, y, z], i * 3);
}
const particleGeometry = new THREE.BufferGeometry();
particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
const particles = new THREE.Points(
  particleGeometry,
  new THREE.PointsMaterial({
    color: palette.halo.color,
    size: 0.025,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
);
group.add(particles);

const bars = new THREE.Group();
for (let i = 0; i < 96; i++) {
  const angle = (i / 96) * Math.PI * 2;
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.28, 0.018),
    new THREE.MeshBasicMaterial({ color: palette.halo.color, transparent: true, opacity: 0.55 })
  );
  bar.position.set(Math.cos(angle) * 2.7, Math.sin(angle) * 2.7, 0);
  bar.rotation.z = angle - Math.PI / 2;
  bar.userData.angle = angle;
  bars.add(bar);
}
group.add(bars);

for (let i = 0; i < 72; i++) {
  const line = document.createElement("i");
  line.style.height = `${10 + Math.random() * 70}%`;
  frequencyLine.appendChild(line);
}

function setupAudio(file) {
  const audioExtension = /\.(mp3|wav|m4a|ogg|aac|flac)$/i;
  if (!file || (!file.type.startsWith("audio/") && !audioExtension.test(file.name))) return;
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(file);
  if (!audio) {
    audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.addEventListener("timeupdate", updatePlaybackUI);
    audio.addEventListener("loadedmetadata", updatePlaybackUI);
    audio.addEventListener("ended", () => playButton.classList.remove("playing"));
  }
  audio.src = objectUrl;
  audio.volume = Number(volumeBar.value);
  $("#trackName").textContent = file.name.replace(/\.[^.]+$/, "");
  $("#trackMeta").textContent = `${file.type.split("/")[1]?.toUpperCase() || "AUDIO"} · LOCAL FILE`;
  document.body.classList.add("has-track");
  initAudioGraph();
  audio.play();
  playButton.classList.add("playing");
}

function initAudioGraph() {
  if (audioContext) {
    audioContext.resume();
    return;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  audioContext = new AudioContextClass();
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.82;
  frequencyData = new Uint8Array(analyser.frequencyBinCount);
  source = audioContext.createMediaElementSource(audio);
  source.connect(analyser);
  analyser.connect(audioContext.destination);
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

function updatePlaybackUI() {
  $("#currentTime").textContent = formatTime(audio.currentTime);
  $("#duration").textContent = formatTime(audio.duration);
  seekBar.value = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
}

playButton.addEventListener("click", () => {
  if (!audio) return;
  initAudioGraph();
  if (audio.paused) audio.play();
  else audio.pause();
  playButton.classList.toggle("playing", !audio.paused);
});

seekBar.addEventListener("input", () => {
  if (audio?.duration) audio.currentTime = (seekBar.value / 100) * audio.duration;
});
volumeBar.addEventListener("input", () => { if (audio) audio.volume = volumeBar.value; });
muteButton.addEventListener("click", () => { if (audio) audio.muted = !audio.muted; });
audioInput.addEventListener("change", (event) => setupAudio(event.target.files[0]));

document.addEventListener("dragenter", (event) => {
  event.preventDefault();
  dragDepth++;
  dropOverlay.classList.add("visible");
});
document.addEventListener("dragover", (event) => event.preventDefault());
document.addEventListener("dragleave", () => {
  dragDepth--;
  if (dragDepth <= 0) dropOverlay.classList.remove("visible");
});
document.addEventListener("drop", (event) => {
  event.preventDefault();
  dragDepth = 0;
  dropOverlay.classList.remove("visible");
  setupAudio(event.dataTransfer.files[0]);
});

document.addEventListener("keydown", (event) => {
  if (event.code === "Space" && audio) {
    event.preventDefault();
    playButton.click();
  }
});

$("#fullscreenButton").addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
});

document.querySelectorAll(".style-option").forEach((button) => {
  button.addEventListener("click", () => {
    style = button.dataset.style;
    const colors = palette[style];
    document.querySelectorAll(".style-option").forEach((item) => item.classList.toggle("active", item === button));
    document.documentElement.style.setProperty("--accent", colors.css);
    document.documentElement.style.setProperty("--accent-rgb", colors.rgb);
    renderer.setClearColor(colors.bg);
    scene.fog.color.setHex(colors.bg);
    orbMaterial.color.setHex(colors.color);
    particles.material.color.setHex(colors.color);
    rings.children.forEach((ring) => ring.material.color.setHex(colors.color));
    bars.children.forEach((bar) => bar.material.color.setHex(colors.color));
  });
});

function animate(time) {
  requestAnimationFrame(animate);
  const t = time * 0.001;
  if (analyser) analyser.getByteFrequencyData(frequencyData);

  const bass = analyser ? frequencyData.slice(0, 12).reduce((a, b) => a + b, 0) / 3060 : 0.08 + Math.sin(t) * 0.02;
  const mids = analyser ? frequencyData.slice(12, 55).reduce((a, b) => a + b, 0) / 10965 : 0.05;
  const highs = analyser ? frequencyData.slice(55).reduce((a, b) => a + b, 0) / ((frequencyData.length - 55) * 255) : 0.03;

  const positions = orbGeometry.attributes.position.array;
  const intensity = style === "pulse" ? 0.62 : style === "void" ? 0.3 : 0.45;
  for (let i = 0; i < positions.length; i += 3) {
    const bx = orbBase[i], by = orbBase[i + 1], bz = orbBase[i + 2];
    const wave = Math.sin(bx * 2.1 + t * 1.8) * Math.cos(by * 2.2 - t) * intensity * mids;
    const scale = 1 + bass * 0.22 + wave;
    positions[i] = bx * scale;
    positions[i + 1] = by * scale;
    positions[i + 2] = bz * scale;
  }
  orbGeometry.attributes.position.needsUpdate = true;

  bars.children.forEach((bar, i) => {
    const value = analyser ? frequencyData[(i * 2) % frequencyData.length] / 255 : 0.08;
    const length = 0.18 + value * (style === "pulse" ? 2.2 : 1.35);
    bar.scale.y += (length - bar.scale.y) * 0.25;
    const radius = 2.65 + value * 0.18;
    bar.position.x = Math.cos(bar.userData.angle) * radius;
    bar.position.y = Math.sin(bar.userData.angle) * radius;
  });

  const pointPositions = particleGeometry.attributes.position.array;
  for (let i = 0; i < particleCount; i++) {
    const ix = i * 3;
    const energy = analyser ? frequencyData[i % frequencyData.length] / 255 : 0.05;
    const spread = 1 + energy * (style === "void" ? -0.08 : 0.12);
    pointPositions[ix] = particleBase[ix] * spread;
    pointPositions[ix + 1] = particleBase[ix + 1] * spread;
    pointPositions[ix + 2] = particleBase[ix + 2] * spread;
  }
  particleGeometry.attributes.position.needsUpdate = true;

  [...frequencyLine.children].forEach((line, i) => {
    const value = analyser ? frequencyData[(i * 2) % frequencyData.length] / 255 : Math.random() * .12;
    line.style.height = `${10 + value * 85}%`;
  });

  orb.rotation.y = t * 0.11;
  orb.rotation.x = Math.sin(t * 0.25) * 0.22;
  core.scale.setScalar(1 + bass * 0.08);
  rings.rotation.z = t * 0.035;
  rings.rotation.y = t * -0.045;
  particles.rotation.y = t * (style === "void" ? -0.028 : 0.018);
  particles.material.opacity = 0.25 + highs * 0.7;
  orbMaterial.opacity = 0.22 + mids * 0.65;
  group.scale.setScalar(1 + bass * 0.035);
  renderer.render(scene, camera);
}

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  group.position.x = innerWidth > 800 ? 2.2 : 0;
});

animate(0);
