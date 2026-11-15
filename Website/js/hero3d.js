/* Hero 3D: soft pastel shapes drifting behind Majkel.
   Classic script so it works from file:// (THREE r147 UMD from jsDelivr).
   Pointer parallax tilts the whole group gently; no cursor beam, no scroll effects. */
(function () {
  "use strict";

  var canvas = document.getElementById("hero3d");
  if (!canvas || !window.THREE) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  } catch (err) {
    canvas.style.display = "none";
    return;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  var scene = new THREE.Scene();

  var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
  camera.position.set(0, 0, 9);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfe4ff, 1.05));
  var sun = new THREE.DirectionalLight(0xffffff, 0.85);
  sun.position.set(4, 6, 6);
  scene.add(sun);

  var world = new THREE.Group();
  scene.add(world);

  var PASTELS = [0xcfe4ff, 0xa9ccff, 0xe8f1ff, 0xbcd8fb, 0x8fb4e8, 0xffffff];
  var rand = function (a, b) { return a + Math.random() * (b - a); };

  /* rounded blobby shapes: spheres, a donut, a capsule and a little cloud */
  function addShape(geometry, color, pos, scale, opts) {
    var mat = new THREE.MeshToonMaterial({ color: color });
    var mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.scale.set(scale, scale, scale);
    if (opts && opts.squash) mesh.scale.y *= opts.squash;
    mesh.rotation.set(rand(0, Math.PI), rand(0, Math.PI), rand(0, Math.PI));
    world.add(mesh);
    world.children[world.children.length - 1].userData = {
      baseY: pos[1],
      phase: rand(0, Math.PI * 2),
      amp: rand(0.1, 0.22),
      spin: rand(0.05, 0.18) * (Math.random() < 0.5 ? -1 : 1),
      mat: mat
    };
  }

  var palette = [PASTELS[0], PASTELS[1], PASTELS[2], PASTELS[3], PASTELS[4]];

  addShape(new THREE.SphereGeometry(0.62, 40, 32), palette[3], [-3.1, 1.5, -1.6], 1, { squash: 0.9 });
  addShape(new THREE.TorusGeometry(0.52, 0.22, 24, 48), palette[0], [3.2, 1.7, -1.2], 1);
  addShape(new THREE.SphereGeometry(0.4, 32, 24), palette[1], [-2.6, -1.4, -0.6], 1, { squash: 0.82 });
  addShape(new THREE.SphereGeometry(0.55, 40, 32), palette[2], [2.9, -1.5, -1.4], 1, { squash: 0.85 });
  addShape(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.34, 0.5, 8, 20) : new THREE.CylinderGeometry(0.34, 0.34, 1.1, 24), palette[4], [-3.4, 0.1, -2.0], 1);
  addShape(new THREE.SphereGeometry(0.34, 32, 24), palette[1], [3.4, 0.0, -1.8], 1, { squash: 0.8 });
  addShape(new THREE.SphereGeometry(0.26, 28, 20), palette[0], [-1.9, 2.0, -2.4], 1);
  addShape(new THREE.SphereGeometry(0.3, 28, 20), palette[4], [2.0, 2.1, -2.6], 1);
  addShape(new THREE.SphereGeometry(0.22, 28, 20), palette[2], [0.1, -2.0, -2.2], 1);

  /* a small cloud: three white spheres fused visually */
  var cloud = new THREE.Group();
  [[-0.42, 0, 0, 0.4], [0.36, 0.06, 0, 0.46], [0.02, 0.28, 0, 0.36]].forEach(function (s) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(s[3], 32, 24), new THREE.MeshToonMaterial({ color: 0xffffff }));
    m.position.set(s[0], s[1], s[2]);
    cloud.add(m);
  });
  cloud.position.set(-0.6, 2.2, -2.8);
  cloud.userData = { baseY: 2.2, phase: 1.4, amp: 0.12, spin: 0.04 };
  world.add(cloud);

  /* sizing */
  function resize() {
    var w = canvas.clientWidth || canvas.parentElement.clientWidth;
    var h = canvas.clientHeight || canvas.parentElement.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  /* gentle pointer parallax (lerped, tilts the group a few degrees) */
  var targetX = 0, targetY = 0;
  window.addEventListener("pointermove", function (e) {
    targetX = (e.clientX / window.innerWidth) * 2 - 1;
    targetY = (e.clientY / window.innerHeight) * 2 - 1;
  });

  var clock = new THREE.Clock();
  var introT0 = null;
  function tick() {
    var t = clock.getElapsedTime();
    /* opening: the pastel shapes scale in during the first second */
    if (introT0 === null) introT0 = t;
    var intro = Math.min(1, (t - introT0) / 1.1);
    world.scale.setScalar(0.55 + 0.45 * (1 - Math.pow(1 - intro, 3)));
    for (var i = 0; i < world.children.length; i++) {
      var m = world.children[i];
      var d = m.userData;
      m.position.y = d.baseY + Math.sin(t * 0.8 + d.phase) * d.amp;
      m.rotation.y += d.spin * 0.008;
      m.rotation.x += d.spin * 0.004;
    }
    world.rotation.y += (targetX * 0.09 - world.rotation.y) * 0.04;
    world.rotation.x += (targetY * 0.05 - world.rotation.x) * 0.04;
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  tick();
})();
