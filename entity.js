export class Entity {
    constructor(x, y, width, height, imgSrc = null) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.scale = 1;

        this.img = null;
        if (imgSrc) {
            this.img = new Image();
            this.img.src = imgSrc;
        }
    }

    get isImageReady() {
        return this.img && this.img.complete && this.img.naturalWidth !== 0;
    }

    get centerX() {
        return this.x + this.width / 2;
    }

    get centerY() {
        return this.y + this.height / 2;
    }

    isColliding(other) {
        return (
            this.x < other.x + other.width &&
            this.x + this.width > other.x &&
            this.y < other.y + other.height &&
            this.y + this.height > other.y
        );
    }

    distanceTo(other) {
        return Math.hypot(this.centerX - other.centerX, this.centerY - other.centerY);
    }
}

export class Package extends Entity {
    constructor(x, y, destination, label, color, imgSrc) {
        super(x - 24, y - 24, 48, 48, imgSrc);
        this.destination = destination;
        this.label = label;
        this.color = color;

        this.state = "ON_BELT";
        this.waypointIndex = 1;
        this.isBlocked = false;
    }

    moveTowards(tx, ty, speed) {
        const dx = tx - this.centerX;
        const dy = ty - this.centerY;
        const dist = Math.hypot(dx, dy);

        if (dist <= speed) {
            this.x = tx - this.width / 2;
            this.y = ty - this.height / 2;
            return true;
        } else {
            this.x += (dx / dist) * speed;
            this.y += (dy / dist) * speed;
            return false;
        }
    }

    draw(ctx) {
        const drawW = this.width * this.scale;
        const drawH = this.height * this.scale;
        const drawX = this.x - (drawW - this.width) / 2;
        const drawY = this.y - (drawH - this.height) / 2;

        ctx.save();
        if (this.isImageReady) {
            ctx.drawImage(this.img, drawX, drawY, drawW, drawH);
        } else {
            // Fallback geometri jika file PNG belum ada
            ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
            ctx.fillRect(drawX + 4, drawY + 4, drawW, drawH);

            ctx.fillStyle = this.color;
            ctx.strokeStyle = "#1e293b";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(drawX, drawY, drawW, drawH, 6);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
            ctx.fillRect(drawX + 2, drawY + 2, drawW - 4, 10);

            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 12px Arial";
            ctx.textAlign = "center";
            ctx.fillText(this.label, drawX + drawW / 2, drawY + drawH - 10);
        }
        ctx.restore();
    }
}

export class Player extends Entity {
    constructor(x, y, speedLevel = 1, imgSrc = "Aset/player.png") {
        super(x, y, 48, 48, imgSrc);
        this.speed = 4.2 + (speedLevel - 1) * 0.8; // Naik sesuai level upgrade
        this.angle = 0;
        this.carriedPackage = null;
    }

