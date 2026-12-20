export class InputManager {
  public keys = new Set<string>();
  public justPressed = new Set<string>();
  public mouseDownLeft = false;
  public mouseDownRight = false;
  public mouseDeltaX = 0;
  public mouseDeltaY = 0;
  public wheelDelta = 0;
  public pointerLocked = false;
  public uiBlocking = false;

  constructor(canvasContainer: HTMLElement) {
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDownLeft = this.mouseDownRight = false;
      this.endFrame();
    });
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (!this.keys.has(code)) {
        this.justPressed.add(code);
      }
      this.keys.add(code);
      if (code === 'Tab' || code === 'Space') {
        if (this.pointerLocked) e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('mousedown', (e) => {
      if (this.uiBlocking) return;
      if (!this.pointerLocked && document.getElementById('start-screen')?.classList.contains('hidden')) {
        Promise.resolve(canvasContainer.requestPointerLock?.()).catch(() => {});
      }
      if (e.button === 0) this.mouseDownLeft = true;
      if (e.button === 2) this.mouseDownRight = true;
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDownLeft = false;
      if (e.button === 2) this.mouseDownRight = false;
    });

    window.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('mousemove', (e) => {
      if (this.pointerLocked && !this.uiBlocking) {
        this.mouseDeltaX += e.movementX;
        this.mouseDeltaY += e.movementY;
      }
    });

    window.addEventListener('wheel', (e) => {
      if (this.pointerLocked && !this.uiBlocking) {
        this.wheelDelta += Math.sign(e.deltaY);
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === canvasContainer;
    });
  }

  isDown(code: string): boolean {
    return this.keys.has(code);
  }

  consumePress(code: string): boolean {
    if (this.justPressed.has(code)) {
      this.justPressed.delete(code);
      return true;
    }
    return false;
  }

  endFrame(): void {
    this.justPressed.clear();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.wheelDelta = 0;
  }
}
