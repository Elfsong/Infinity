import * as THREE from 'three';
import type { InputState } from './input';

export class FlightCamera {
  public readonly camera: THREE.PerspectiveCamera;
  private yaw = 0;
  private pitch = 0;
  private readonly speed = 8;               // units/s
  private readonly mouseSensitivity = 0.002;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    // Seed yaw/pitch from the camera's current orientation so a prior
    // camera.lookAt(...) call is respected on the first frame.
    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    this.yaw = euler.y;
    this.pitch = euler.x;
  }

  update(dt: number, input: InputState): void {
    // Apply mouse look
    this.yaw -= input.mouseDx * this.mouseSensitivity;
    this.pitch -= input.mouseDy * this.mouseSensitivity;
    this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
    input.mouseDx = 0;
    input.mouseDy = 0;

    const q = new THREE.Quaternion();
    q.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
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

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(this.speed * dt);
      this.camera.position.add(move);
    }
  }
}