    update(keys, canvasWidth, canvasHeight, obstacles) {
        let dx = 0;
        let dy = 0;

        if (keys.up) dy -= 1;
        if (keys.down) dy += 1;
        if (keys.left) dx -= 1;
        if (keys.right) dx += 1;

        if (dx !== 0 || dy !== 0) {
            const len = Math.hypot(dx, dy);
            dx = (dx / len) * this.speed;
            dy = (dy / len) * this.speed;
            this.angle = Math.atan2(dy, dx);
        }

        this.x += dx;
        for (const obs of obstacles) {
            if (this.isColliding(obs)) {
                this.x -= dx;
                break;
            }
        }

        this.y += dy;
        for (const obs of obstacles) {
            if (this.isColliding(obs)) {
                this.y -= dy;
                break;
            }
        }

        if (this.x < 0) this.x = 0;
        if (this.y < 0) this.y = 0;
        if (this.x + this.width > canvasWidth) this.x = canvasWidth - this.width;
        if (this.y + this.height > canvasHeight) this.y = canvasHeight - this.height;

        if (this.carriedPackage) {
            const holdDist = 34;
            this.carriedPackage.x = this.centerX + Math.cos(this.angle) * holdDist - this.carriedPackage.width / 2;
            this.carriedPackage.y = this.centerY + Math.sin(this.angle) * holdDist - this.carriedPackage.height / 2;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.centerX, this.centerY);
        ctx.rotate(this.angle);

        if (this.isImageReady) {
            // Gambar sprite player dari atas (hadap kanan = 0 radian)
            ctx.drawImage(this.img, -this.width / 2, -this.height / 2, this.width, this.height);
        } else {
            ctx.fillStyle = "#0284c7";
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(4, -22, 22, 10, 4);
            ctx.roundRect(4, 12, 22, 10, 4);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.roundRect(-14, -20, 28, 40, 10);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#fde68a";
            ctx.beginPath();
            ctx.arc(0, 0, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }

        ctx.restore();
    }
}

export class BufferTable extends Entity {
    constructor(x, y, slotCount = 2) {
        // Tinggi meja otomatis menyesuaikan jumlah slot (2, 3, atau 4 slot)
        const totalHeight = 32 + slotCount * 68;
        super(x, y - (totalHeight - 168) / 2, 90, totalHeight);
        this.slots = [];

        for (let i = 0; i < slotCount; i++) {
            this.slots.push({
                x: this.x + 21,
                y: this.y + 24 + i * 68,
                pkg: null
            });
        }
    }

    storePackage(pkg) {
        for (const slot of this.slots) {
            if (!slot.pkg) {
                slot.pkg = pkg;
                pkg.state = "BUFFERED";
                pkg.x = slot.x;
                pkg.y = slot.y;
                return true;
            }
        }
        return false;
    }

    retrievePackage(player) {
        let bestSlot = null;
        let minDist = Infinity;

        for (const slot of this.slots) {
            if (slot.pkg) {
                const dist = player.distanceTo(slot.pkg);
                if (dist < minDist) {
                    minDist = dist;
                    bestSlot = slot;
                }
            }
        }

        if (bestSlot) {
            const pkg = bestSlot.pkg;
            bestSlot.pkg = null;
            return pkg;
        }
        return null;
    }

    draw(ctx) {
        ctx.save();
        ctx.fillStyle = "#e2e8f0";
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(this.x, this.y, this.width, this.height, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#475569";
        ctx.font = "bold 11px Arial";
        ctx.textAlign = "center";
        ctx.fillText(`SIMPAN (${this.slots.length})`, this.centerX, this.y + 15);

        for (const slot of this.slots) {
            ctx.strokeStyle = "#94a3b8";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 4]);
            ctx.strokeRect(slot.x, slot.y, 48, 48);
        }
        ctx.restore();
    }
}

export class CargoTruck extends Entity {
    constructor(x, y, destination, title, color, targetQuota, maxCapacity = 3, respawnDuration = 9.0, imgSrc = null) {
        super(x, y, 220, 155, imgSrc);
        this.baseX = x;
        this.destination = destination;
        this.title = title;
        this.color = color;

        this.maxCapacity = maxCapacity; // Mengikuti level upgrade kapasitas truk
        this.currentLoad = 0;

        this.targetQuota = targetQuota;
        this.deliveredTotal = 0;

        this.state = "PARKED";
        this.respawnDuration = respawnDuration;
        this.respawnTimer = 0;
        this.rejectShake = 0;
    }

    get isCompleted() {
        return this.deliveredTotal >= this.targetQuota;
    }

    tryLoadPackage(pkg, audioManager) {
        if (this.state !== "PARKED") {
            return { success: false, reason: "TRUK SEDANG JALAN!" };
        }
        if (pkg.destination !== this.destination) {
            this.rejectShake = 14;
            return { success: false, reason: "SALAH TUJUAN!" };
        }

        this.currentLoad++;
        this.deliveredTotal++;

        if (this.isCompleted) {
            this.state = "DEPARTING";
            return { success: true, reason: "TARGET TERCAPAI!" };
        }
        if (this.currentLoad >= this.maxCapacity) {
            this.state = "DEPARTING";
            audioManager.playSFX("CarDeliver", 0.5);
            return { success: true, reason: "TRUK PENUH! BERANGKAT..." };
        }

        return { success: true, reason: `+1 ${this.title.toUpperCase()}` };
    }

