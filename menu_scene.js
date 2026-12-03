import { Scene } from "./scene.js";

export class MainMenuScene extends Scene {
    constructor(manager, audioManager) {
        super(manager, audioManager);
        this.startBtn = { x: 490, y: 470, width: 300, height: 68 };
        this.isHovered = false;
    }

    enter() {
        this.isHovered = false;
        this.audioManager.playBGM("Aset/Audio/Menu BGM.mp3", true);
    }

    isInside(mx, my, rect) {
        return (
            mx >= rect.x &&
            mx <= rect.x + rect.width &&
            my >= rect.y &&
            my <= rect.y + rect.height
        );
    }

    handleMouseMove(x, y) {
        this.isHovered = this.isInside(x, y, this.startBtn);
    }

    handleMouseDown(x, y) {
        if (this.isInside(x, y, this.startBtn)) {
            this.manager.currentLevel = 1;
            this.manager.coins = 0;
            this.manager.upgrades = {
                playerSpeed: 1,
                truckCapacity: 1,
                bufferSlots: 1,
                truckDelivery: 1
            };
            this.manager.changeScene("Gameplay");
        }
    }

    handleInput(event) {
        if (event.type === "keydown" && (event.key === " " || event.key === "Enter")) {
            this.handleMouseDown(this.startBtn.x + 10, this.startBtn.y + 10);
        }
    }

    draw(ctx) {
        // Background gudang gelap modern
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, 1280, 720);

        // Panel kartu tengah
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(240, 110, 800, 490, 20);
        ctx.fill();
        ctx.stroke();

        // Judul Game
        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 52px Arial";
        ctx.textAlign = "center";
        ctx.fillText("KARGO NUSANTARA", 640, 205);

        ctx.fillStyle = "#94a3b8";
        ctx.font = "20px Arial";
        ctx.fillText("Warehouse & Conveyor Logistics Manager", 640, 245);

        // Box Panduan Singkat
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.roundRect(310, 280, 660, 150, 12);
        ctx.fill();

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "16px Arial";
        ctx.fillText("• [WASD / Panah] Gerakkan pekerja gudang", 640, 318);
        ctx.fillText("• [SPASI / E] Ambil paket di konveyor, taruh di meja simpanan, atau muat ke truk", 640, 350);
        ctx.fillText("• Penuhi kuota tiap wilayah & jangan biarkan konveyor penuh meluap!", 640, 382);
        ctx.fillText("• Kumpulkan koin untuk upgrade sepatu, truk, dan slot meja antar-shift", 640, 414);

        // Tombol MULAI SHIFT
        ctx.save();
        ctx.fillStyle = this.isHovered ? "#22c55e" : "#16a34a";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = this.isHovered ? 3 : 0;
        ctx.beginPath();
        ctx.roundRect(this.startBtn.x, this.startBtn.y, this.startBtn.width, this.startBtn.height, 14);
        ctx.fill();
        if (this.isHovered) ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 24px Arial";
        ctx.fillText("▶  MULAI SHIFT", 640, this.startBtn.y + 42);
        ctx.restore();
    }
}