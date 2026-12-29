export class InputSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressed = new Set();
    this.pointer = { x: 0, y: 0, active: false };

    window.addEventListener("keydown", (event) => {
      this.keys.add(event.key.toLowerCase());
      if (!event.repeat) {
        this.justPressed.add(event.key.toLowerCase());
      }
    });
    window.addEventListener("keyup", (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    canvas.addEventListener("pointermove", (event) => {
      const bounds = canvas.getBoundingClientRect();
      this.pointer.x = ((event.clientX - bounds.left) / bounds.width) * canvas.width;
      this.pointer.y = ((event.clientY - bounds.top) / bounds.height) * canvas.height;
    });
    canvas.addEventListener("pointerdown", () => {
      this.pointer.active = true;
    });
    window.addEventListener("pointerup", () => {
      this.pointer.active = false;
    });
  }

  isPressed(key) {
    return this.keys.has(key.toLowerCase());
  }

  consumePressed(key) {
    const normalizedKey = key.toLowerCase();
    const wasPressed = this.justPressed.has(normalizedKey);
    this.justPressed.delete(normalizedKey);
    return wasPressed;
  }
}
