import * as THREE from 'three';
import { ARENA } from '../../../shared/protocol';

export function buildArena(scene: THREE.Scene): void {
  const floorGeo = new THREE.PlaneGeometry(ARENA.width, ARENA.depth);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x3a3a42 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(ARENA.width, 30, 0x555566, 0x2a2a33);
  scene.add(grid);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x22232b });
  const wallThickness = 1;
  const halfW = ARENA.width / 2;
  const halfD = ARENA.depth / 2;
  const wallSpecs = [
    { w: ARENA.width + wallThickness * 2, d: wallThickness, x: 0, z: -halfD },
    { w: ARENA.width + wallThickness * 2, d: wallThickness, x: 0, z: halfD },
    { w: wallThickness, d: ARENA.depth, x: -halfW, z: 0 },
    { w: wallThickness, d: ARENA.depth, x: halfW, z: 0 },
  ];
  for (const spec of wallSpecs) {
    const geo = new THREE.BoxGeometry(spec.w, ARENA.wallHeight, spec.d);
    const mesh = new THREE.Mesh(geo, wallMat);
    mesh.position.set(spec.x, ARENA.wallHeight / 2, spec.z);
    scene.add(mesh);
  }

  const obstacleMat = new THREE.MeshStandardMaterial({ color: 0x556074 });
  for (const ob of ARENA.obstacles) {
    const geo = new THREE.BoxGeometry(ob.w, ob.h, ob.d);
    const mesh = new THREE.Mesh(geo, obstacleMat);
    mesh.position.set(ob.x, ob.h / 2, ob.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  const hemi = new THREE.HemisphereLight(0xbbccff, 0x33362e, 0.9);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffffff, 1.1);
  sun.position.set(30, 50, 20);
  sun.castShadow = true;
  scene.add(sun);
}
