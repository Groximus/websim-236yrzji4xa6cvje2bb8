import { Turret, Bullet, Plane, Bomb, Particle, Water } from './entities.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const UI = {
    health: document.getElementById('health-val'),
    score: document.getElementById('score-val'),
    gameOver: document.getElementById('game-over'),
    finalScore: document.getElementById('final-score')
};

const CONFIG = {
    worldWidth: 4000,
    islandWidth: 600,
    islandHeight: 300,
    gravity: 0.15,
    planeSpawnRate: 180, // frames
    maxHealth: 100
};

const STATE = {
    scrollX: 0,
    health: CONFIG.maxHealth,
    score: 0,
    gameOver: false,
    keys: {},
    mouse: { x: 0, y: 0, down: false },
    lastShot: 0,
    frame: 0
};

const assets = {};
const assetFiles = [
    'sky.png', 'island.png', 'turret_base.png', 'turret_barrel.png',
    'plane.png', 'bomb.png'
];

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const sounds = {};

async function loadAssets() {
    const promises = assetFiles.map(file => {
        return new Promise((resolve) => {
            const img = new Image();
            img.src = file;
            img.onload = () => {
                assets[file.split('.')[0]] = img;
                resolve();
            };
        });
    });

    const soundFiles = ['shoot.mp3', 'explosion.mp3', 'impact.mp3'];
    const soundPromises = soundFiles.map(async file => {
        const response = await fetch(file);
        const arrayBuffer = await response.arrayBuffer();
        sounds[file.split('.')[0]] = await audioCtx.decodeAudioData(arrayBuffer);
    });

    await Promise.all([...promises, ...soundPromises]);
}

function playSound(name, volume = 0.5) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const source = audioCtx.createBufferSource();
    source.buffer = sounds[name];
    const gainNode = audioCtx.createGain();
    gainNode.gain.value = volume;
    gainNode.connect(audioCtx.destination);
    source.connect(gainNode);
    source.start(0);
}

// Entities collections
let turret;
let bullets = [];
let planes = [];
let bombs = [];
let particles = [];
let water;

function init() {
    window.addEventListener('resize', resize);
    resize();

    STATE.scrollX = (CONFIG.worldWidth - canvas.width) / 2;
    
    turret = new Turret(CONFIG.worldWidth / 2, canvas.height - 180);
    water = new Water(CONFIG.worldWidth);

    window.addEventListener('keydown', e => STATE.keys[e.code] = true);
    window.addEventListener('keyup', e => STATE.keys[e.code] = false);
    window.addEventListener('mousemove', e => {
        STATE.mouse.x = e.clientX + STATE.scrollX;
        STATE.mouse.y = e.clientY;
    });
    window.addEventListener('mousedown', () => STATE.mouse.down = true);
    window.addEventListener('mouseup', () => STATE.mouse.down = false);

    requestAnimationFrame(gameLoop);
}

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

function spawnPlane() {
    const side = Math.random() > 0.5 ? 1 : -1;
    const x = side === 1 ? -100 : CONFIG.worldWidth + 100;
    const y = 50 + Math.random() * 200;
    planes.push(new Plane(x, y, side === 1 ? 3 : -3));
}

function update() {
    if (STATE.gameOver) return;

    STATE.frame++;

    // Scroll Logic
    if (STATE.keys['KeyA'] || STATE.keys['ArrowLeft']) STATE.scrollX -= 15;
    if (STATE.keys['KeyD'] || STATE.keys['ArrowRight']) STATE.scrollX += 15;
    STATE.scrollX = Math.max(0, Math.min(STATE.scrollX, CONFIG.worldWidth - canvas.width));

    // Spawn planes
    if (STATE.frame % CONFIG.planeSpawnRate === 0) {
        spawnPlane();
        if (CONFIG.planeSpawnRate > 60) CONFIG.planeSpawnRate -= 2;
    }

    // Update Entities
    turret.update(STATE.mouse);
    
    if (STATE.mouse.down && STATE.frame - STATE.lastShot > 6) {
        const shot = turret.fire();
        bullets.push(new Bullet(shot.x, shot.y, shot.angle));
        STATE.lastShot = STATE.frame;
        playSound('shoot', 0.2);
    }

    bullets.forEach((b, i) => {
        b.update();
        if (b.x < 0 || b.x > CONFIG.worldWidth || b.y < 0 || b.y > canvas.height) {
            bullets.splice(i, 1);
        }
    });

    planes.forEach((p, i) => {
        p.update();
        
        // Drop bomb logic
        const distToCenter = Math.abs(p.x - CONFIG.worldWidth / 2);
        if (!p.dropped && distToCenter < 100) {
            bombs.push(new Bomb(p.x, p.y));
            p.dropped = true;
        }

        // Collision with bullets
        bullets.forEach((b, bi) => {
            const dx = p.x - b.x;
            const dy = p.y - b.y;
            if (Math.sqrt(dx*dx + dy*dy) < 40) {
                p.health -= 25;
                bullets.splice(bi, 1);
                createExplosion(b.x, b.y, 5);
                if (p.health <= 0) {
                    planes.splice(i, 1);
                    STATE.score += 100;
                    UI.score.innerText = STATE.score;
                    createExplosion(p.x, p.y, 20);
                    playSound('explosion', 0.6);
                }
            }
        });

        if (p.x < -200 || p.x > CONFIG.worldWidth + 200) {
            planes.splice(i, 1);
        }
    });

    bombs.forEach((b, i) => {
        b.update();
        
        // Check collision with turret island
        if (b.y > canvas.height - 200 && Math.abs(b.x - CONFIG.worldWidth/2) < 200) {
            STATE.health -= 10;
            UI.health.innerText = Math.max(0, STATE.health);
            bombs.splice(i, 1);
            createExplosion(b.x, b.y, 15);
            playSound('impact', 0.8);
            if (STATE.health <= 0) endGame();
        }

        if (b.y > canvas.height - 50) {
            bombs.splice(i, 1);
            createExplosion(b.x, b.y, 10);
        }
    });

    particles.forEach((p, i) => {
        p.update();
        if (p.life <= 0) particles.splice(i, 1);
    });

    water.update();
}

function createExplosion(x, y, count) {
    for (let i = 0; i < count; i++) {
        particles.push(new Particle(x, y));
    }
}

function endGame() {
    STATE.gameOver = true;
    UI.finalScore.innerText = STATE.score;
    UI.gameOver.style.display = 'block';
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background (Sky)
    ctx.fillStyle = '#ff6600';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Gradient overlay for sky
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(-STATE.scrollX, 0);

    // Water (Back layer)
    water.draw(ctx, canvas.height, true);

    // Island
    const islandX = CONFIG.worldWidth / 2 - 400;
    const islandY = canvas.height - 350;
    ctx.drawImage(assets.island, islandX, islandY, 800, 400);

    // Turret
    turret.draw(ctx, assets);

    // Entities
    planes.forEach(p => p.draw(ctx, assets.plane));
    bombs.forEach(b => b.draw(ctx, assets.bomb));
    bullets.forEach(b => b.draw(ctx));
    particles.forEach(p => p.draw(ctx));

    // Water (Front layer)
    water.draw(ctx, canvas.height, false);

    ctx.restore();
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

loadAssets().then(init);