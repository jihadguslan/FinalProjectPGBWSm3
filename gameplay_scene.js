import { Scene } from "./scene.js";
import { ConveyorPath } from "./conveyor.js";
import { Package, Player, BufferTable, CargoTruck } from "./entity.js";

export class GameplayScene extends Scene {
    constructor(manager, audioManager) {
        super(manager, audioManager);
        this.conveyor = new ConveyorPath();
        this.player = null;
        this.bufferTable = null;
        this.trucks = [];
        this.packages = [];
        this.floatingTexts = [];

        this.keys = { up: false, down: false, left: false, right: false };

        // Pakai waktu real-time (milidetik) biar konsisten di semua refresh rate layar
        this.nextSpawnTime = 0;

        this.isOverflowing = false;
        this.overflowMaxTime = 8.0;
        this.overflowTimer = this.overflowMaxTime;
        this.gameState = "PLAYING";
        this.particles = [];
        
        this.upgradeButtons = [];
        this.nextLevelBtn = { x: 470, y: 515, width: 340, height: 64 };
        this.mousePos = { x: 0, y: 0 };
    }

    // Menghasilkan jeda acak antara 1000 ms (1 detik) sampai 3500 ms (3.5 detik)
    getRandomDelayMs() {
        const roll = Math.random();
        if (roll < 0.35) {
            // 35% peluang jeda cepat (1.0 - 1.5 detik)
            return 1000 + Math.random() * 500;
        } else if (roll < 0.75) {
            // 40% peluang jeda sedang (1.8 - 2.6 detik)
            return 1800 + Math.random() * 800;
        } else {
            // 25% peluang jeda panjang / napas (2.8 - 3.6 detik)
            return 2800 + Math.random() * 800;
        }
    }

    enter() {
        this.audioManager.playBGM("Aset/Audio/Gameplay BGM.mp3", true);
        this.audioManager.playSFX("Start", 0.5);
        const lvl = this.manager.currentLevel;
        const upg = this.manager.upgrades;

        this.packages = [];
        this.floatingTexts = [];
        this.isOverflowing = false;
        this.overflowTimer = this.overflowMaxTime;
        this.gameState = "PLAYING";
        this.particles = [];

        // Paket pertama langsung masuk 0.5 detik setelah mulai
        this.nextSpawnTime = performance.now() + 500;

        this.player = new Player(520, 340, upg.playerSpeed, "Aset/player.png");
        this.bufferTable = new BufferTable(650, 275, 1 + upg.bufferSlots);

        const truckMaxCap = 2 + upg.truckCapacity;
        const truckWaitTime = Math.max(3.0, 9.0 - (upg.truckDelivery - 1) * 2.0);
        const quotaJawa = 4 + lvl;
        const quotaSumatra = 4 + lvl;
        const quotaKalimantan = 5 + lvl;

        this.trucks = [
            new CargoTruck(1055, 65,  "jawa",       "Jawa",       "#8fb996", quotaJawa,       truckMaxCap, truckWaitTime, "Aset/truck_jawa.png"),
            new CargoTruck(1055, 282, "sumatra",    "Sumatra",    "#c6b89e", quotaSumatra,    truckMaxCap, truckWaitTime, "Aset/truck_sumatra.png"),
            new CargoTruck(1055, 500, "kalimantan", "Kalimantan", "#c59b9e", quotaKalimantan, truckMaxCap, truckWaitTime, "Aset/truck_kalimantan.png")
        ];

        this.conveyor.speed = 0.85 + (lvl - 1) * 0.1;
    }

    spawnSmartPackage() {
        const beltPackages = this.packages.filter((p) => p.state === "ON_BELT");
        if (!this.conveyor.canSpawn(beltPackages)) return;

        const activeTrucks = this.trucks.filter((t) => !t.isCompleted);
        if (activeTrucks.length === 0) return;

        const chosenTruck = activeTrucks[Math.floor(Math.random() * activeTrucks.length)];
        const configMap = {
            jawa:       { label: "JWA", img: "Aset/box_jawa.png" },
            sumatra:    { label: "SUM", img: "Aset/box_sumatra.png" },
            kalimantan: { label: "KLM", img: "Aset/box_kalimantan.png" }
        };

        const cfg = configMap[chosenTruck.destination];
        const spawn = this.conveyor.spawnPoint;

        this.packages.push(
            new Package(spawn.x, spawn.y, chosenTruck.destination, cfg.label, chosenTruck.color, cfg.img)
        );

        this.audioManager.playSFX("Plop", 0.5);
    }

