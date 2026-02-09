export class Turret {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.angle = 0;
        this.width = 120;
        this.height = 120;
    }

    update(mouse) {
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        this.angle = Math.atan2(dy, dx);
    }

    fire() {
        // Position firing from barrel tip
        const length = 80;
        return {
            x: this.x + Math.cos(this.angle) * length,
            y: this.y + Math.sin(this.angle) * length,
            angle: this.angle
        };
    }

    draw(ctx, assets) {
        // Draw base
        ctx.drawImage(assets.turret_base, this.x - 50, this.y - 20, 100, 80);

        // Draw barrel
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.drawImage(assets.turret_barrel, -10, -25, 100, 50);
        ctx.restore();
    }
}

export class Bullet {
    constructor(x, y, angle) {
        this.x = x;
        this.y = y;
        this.speed = 15;
        this.vx = Math.cos(angle) * this.speed;
        this.vy = Math.sin(angle) * this.speed;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
    }

    draw(ctx) {
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
        ctx.fill();
    }
}

export class Plane {
    constructor(x, y, speed) {
        this.x = x;
        this.y = y;
        this.speed = speed;
        this.health = 100;
        this.dropped = false;
        this.width = 100;
        this.height = 40;
    }

    update() {
        this.x += this.speed;
    }

    draw(ctx, img) {
        ctx.save();
        ctx.translate(this.x, this.y);
        if (this.speed < 0) ctx.scale(-1, 1);
        ctx.drawImage(img, -this.width/2, -this.height/2, this.width, this.height);
        ctx.restore();
    }
}

export class Bomb {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vy = 0;
        this.gravity = 0.1;
    }

    update() {
        this.vy += this.gravity;
        this.y += this.vy;
    }

    draw(ctx, img) {
        ctx.drawImage(img, this.x - 10, this.y - 15, 20, 30);
    }
}

export class Particle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 5;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.life = 1.0;
        this.decay = 0.02 + Math.random() * 0.02;
        this.size = 2 + Math.random() * 6;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life -= this.decay;
    }

    draw(ctx) {
        ctx.fillStyle = `rgba(0, 0, 0, ${this.life})`;
        ctx.fillRect(this.x, this.y, this.size, this.size);
    }
}

export class Water {
    constructor(worldWidth) {
        this.worldWidth = worldWidth;
        this.offset = 0;
    }

    update() {
        this.offset += 0.05;
    }

    draw(ctx, canvasHeight, background) {
        const waveHeight = 20;
        const waveFreq = 0.01;
        const yBase = canvasHeight - (background ? 100 : 70);
        
        ctx.fillStyle = background ? 'rgba(0,0,0,0.5)' : '#000';
        ctx.beginPath();
        ctx.moveTo(0, canvasHeight);
        
        for (let x = 0; x <= this.worldWidth; x += 20) {
            const y = yBase + Math.sin(x * waveFreq + this.offset * (background ? 1 : 1.5)) * waveHeight;
            ctx.lineTo(x, y);
        }
        
        ctx.lineTo(this.worldWidth, canvasHeight);
        ctx.closePath();
        ctx.fill();
    }
}