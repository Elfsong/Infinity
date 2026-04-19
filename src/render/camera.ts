import * as THREE from 'three';
import type { InputState } from './input';

// Low-frequency noise for camera "breathing". Two sine waves at incommensurate
// frequencies produce a quasi-periodic micro-drift that never feels looped.
function breath(t: number, seed: number): number {
  return (
    Math.sin(t * 0.37 + seed) * 0.5 +
    Math.sin(t * 0.91 + seed * 1.7) * 0.5
  ) * 0.5;
}

export interface FlightTelemetry {
  /** Camera speed in world units/s (0 when idle). */
  speed: number;
  /** Wall time (seconds since FlightCamera was constructed). */
  time: number;
}

export class FlightCamera {
  public readonly camera: THREE.PerspectiveCamera;
  private yaw = 0;
  private pitch = 0;
  private readonly baseSpeed = 8;                   // units/s
  private readonly mouseSensitivity = 0.002;
  private readonly breathAmount = 0.0035;           // radians, very subtle
  private t = 0;

  /** Last frame's actual displacement magnitude, for speed-coupled effects. */
  public lastSpeed = 0;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    this.yaw = euler.y;
    this.pitch = euler.x;
  }

  update(dt: number, input: InputState): FlightTelemetry {
    this.t += dt;

    // Mouse look
    this.yaw -= input.mouseDx * this.mouseSensitivity;
    this.pitch -= input.mouseDy * this.mouseSensitivity;
    this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
    input.mouseDx = 0;
    input.mouseDy = 0;

    // Apply breathing: small quasi-random pitch/yaw jitter on top of user look.
    const breathPitch = breath(this.t, 0.0) * this.breathAmount;
    const breathYaw = breath(this.t, 5.3) * this.breathAmount;

    const q = new THREE.Quaternion();
    q.setFromEuler(new THREE.Euler(
      this.pitch + breathPitch,
      this.yaw + breathYaw,
      0,
      'YXZ',
    ));
    this.camera.quaternion.copy(q);

    // Move
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const up = new THREE.Vector3(0, 1, 0);

    const move = new THREE.Vector3();
    if (input.forward) move.add(forward);
    if (input.back) move.sub(forward);
    if (input.right) move.add(right);
    if (input.left) move.sub(right);
    if (input.up) move.add(up);
    if (input.down) move.sub(up);

    let speed = 0;
    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(this.baseSpeed * dt);
      this.camera.position.add(move);
      speed = this.baseSpeed;
    }
    this.lastSpeed = speed;

    return { speed, time: this.t };
  }
}