    addFloatingText(text, x, y, color) {
        this.floatingTexts.push({ text, x, y, color, alpha: 1.0 });
    }

    // Efek ledakan partikel "PWLUSHH" di posisi paket yang lenyap
    spawnPoofEffect(x, y, color) {
        for (let i = 0; i < 14; i++) {
            const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
            const speed = 1.5 + Math.random() * 3.5;
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                radius: 4 + Math.random() * 5,
                color: i % 2 === 0 ? color : "#ffffff",
                alpha: 1.0
            });
        }
    }

    // Lenyapkan semua paket sisa untuk wilayah yang targetnya sudah selesai
    clearCompletedDestinationPackages(destination) {
        let clearedCount = 0;

        // 1. Bersihkan slot di Meja Buffer jika ada paket wilayah tersebut
        for (const slot of this.bufferTable.slots) {
            if (slot.pkg && slot.pkg.destination === destination) {
                slot.pkg = null;
            }
        }

        // 2. Hapus semua paket wilayah tersebut dari conveyor & buffer dengan efek partikel
        for (let i = this.packages.length - 1; i >= 0; i--) {
            const pkg = this.packages[i];
            if (pkg.destination === destination && pkg.state !== "CARRIED") {
                this.spawnPoofEffect(pkg.centerX, pkg.centerY, pkg.color);
                this.packages.splice(i, 1);
                clearedCount++;
            }
        }
        
        if (clearedCount > 0) {
            this.addFloatingText(`PWLUSHH! -${clearedCount} PAKET SISA`, 295, 340, "#0284c7");
            
        }
    }
    buyUpgrade(type) {
        const upg = this.manager.upgrades;
        if (type === "speed" && upg.playerSpeed < 4) {
            const cost = upg.playerSpeed * 50;
            if (this.manager.coins >= cost) {
                this.manager.coins -= cost;
                upg.playerSpeed++;
            }
        } else if (type === "truck" && upg.truckCapacity < 4) {
            const cost = upg.truckCapacity * 60;
            if (this.manager.coins >= cost) {
                this.manager.coins -= cost;
                upg.truckCapacity++;
            }
        } else if (type === "buffer" && upg.bufferSlots < 3) {
            const cost = upg.bufferSlots * 70;
            if (this.manager.coins >= cost) {
                this.manager.coins -= cost;
                upg.bufferSlots++;
            }
        } else if (type === "delivery" && upg.truckDelivery < 4) {
            const cost = upg.truckDelivery * 65;
            if (this.manager.coins >= cost) {
                this.manager.coins -= cost;
                upg.truckDelivery++;
            }
        }
        this.audioManager.playSFX("PowerUp", 0.5);
    }

    handleAction() {
        if (this.gameState === "GAME_OVER") {
            this.enter();
            return;
        }
        if (this.gameState === "LEVEL_CLEAR") {
            this.manager.currentLevel++;
            this.enter();
            return;
        }

        if (this.player.carriedPackage) {
            const pkg = this.player.carriedPackage;

            for (const truck of this.trucks) {
                if (this.player.distanceTo(truck) < 155) {
                    const result = truck.tryLoadPackage(pkg, this.audioManager);
                    if (result.success) {
                        this.player.carriedPackage = null;
                        const idx = this.packages.indexOf(pkg);
                        if (idx > -1) this.packages.splice(idx, 1);

                        this.manager.coins += 10;
                        this.addFloatingText(`${result.reason} (+10💰)`, truck.centerX, truck.y - 10, "#16a34a");
                        this.audioManager.playSFX("Coin", 0.5);

                        // Jika target wilayah truk ini baru saja terpenuhi -> lenyapkan semua sisa paketnya!
                        if (truck.isCompleted) {
                            this.clearCompletedDestinationPackages(truck.destination);
                            
                        }

                        if (this.trucks.every((t) => t.isCompleted)) {
                            this.gameState = "LEVEL_CLEAR";
                            this.audioManager.playSFX("PopUpUpgrade", 0.5);
                        }
                    } else {
                        this.addFloatingText(result.reason, this.player.centerX, this.player.y - 25, "#dc2626");
                        this.audioManager.playSFX("Salah", 0.5);
                    }
                    return;
                }
            }

            if (this.player.distanceTo(this.bufferTable) < 130) {
                if (this.bufferTable.storePackage(pkg)) {
                    this.player.carriedPackage = null;
                    this.addFloatingText("DISIMPAN", this.bufferTable.centerX, this.bufferTable.y - 10, "#0284c7");
                } else {
                    this.addFloatingText("MEJA PENUH!", this.bufferTable.centerX, this.bufferTable.y - 10, "#dc2626");
                    this.audioManager.playSFX("Salah", 0.5);
                }
                return;
            }

            this.addFloatingText("ANTAR KE TRUK / MEJA!", this.player.centerX, this.player.y - 25, "#475569");
            this.audioManager.playSFX("Salah", 0.5);
            return;
        }

        if (this.player.distanceTo(this.bufferTable) < 130) {
            const bufferedPkg = this.bufferTable.retrievePackage(this.player);
            if (bufferedPkg) {
                bufferedPkg.state = "CARRIED";
                bufferedPkg.scale = 1.1;
                this.player.carriedPackage = bufferedPkg;
                return;
            }
        }

        let nearestPkg = null;
        let minDist = 115;
        for (const pkg of this.packages) {
            if (pkg.state === "ON_BELT") {
                const dist = this.player.distanceTo(pkg);
                if (dist < minDist) {
                    minDist = dist;
                    nearestPkg = pkg;
                }
            }
        }

        if (nearestPkg) {
            nearestPkg.state = "CARRIED";
            nearestPkg.scale = 1.1;
            this.player.carriedPackage = nearestPkg;
            this.audioManager.playSFX("PickPacket", 0.5);
        }
    }

    handleInput(event) {
        const key = event.key.toLowerCase();

        if (event.type === "keydown") {
            // Shortcut beli upgrade saat layar LEVEL_CLEAR
            if (this.gameState === "LEVEL_CLEAR" && !event.repeat) {
                if (key === "1") this.buyUpgrade("speed");
                if (key === "2") this.buyUpgrade("truck");
                if (key === "3") this.buyUpgrade("buffer");
                if (key === "4") this.buyUpgrade("delivery");
            }

            if (key === "w" || event.key === "ArrowUp") this.keys.up = true;
            if (key === "s" || event.key === "ArrowDown") this.keys.down = true;
            if (key === "a" || event.key === "ArrowLeft") this.keys.left = true;
            if (key === "d" || event.key === "ArrowRight") this.keys.right = true;

            if ((key === " " || key === "e") && !event.repeat) {
                this.handleAction();
            }
        } else if (event.type === "keyup") {
            if (key === "w" || event.key === "ArrowUp") this.keys.up = false;
            if (key === "s" || event.key === "ArrowDown") this.keys.down = false;
            if (key === "a" || event.key === "ArrowLeft") this.keys.left = false;
            if (key === "d" || event.key === "ArrowRight") this.keys.right = false;
        }
    }

    update() {
        if (this.gameState !== "PLAYING") return;
        // Update animasi partikel "PWLUSHH"
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.radius *= 0.94; // Mengecil pelan-pelan
            p.alpha -= 0.035; // Memudar
            if (p.alpha <= 0) this.particles.splice(i, 1);
        }

        const obstacles = [
            ...this.conveyor.getCollisionBoxes(),
            this.bufferTable,
            ...this.trucks.filter((t) => t.state === "PARKED" || t.state === "ARRIVING")
        ];

        this.player.update(this.keys, 1280, 720, obstacles);
        this.trucks.forEach((t) => t.update(this.audioManager));


        const now = performance.now();
        if (now >= this.nextSpawnTime) {
            this.spawnSmartPackage();
            // Set jadwal spawn berikutnya secara acak (1 - 3.6 detik)
            this.nextSpawnTime = now + this.getRandomDelayMs();
        }

        const beltPackages = this.packages.filter((p) => p.state === "ON_BELT");
        this.isOverflowing = this.conveyor.update(beltPackages);

        if (this.isOverflowing) {
            this.overflowTimer -= 1 / 60;
            if (this.overflowTimer <= 0) {
                this.overflowTimer = 0;
                this.manager.changeScene("GameOver");
                return;
            }
        } else {
            this.overflowTimer = this.overflowMaxTime;
        }

        this.packages.forEach((p) => {
            p.scale += (1 - p.scale) * 0.2;
        });

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y -= 1.1;
            ft.alpha -= 0.022;
            if (ft.alpha <= 0) this.floatingTexts.splice(i, 1);
        }
    }

    draw(ctx) {
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(0, 0, 1280, 720);

        this.conveyor.draw(ctx);
        this.bufferTable.draw(ctx);
        this.trucks.forEach((t) => t.draw(ctx));

        this.packages.forEach((pkg) => {
            if (pkg.state !== "CARRIED") pkg.draw(ctx);
        });

        this.player.draw(ctx);
        if (this.player.carriedPackage) {
            this.player.carriedPackage.draw(ctx);
        }

        this.drawTopHUD(ctx);

        this.floatingTexts.forEach((ft) => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, ft.alpha);
            ctx.fillStyle = ft.color;
            ctx.font = "bold 18px Arial";
            ctx.textAlign = "center";
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        });

        // Gambar Partikel "PWLUSHH"
        this.particles.forEach((p) => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.alpha);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        if (this.gameState === "LEVEL_CLEAR") {
            this.drawUpgradeShopOverlay(ctx);
        } else if (this.gameState === "GAME_OVER") {
            this.drawGameOverOverlay(ctx);
        }
    }

    drawTopHUD(ctx) {
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(365, 18, 670, 56, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 17px Arial";
        ctx.textAlign = "left";
        ctx.fillText(`LVL ${this.manager.currentLevel}  |  💰 ${this.manager.coins}`, 382, 52);

        let offsetX = 540;
        for (const truck of this.trucks) {
            ctx.fillStyle = truck.color;
            ctx.fillRect(offsetX, 34, 16, 16);
            ctx.strokeStyle = "#1e293b";
            ctx.strokeRect(offsetX, 34, 16, 16);

            ctx.fillStyle = truck.isCompleted ? "#16a34a" : "#1e293b";
            ctx.font = "bold 14px Arial";
            ctx.fillText(
                `${truck.title}: ${truck.deliveredTotal}/${truck.targetQuota}`,
                offsetX + 22,
                48
            );
            offsetX += 162;
        }

        if (this.isOverflowing && this.gameState === "PLAYING") {
            ctx.fillStyle = "#dc2626";
            ctx.font = "bold 22px Arial";
            ctx.textAlign = "center";
            ctx.fillText(`⚠️ JALUR PENUH! ${this.overflowTimer.toFixed(1)}s`, 695, 105);
        }

        ctx.fillStyle = "#64748b";
        ctx.font = "14px Arial";
        ctx.textAlign = "center";
        ctx.fillText(
            "[WASD / Panah] Jalan   •   [SPASI / E] Ambil Paket / Taruh di Meja / Muat ke Truk",
            695,
            698
        );
        ctx.restore();
    }
    drawUpgradeShopOverlay(ctx) {
        const upg = this.manager.upgrades;
        const currentWait = Math.max(3.0, 9.0 - (upg.truckDelivery - 1) * 2.0);

        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.fillRect(0, 0, 1280, 720);

        ctx.fillStyle = "#4ade80";
        ctx.font = "bold 42px Arial";
        ctx.textAlign = "center";
        ctx.fillText(`SHIFT LEVEL ${this.manager.currentLevel} SELESAI!`, 640, 155);

        ctx.fillStyle = "#facc15";
        ctx.font = "bold 24px Arial";
        ctx.fillText(`Saldo Koin Gudang: 💰 ${this.manager.coins}`, 640, 205);

        const cards = [
            {
                type: "speed",
                key: "[1]",
                title: "Sepatu Lari Player",
                desc: `Lv.${upg.playerSpeed}/4  (+Kecepatan Jalan)`,
                costNum: upg.playerSpeed * 50,
                isMax: upg.playerSpeed >= 4
            },
            {
                type: "truck",
                key: "[2]",
                title: "Bak Truk Kargo",
                desc: `Lv.${upg.truckCapacity}/4  (Muat ${2 + upg.truckCapacity} Paket)`,
                costNum: upg.truckCapacity * 60,
                isMax: upg.truckCapacity >= 4
            },
            {
                type: "buffer",
                key: "[3]",
                title: "Meja Simpanan",
                desc: `Lv.${upg.bufferSlots}/3  (Kapasitas ${1 + upg.bufferSlots} Slot)`,
                costNum: upg.bufferSlots * 70,
                isMax: upg.bufferSlots >= 3
            },
            {
                type: "delivery",
                key: "[4]",
                title: "Logistik Kilat",
                desc: `Lv.${upg.truckDelivery}/4  (Tunggu Truk ${currentWait.toFixed(1)}s)`,
                costNum: upg.truckDelivery * 65,
                isMax: upg.truckDelivery >= 4
            }
        ];

        const cardW = 250;
        const cardH = 205;
        const gap = 26;
        const totalW = cards.length * cardW + (cards.length - 1) * gap;
        const startX = (1280 - totalW) / 2;

        // Simpan koordinat kartu agar bisa diklik mouse
        this.upgradeButtons = [];

        cards.forEach((c, idx) => {
            const cardX = startX + idx * (cardW + gap);
            const cardY = 260;
            const rect = { x: cardX, y: cardY, width: cardW, height: cardH, type: c.type };
            this.upgradeButtons.push(rect);

            const isHovered = this.isInside(this.mousePos.x, this.mousePos.y, rect);
            const canAfford = !c.isMax && this.manager.coins >= c.costNum;

            ctx.fillStyle = isHovered && canAfford ? "#283548" : "#1e293b";
            ctx.strokeStyle = c.isMax ? "#22c55e" : isHovered && canAfford ? "#facc15" : "#38bdf8";
            ctx.lineWidth = isHovered ? 3 : 2;
            ctx.beginPath();
            ctx.roundRect(cardX, cardY, cardW, cardH, 12);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#38bdf8";
            ctx.font = "bold 16px Arial";
            ctx.fillText(`Klik atau ${c.key}`, cardX + cardW / 2, cardY + 34);

            ctx.fillStyle = "#f8fafc";
            ctx.font = "bold 18px Arial";
            ctx.fillText(c.title, cardX + cardW / 2, cardY + 72);

            ctx.fillStyle = "#94a3b8";
            ctx.font = "14px Arial";
            ctx.fillText(c.desc, cardX + cardW / 2, cardY + 108);

            // Tombol beli di bagian bawah kartu
            ctx.fillStyle = c.isMax ? "#16a34a" : canAfford ? "#eab308" : "#475569";
            ctx.beginPath();
            ctx.roundRect(cardX + 25, cardY + 140, cardW - 50, 42, 8);
            ctx.fill();

            ctx.fillStyle = canAfford && !c.isMax ? "#0f172a" : "#ffffff";
            ctx.font = "bold 16px Arial";
            const labelText = c.isMax ? "LEVEL MAX" : `BELI (${c.costNum} 💰)`;
            ctx.fillText(labelText, cardX + cardW / 2, cardY + 167);
        });

        // Tombol Lanjut ke Level Berikutnya
        const nextHover = this.isInside(this.mousePos.x, this.mousePos.y, this.nextLevelBtn);
        ctx.fillStyle = nextHover ? "#22c55e" : "#16a34a";
        ctx.beginPath();
        ctx.roundRect(
            this.nextLevelBtn.x,
            this.nextLevelBtn.y,
            this.nextLevelBtn.width,
            this.nextLevelBtn.height,
            14
        );
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 22px Arial";
        ctx.fillText(
            `LANJUT LEVEL ${this.manager.currentLevel + 1}  ▶`,
            this.nextLevelBtn.x + this.nextLevelBtn.width / 2,
            this.nextLevelBtn.y + 40
        );

        ctx.restore();
    }

    drawGameOverOverlay(ctx) {
        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
        ctx.fillRect(0, 0, 1280, 720);

        ctx.fillStyle = "#ef4444";
        ctx.font = "bold 48px Arial";
        ctx.textAlign = "center";
        ctx.fillText("GUDANG OVERFLOW!", 640, 320);

        ctx.fillStyle = "#f8fafc";
        ctx.font = "20px Arial";
        ctx.fillText("Antrean konveyor penuh melewati batas. Tekan SPASI untuk ulangi level.", 640, 375);
        ctx.restore();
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
        this.mousePos = { x, y };
    }

    handleMouseDown(x, y) {
        if (this.gameState !== "LEVEL_CLEAR") return;

        // Cek klik pada salah satu dari 4 kartu upgrade
        for (const btn of this.upgradeButtons) {
            if (this.isInside(x, y, btn)) {
                this.buyUpgrade(btn.type);
                return;
            }
        }

        // Cek klik tombol Lanjut Level
        if (this.isInside(x, y, this.nextLevelBtn)) {
            this.manager.currentLevel++;
            this.enter();
        }
    }
}