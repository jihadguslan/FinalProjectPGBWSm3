import { SceneManager } from "./scene_manager.js";
import { MainMenuScene } from "./menu_scene.js";
import { GameplayScene } from "./gameplay_scene.js";
import { GameOverScene } from "./gameover_scene.js";
import { AudioManager } from "./audio_manager.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const audioManager = new AudioManager();
audioManager.addSFX("Start", "Aset/Audio/Start.wav");
audioManager.addSFX("Salah", "Aset/Audio/Spike.wav");
audioManager.addSFX("Footstep", "Aset/Audio/FootStep.mp3");
audioManager.addSFX("PlacePacket", "Aset/Audio/PlacePacket.mp3");
audioManager.addSFX("Coin", "Aset/Audio/Coin.wav");
audioManager.addSFX("PopUpUpgrade", "Aset/Audio/PopUpUpgrade.mp3");
audioManager.addSFX("Warning", "Aset/Audio/Warning Klaxon.mp3");
audioManager.addSFX("PickPacket", "Aset/Audio/PickPacket.mp3");
audioManager.addSFX("Whoosh", "Aset/Audio/Whoosh.mp3");
audioManager.addSFX("Plop", "Aset/Audio/Plop.mp3");
audioManager.addSFX("PowerUp", "Aset/Audio/PowerUp.mp3");
audioManager.addSFX("CarDeliver", "Aset/Audio/StarterEngine.mp3");

const manager = new SceneManager();
manager.addScene("MainMenu", new MainMenuScene(manager, audioManager));
manager.addScene("Gameplay", new GameplayScene(manager, audioManager));
manager.addScene("GameOver", new GameOverScene(manager, audioManager));

// Mulai dari Main Menu
manager.changeScene("MainMenu");

// Konversi posisi mouse layar ke koordinat virtual 1280x720
function getVirtualMousePos(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY
    };
}

canvas.addEventListener("mousemove", (event) => {
    const pos = getVirtualMousePos(event);
    if (manager.currentScene) {
        manager.currentScene.handleMouseMove(pos.x, pos.y);
    }
});

canvas.addEventListener("mousedown", (event) => {
    const pos = getVirtualMousePos(event);
    if (manager.currentScene) {
        manager.currentScene.handleMouseDown(pos.x, pos.y);
    }
});

["keydown", "keyup"].forEach((eventType) => {
    document.addEventListener(eventType, (event) => {
        if (event.key === " ") event.preventDefault();
        if (manager.currentScene) {
            manager.currentScene.handleInput(event);
        }
    });
});

function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    manager.update();
    manager.draw(ctx);
    requestAnimationFrame(gameLoop);
}

gameLoop();