    update(audioManager) {
        if (this.rejectShake > 0) this.rejectShake--;

        if (this.state === "DEPARTING") {
            this.x += 6;
            if (this.x > 1320) {
                if (this.isCompleted) {
                    this.state = "COMPLETED";
                } else {
                    this.state = "RESPAWNING";
                    this.respawnTimer = this.respawnDuration;
                }
            }
        } else if (this.state === "RESPAWNING") {
            this.respawnTimer -= 1 / 60;
            if (this.respawnTimer <= 0) {
                this.currentLoad = 0;
                this.state = "ARRIVING";
            }
        } else if (this.state === "ARRIVING") {
            this.x -= 6;
            if (this.x <= this.baseX) {
                this.x = this.baseX;
                this.state = "PARKED";
                audioManager.playSFX("CarDeliver", 0.5);
            }
        }
    }

    draw(ctx) {
        ctx.save();

        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(this.baseX + 45, this.y, 175, this.height);
        ctx.setLineDash([]);

        if (this.state === "RESPAWNING") {
            ctx.fillStyle = "#64748b";
            ctx.font = "bold 15px Arial";
            ctx.textAlign = "center";
            ctx.fillText(`Truk Baru: ${this.respawnTimer.toFixed(1)}s`, this.baseX + 132, this.y + 82);
            ctx.restore();
            return;
        }

        if (this.state === "COMPLETED") {
            ctx.fillStyle = "#16a34a";
            ctx.font = "bold 16px Arial";
            ctx.textAlign = "center";
            ctx.fillText(`✅ ${this.title} SELESAI`, this.baseX + 132, this.y + 82);
            ctx.restore();
            return;
        }

        const shakeOffset = this.rejectShake > 0 ? (Math.random() - 0.5) * 10 : 0;
        const drawX = this.x + shakeOffset;

        if (this.isImageReady) {
            ctx.drawImage(this.img, drawX, this.y, this.width, this.height);
        } else {
            ctx.fillStyle = "#cbd5e1";
            ctx.strokeStyle = "#1e293b";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(drawX, this.y + 22, 46, this.height - 44, [8, 0, 0, 8]);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.roundRect(drawX + 46, this.y, 174, this.height, 6);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#0f172a";
            ctx.font = "bold 17px Arial";
            ctx.textAlign = "center";
            ctx.fillText("Truk Kargo", drawX + 133, this.y + 48);
            ctx.fillText(this.title, drawX + 133, this.y + 70);
        }

        // Indikator slot muatan dinamis (otomatis menyesuaikan jika maxCapacity di-upgrade)
        const slotW = Math.min(32, Math.floor(130 / this.maxCapacity));
        const gap = 6;
        const startSlotX = drawX + 133 - (this.maxCapacity * slotW + (this.maxCapacity - 1) * gap) / 2;
        for (let i = 0; i < this.maxCapacity; i++) {
            ctx.fillStyle = i < this.currentLoad ? "#fef08a" : "rgba(15, 23, 42, 0.35)";
            ctx.strokeStyle = "#0f172a";
            ctx.lineWidth = 1.5;
            ctx.fillRect(startSlotX + i * (slotW + gap), this.y + 92, slotW, 22);
            ctx.strokeRect(startSlotX + i * (slotW + gap), this.y + 92, slotW, 22);
        }

        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 12px Arial";
        ctx.textAlign = "center";
        ctx.fillText(`Muatan: ${this.currentLoad}/${this.maxCapacity}`, drawX + 133, this.y + 134);

        ctx.restore();
    }
}