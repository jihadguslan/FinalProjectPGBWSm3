export class SceneManager {
    constructor() {
        this.scenes = {};
        this.currentScene = null;
        this.currentLevel = 1;
        this.coins = 0;

        // State Upgrade (Level 1 = default awal)
        this.upgrades = {
            playerSpeed: 1,    // +0.8 speed per level
            truckCapacity: 1,  // 3 + (level - 1) paket per truk
            bufferSlots: 1,    // 2 + (level - 1) slot meja simpanan (maks 4)
            truckDelivery: 1   // Waktu tunggu truk: 9.0s -> 7.0s -> 5.0s -> 3.0s
        };
    }

    addScene(name, scene) {
        this.scenes[name] = scene;
    }

    changeScene(name) {
        if (this.currentScene) {
            this.currentScene.exit();
        }
        this.currentScene = this.scenes[name];
        if (this.currentScene) {
            this.currentScene.enter();
        }
    }

    update() {
        if (this.currentScene) this.currentScene.update();
    }

    draw(ctx) {
        if (this.currentScene) this.currentScene.draw(ctx);
    }
}