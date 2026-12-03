export class ConveyorPath {
    constructor() {
        this.beltWidth = 76;
        this.speed = 0.8;
        this.minSpacing = 58; // Jarak antar pusat paket saat mengantre
        this.beltDashOffset = 0;

        // Titik pusat jalur kelokan (dari pintu masuk kiri atas -> turun -> naik -> turun ke stopper)
        this.waypoints = [
            { x: -30, y: 110 },  // 0: Pintu masuk dari luar kiri atas
            { x: 95,  y: 110 },  // 1: Belok turun pertama
            { x: 95,  y: 630 },  // 2: Dasar kelokan bawah
            { x: 195, y: 630 },  // 3: Geser ke jalur tengah
            { x: 195, y: 110 },  // 4: Puncak kelokan atas
            { x: 295, y: 110 },  // 5: Geser ke jalur kanan
            { x: 295, y: 625 }   // 6: Ujung stopper abu-abu
        ];
    }

    get spawnPoint() {
        return { x: this.waypoints[0].x, y: this.waypoints[0].y };
    }

    // Cek apakah titik masuk masih penuh (mencegah paket baru menumpuk di spawn)
    canSpawn(beltPackages) {
        if (beltPackages.length === 0) return true;
        const lastPkg = beltPackages[beltPackages.length - 1];
        const distFromSpawn = Math.hypot(
            lastPkg.centerX - this.waypoints[0].x,
            lastPkg.centerY - this.waypoints[0].y
        );
        return distFromSpawn >= this.minSpacing;
    }

    update(beltPackages) {
        this.beltDashOffset = (this.beltDashOffset - this.speed) % 30;

        // Urutkan paket berdasarkan progres terjauh di jalur (paling dekat stopper di indeks 0)
        beltPackages.sort((a, b) => {
            if (b.waypointIndex !== a.waypointIndex) {
                return b.waypointIndex - a.waypointIndex;
            }
            const target = this.waypoints[a.waypointIndex];
            const distA = Math.hypot(target.x - a.centerX, target.y - a.centerY);
            const distB = Math.hypot(target.x - b.centerX, target.y - b.centerY);
            return distA - distB;
        });

        // Gerakkan tiap paket & cek antrean dengan paket di depannya
        for (let i = 0; i < beltPackages.length; i++) {
            const pkg = beltPackages[i];
            pkg.isBlocked = false;

            // Cek jarak dengan paket tepat di depannya (i - 1)
            if (i > 0) {
                const frontPkg = beltPackages[i - 1];
                const distToFront = pkg.distanceTo(frontPkg);
                if (distToFront <= this.minSpacing) {
                    pkg.isBlocked = true;
                    continue; // Berhenti mengantre
                }
            }

            // Jika sudah sampai di waypoint terakhir (stopper)
            if (pkg.waypointIndex >= this.waypoints.length) {
                pkg.isBlocked = true;
                continue;
            }

            const target = this.waypoints[pkg.waypointIndex];
            const reached = pkg.moveTowards(target.x, target.y, this.speed);
            if (reached) {
                pkg.waypointIndex++;
            }
        }

        // Cek Overflow: apakah ada paket tertahan di segmen awal pintu masuk (x < 95 && y == 110)?
        return beltPackages.some(
            (pkg) => pkg.isBlocked && pkg.waypointIndex <= 1 && pkg.centerX <= 85
        );
    }

    draw(ctx) {
        ctx.save();
        ctx.lineCap = "square";
        ctx.lineJoin = "miter";

        // 1. Dinding luar jalur konveyor
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = this.beltWidth + 6;
        this.tracePath(ctx);
        ctx.stroke();

        // 2. Permukaan dalam jalur konveyor
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = this.beltWidth;
        this.tracePath(ctx);
        ctx.stroke();

        // 3. Garis putus-putus penunjuk arah berjalan
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 16]);
        ctx.lineDashOffset = this.beltDashOffset;
        this.tracePath(ctx);
        ctx.stroke();
        ctx.setLineDash([]);

        // 4. Zona Bahaya Merah di Pintu Masuk (Indikator Overflow)
        ctx.fillStyle = "rgba(239, 68, 68, 0.18)";
        ctx.fillRect(0, 110 - this.beltWidth / 2, 95, this.beltWidth);

        // 5. Palang Stopper Abu-Abu di Ujung Jalur
        const endPt = this.waypoints[this.waypoints.length - 1];
        ctx.fillStyle = "#64748b";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 3;
        ctx.fillRect(endPt.x - this.beltWidth / 2 - 4, endPt.y + 26, this.beltWidth + 8, 16);
        ctx.strokeRect(endPt.x - this.beltWidth / 2 - 4, endPt.y + 26, this.beltWidth + 8, 16);

        ctx.restore();
    }

    tracePath(ctx) {
        ctx.beginPath();
        ctx.moveTo(this.waypoints[0].x, this.waypoints[0].y);
        for (let i = 1; i < this.waypoints.length; i++) {
            ctx.lineTo(this.waypoints[i].x, this.waypoints[i].y);
        }
    }
    // Kotak tabrakan fisik agar player tidak berjalan menembus mesin konveyor
    getCollisionBoxes() {
        return [
            { x: 0, y: 110 - this.beltWidth / 2, width: 345, height: 590 }
        ];
    }
}