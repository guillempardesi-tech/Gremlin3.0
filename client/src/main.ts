import * as THREE from 'three';
import { PLAYER_EYE_HEIGHT } from '../../shared/movement';
import type { ServerMessage } from '../../shared/protocol';
import { buildArena } from './game/Arena';
import { InputController } from './game/InputController';
import { LocalPlayer } from './game/LocalPlayer';
import { RemotePlayers } from './game/RemotePlayers';
import { Weapon } from './game/Weapon';
import { Connection } from './net/Connection';
import { HUD } from './ui/HUD';
import './style.css';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const nameInput = document.getElementById('name-input') as HTMLInputElement;
const playButton = document.getElementById('play-button') as HTMLButtonElement;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x161622);
scene.fog = new THREE.Fog(0x161622, 30, 90);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 500);
camera.rotation.order = 'YXZ';

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

buildArena(scene);

const hud = new HUD();
const connection = new Connection();
const input = new InputController(canvas);
const weapon = new Weapon(scene);
const remotePlayers = new RemotePlayers(scene);

let localPlayer = new LocalPlayer({ x: 0, y: 0, z: 0 });
let myId: string | null = null;
let connected = false;
let alive = true;

input.onShoot(() => {
  if (!connected || !alive) return;
  const shot = weapon.fire(camera);
  if (shot) connection.send({ type: 'shoot', ...shot });
});

function onServerMessage(msg: ServerMessage): void {
  switch (msg.type) {
    case 'welcome':
      myId = msg.id;
      break;

    case 'state': {
      localPlayer.reconcile(msg.you.pos, msg.you.lastProcessedInputSeq);
      hud.setHealth(msg.you.health);
      if (myId) {
        remotePlayers.sync(msg.players, myId);
        hud.updateScoreboard(msg.players, myId);
        const me = msg.players.find((p) => p.id === myId);
        if (me) {
          if (me.alive && !alive) hud.setStatus('');
          alive = me.alive;
          if (!alive) hud.setStatus('You died — respawning…');
        }
      }
      break;
    }

    case 'hit':
      if (myId && msg.shooterId === myId) hud.showHitMarker();
      if (myId && msg.targetId === myId) hud.showDamageFlash();
      break;

    case 'kill': {
      if (myId && msg.killerId === myId) {
        hud.addKillFeedEntry(`You eliminated ${msg.victimName}`);
      } else if (myId && msg.victimId === myId) {
        hud.addKillFeedEntry(`${msg.killerName} eliminated you`);
      } else {
        hud.addKillFeedEntry(`${msg.killerName} eliminated ${msg.victimName}`);
      }
      break;
    }

    case 'respawn':
      if (myId && msg.id === myId) {
        localPlayer.teleport(msg.pos);
        alive = true;
        hud.setStatus('');
      }
      break;

    case 'playerLeft':
      remotePlayers.remove(msg.id);
      break;
  }
}

function onDisconnected(): void {
  connected = false;
  myId = null;
  hud.setStatus('');
  hud.showMenu();
  hud.setMenuError('Disconnected from server.');
  playButton.disabled = false;
  document.exitPointerLock();
}

playButton.addEventListener('click', () => {
  if (connected) {
    hud.hideMenu();
    input.requestLock();
    return;
  }

  const name = nameInput.value.trim().slice(0, 20) || 'Player';
  hud.setMenuError('');
  playButton.disabled = true;
  hud.hideMenu();
  input.requestLock();

  connection
    .connect(name, onServerMessage, onDisconnected)
    .then(() => {
      connected = true;
      playButton.disabled = false;
    })
    .catch((err: Error) => {
      playButton.disabled = false;
      hud.showMenu();
      hud.setMenuError(err.message);
      document.exitPointerLock();
    });
});

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== canvas && connected) {
    hud.showMenu();
    input.reset();
  }
});

let lastFrame = performance.now();

function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;

  if (connected && alive && input.isLocked) {
    const appliedInput = localPlayer.applyInput({
      moveX: input.moveX,
      moveZ: input.moveZ,
      yaw: input.yaw,
      pitch: input.pitch,
      jump: input.jump,
      sprint: input.sprint,
      dtMs: dt * 1000,
    });
    connection.send({ type: 'input', input: appliedInput });
  }

  camera.position.set(
    localPlayer.move.pos.x,
    localPlayer.move.pos.y + PLAYER_EYE_HEIGHT,
    localPlayer.move.pos.z,
  );
  camera.rotation.y = input.yaw;
  camera.rotation.x = input.pitch;

  remotePlayers.update(dt);
  weapon.update();
  hud.tick();

  renderer.render(scene, camera);
}

requestAnimationFrame(frame);
