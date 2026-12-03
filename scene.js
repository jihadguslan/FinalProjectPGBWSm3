export class Scene {
    constructor(manager, audioManager) {
        this.manager = manager;
        this.audioManager = audioManager;
    }
    enter() {}
    exit() {}
    update() {}
    draw(ctx) {}
    handleInput(event) {}
    handleMouseMove(x, y) {}
    handleMouseDown(x, y) {}
    handleMouseHover(x, y) {}
}