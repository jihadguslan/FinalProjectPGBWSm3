import { Scene } from "./scene.js";

export class GameOverScene extends Scene {
    constructor(manager, audioManager) {
        super(manager, audioManager);
        this.retryBtn = { x: 370, y: 440, width: 250, height: 62 };
        this.menuBtn = { x: 660, y: 440, width: 250, height: 62 };
        this.hoverRetry = false;
        this.hoverMenu = false;
    }

    enter() {
        this.hoverRetry = false;
        this.hoverMenu = false;
        this.audioManager.stopBGM();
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
        this.hoverRetry = this.isInside(x, y, this.retryBtn);
        this.hoverMenu = this.isInside(x, y, this.menuBtn);
    }

    handleMouseDown(x, y) {
        if (this.isInside(x, y, this.retryBtn)) {
            // Ulangi level saat ini
            this.manager.changeScene("Gameplay");
        } else if (this.isInside(x, y, this.menuBtn)) {
            // Kembali ke Main Menu
            this.manager.changeScene("MainMenu");
        }
    }

    handleInput(event) {
        if (event.type === "keydown" && event.key === " ") {
            this.manager.changeScene("Gameplay");
        }
    }

    draw(ctx) {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, 1280, 720);

        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(300, 160, 680, 400, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ef4444";
        ctx.font = "bold 50px Arial";
        ctx.textAlign = "center";
        ctx.fillText("GUDANG OVERFLOW!", 640, 255);

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "20px Arial";
        ctx.fillText("Antrean paket di konveyor meluap melewati batas pintu masuk.", 640, 310);

        ctx.fillStyle = "#facc15";
        ctx.font = "bold 22px Arial";
        ctx.fillText(
            `Level Terakhir: ${this.manager.currentLevel}   |   Sisa Koin: 💰 ${this.manager.coins}`,
            640,
            365
        );

        // Tombol ULANGI LEVEL
        ctx.fillStyle = this.hoverRetry ? "#38bdf8" : "#0284c7";
        ctx.beginPath();
        ctx.roundRect(this.retryBtn.x, this.retryBtn.y, this.retryBtn.width, this.retryBtn.height, 12);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 20px Arial";
        ctx.fillText("↻  ULANGI LEVEL", this.retryBtn.x + 125, this.retryBtn.y + 38);

        // Tombol MENU UTAMA
        ctx.fillStyle = this.hoverMenu ? "#64748b" : "#475569";
        ctx.beginPath();
        ctx.roundRect(this.menuBtn.x, this.menuBtn.y, this.menuBtn.width, this.menuBtn.height, 12);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.fillText("🏠  MENU UTAMA", this.menuBtn.x + 125, this.menuBtn.y + 38);
    }
}