export interface InputState {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  mouseDx: number;
  mouseDy: number;
  locked: boolean;
}

export function createInput(canvas: HTMLCanvasElement): InputState {
  const state: InputState = {
    forward: false, back: false, left: false, right: false,
    up: false, down: false,
    mouseDx: 0, mouseDy: 0,
    locked: false,
  };

  const down = (e: KeyboardEvent, v: boolean) => {
    switch (e.code) {
      case 'KeyW': state.forward = v; break;
      case 'KeyS': state.back = v; break;
      case 'KeyA': state.left = v; break;
      case 'KeyD': state.right = v; break;
      case 'Space': state.up = v; e.preventDefault(); break;
      case 'ShiftLeft': case 'ShiftRight': state.down = v; break;
    }
  };
  window.addEventListener('keydown', (e) => down(e, true));
  window.addEventListener('keyup', (e) => down(e, false));

  canvas.addEventListener('click', () => {
    if (!state.locked) canvas.requestPointerLock();
  });

  document.addEventListener('pointerlockchange', () => {
    state.locked = document.pointerLockElement === canvas;
  });

  document.addEventListener('mousemove', (e) => {
    if (!state.locked) return;
    state.mouseDx += e.movementX;
    state.mouseDy += e.movementY;
  });

  return state;
}
