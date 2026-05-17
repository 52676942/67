const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const modal = document.getElementById('game-over-modal');
const finalScoreEl = document.getElementById('final-score');
const bestScoreEl = document.getElementById('best-score');

// Настройки Canvas
canvas.width = 800;
canvas.height = 500;

let currentGame = null;
let animFrameId = null;
let score = 0;
let gameRunning = false;
let keys = {}; // Объект для хранения нажатых клавиш

// ===========================
//  УПРАВЛЕНИЕ СОСТОЯНИЕМ
// ===========================

// Слушатели клавиатуры (глобальные)
window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

function selectGame(gameType) {
    document.getElementById('menu-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');
    
    const titleEl = document.getElementById('game-title');
    const infoEl = document.getElementById('controls-info');

    currentGame = gameType;
    
    if (gameType === 'racing') {
        titleEl.textContent = '🏎️ TURBO RACE';
        infoEl.textContent = '← → или A/D — поворот | ↑ ↓ или W/S — газ/тормоз';
        initRacing();
    } else {
        titleEl.textContent = '🔫 RED SHOOTER';
        infoEl.textContent = 'WASD — движение | Мышь — прицел и стрельба';
        initShooter();
    }
}

function goBack() {
    stopGame();
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('menu-screen').classList.remove('hidden');
    modal.classList.add('hidden');
}

function stopGame() {
    gameRunning = false;
    if (animFrameId) cancelAnimationFrame(animFrameId);
}

function restartGame() {
    modal.classList.add('hidden');
    if (currentGame === 'racing') initRacing();
    else initShooter();
}

function updateScore(points) {
    score += points;
    scoreEl.textContent = score;
}

function showGameOver() {
    gameRunning = false;
    
    // Сохранение рекорда
    const storageKey = 'highscore_' + currentGame;
    let highScore = localStorage.getItem(storageKey) || 0;
    
    if (score > highScore) {
        highScore = score;
        localStorage.setItem(storageKey, highScore);
    }

    finalScoreEl.textContent = score;
    bestScoreEl.textContent = highScore;
    modal.classList.remove('hidden');
}

// ===========================
//  🏎️  ИГРА: ГОНКА
// ===========================
function initRacing() {
    stopGame();
    score = 0;
    scoreEl.textContent = '0';
    gameRunning = true;

    const player = { x: 380, y: 400, w: 40, h: 70, speed: 0 };
    let roadOffset = 0;
    let enemies = [];
    let spawnTimer = 0;

    function loop() {
        if (!gameRunning) return;

        // Очистка
        ctx.fillStyle = '#050505';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // --- Логика ---
        // Управление скоростью
        if (keys['arrowup'] || keys['w']) player.speed = Math.min(player.speed + 0.1, 8);
        else if (keys['arrowdown'] || keys['s']) player.speed = Math.max(player.speed - 0.2, 0);
        else player.speed = Math.max(player.speed - 0.05, 0); // Трение

        // Движение влево/вправо (только если машина едет)
        if (player.speed > 0.1) {
            if (keys['arrowleft'] || keys['a']) player.x -= 5;
            if (keys['arrowright'] || keys['d']) player.x += 5;
        }

        // Границы дороги (дорога от 200 до 600 по X)
        if (player.x < 200) player.x = 200;
        if (player.x > 560) player.x = 560;

        // Скролл дороги
        roadOffset += player.speed * 2;
        if (roadOffset > 40) roadOffset = 0;

        // Начисление очков за езду
        if (player.speed > 0) updateScore(Math.floor(player.speed));

        // Спавн врагов
        spawnTimer++;
        if (spawnTimer > 60 && player.speed > 2) {
            spawnTimer = 0;
            const lane = Math.random() * 300 + 250; // Случайная позиция на дороге
            enemies.push({ x: lane, y: -100, w: 40, h: 70, s: 2 + Math.random() * 3 });
        }

        // Обновление врагов
        for (let i = enemies.length - 1; i >= 0; i--) {
            let e = enemies[i];
            e.y += e.s + player.speed; // Враги движутся относительно скорости игрока

            // Удаление если уехали вниз
            if (e.y > canvas.height) {
                enemies.splice(i, 1);
                continue;
            }

            // Столкновение
            if (rectIntersect(player.x, player.y, player.w, player.h, e.x, e.y, e.w, e.h)) {
                showGameOver();
                return;
            }
        }

        // --- Отрисовка ---
        drawRoad();
        
        // Рисуем игрока
        drawCar(player.x, player.y, '#ff0000');

        // Рисуем врагов
        enemies.forEach(e => drawCar(e.x, e.y, '#444'));

        animFrameId = requestAnimationFrame(loop);
    }
    loop();
}

function drawRoad() {
    // Асфальт
    ctx.fillStyle = '#222';
    ctx.fillRect(200, 0, 400, canvas.height);
    
    // Обочины
    ctx.fillStyle = '#500';
    ctx.fillRect(190, 0, 10, canvas.height);
    ctx.fillRect(600, 0, 10, canvas.height);

    // Разметка
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.setLineDash([20, 20]);
    ctx.lineDashOffset = -roadOffset;
    
    ctx.beginPath();
    ctx.moveTo(333, 0); ctx.lineTo(333, canvas.height);
    ctx.moveTo(466, 0); ctx.lineTo(466, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);
}

function drawCar(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 40, 70);
    // Стекло
    ctx.fillStyle = '#111';
    ctx.fillRect(x + 5, y + 10, 30, 15);
    // Фары
    ctx.fillStyle = color === '#ff0000' ? '#ffaaaa' : '#ffffaa';
    ctx.fillRect(x + 2, y, 8, 5);
    ctx.fillRect(x + 30, y, 8, 5);
}

function rectIntersect(x1, y1, w1, h1, x2, y2, w2, h2) {
    return x2 < x1 + w1 && x2 + w2 > x1 && y2 < y1 + h1 && y2 + h2 > y1;
}


// ===========================
//  🔫  ИГРА: ШУТЕР
// ===========================
function initShooter() {
    stopGame();
    score = 0;
    scoreEl.textContent = '0';
    gameRunning = true;

    const player = { x: 400, y: 400, r: 15, hp: 3 };
    let bullets = [];
    let enemies = [];
    let particles = [];
    let enemySpawnTimer = 0;
    let mouse = { x: 400, y: 250, down: false };

    // Управление мышью
    canvas.onmousemove = e => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
        mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    };
    canvas.onmousedown = () => mouse.down = true;
    canvas.onmouseup = () => mouse.down = false;

    function loop() {
        if (!gameRunning) return;

        ctx.fillStyle = '#050505';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Сетка фона
        ctx.strokeStyle = '#1a0000';
        ctx.lineWidth = 1;
        for(let i=0; i<canvas.width; i+=40) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,canvas.height); ctx.stroke(); }
        for(let i=0; i<canvas.height; i+=40) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(canvas.width,i); ctx.stroke(); }

        // --- Игрок ---
        if (keys['w']) player.y -= 4;
        if (keys['s']) player.y += 4;
        if (keys['a']) player.x -= 4;
        if (keys['d']) player.x += 4;
        
        // Границы
        player.x = Math.max(15, Math.min(canvas.width - 15, player.x));
        player.y = Math.max(15, Math.min(canvas.height - 15, player.y));

        // Стрельба (автоматическая при зажатии, но с задержкой)
        if (mouse.down && enemySpawnTimer % 10 === 0) { // Простая задержка через таймер спавна (хак)
             // Лучше отдельный кулдаун, но для простоты используем триггер
        }
        // Реализуем нормальный кулдаун
        if (!player.cooldown) player.cooldown = 0;
        if (player.cooldown > 0) player.cooldown--;
        
        if (mouse.down && player.cooldown <= 0) {
            const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
            bullets.push({ 
                x: player.x, y: player.y, 
                vx: Math.cos(angle) * 10, vy: Math.sin(angle) * 10 
            });
            player.cooldown = 8;
        }

        // --- Пули ---
        for (let i = bullets.length - 1; i >= 0; i--) {
            let b = bullets[i];
            b.x += b.vx;
            b.y += b.vy;
            
            ctx.fillStyle = '#ff4444';
            ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI*2); ctx.fill();

            if (b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height) {
                bullets.splice(i, 1);
            }
        }

        // --- Враги ---
        enemySpawnTimer++;
        if (enemySpawnTimer > 40) { // Каждые ~40 кадров
            enemySpawnTimer = 0;
            // Спавн за краями экрана
            let ex, ey;
            if (Math.random() < 0.5) {
                ex = Math.random() < 0.5 ? -20 : canvas.width + 20;
                ey = Math.random() * canvas.height;
            } else {
                ex = Math.random() * canvas.width;
                ey = Math.random() < 0.5 ? -20 : canvas.height + 20;
            }
            enemies.push({ x: ex, y: ey, r: 15, hp: 1, speed: 1 + Math.random() * 2 });
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
            let e = enemies[i];
            // Движение к игроку
            let angle = Math.atan2(player.y - e.y, player.x - e.x);
            e.x += Math.cos(angle) * e.speed;
            e.y += Math.sin(angle) * e.speed;

            // Отрисовка врага
            ctx.fillStyle = '#ff0000';
            ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI*2); ctx.fill();

            // Проверка попадания пули во врага
            for (let j = bullets.length - 1; j >= 0; j--) {
                let b = bullets[j];
                let dist = Math.hypot(e.x - b.x, e.y - b.y);
                if (dist < e.r + 4) {
                    // Убит
                    createParticles(e.x, e.y, '#ff0000');
                    enemies.splice(i, 1);
                    bullets.splice(j, 1);
                    updateScore(10);
                    break; // Выход из цикла пуль, так как враг уже мертв
                }
            }
            
            // Если враг все еще жив (не был удален выше)
            if (enemies[i]) {
                // Проверка столкновения с игроком
                let distPlayer = Math.hypot(player.x - e.x, player.y - e.y);
                if (distPlayer < player.r + e.r) {
                    createParticles(player.x, player.y, '#fff');
                    player.hp--;
                    enemies.splice(i, 1);
                    if (player.hp <= 0) {
                        showGameOver();
                        return;
                    }
                }
            }
        }

        // --- Частицы ---
        updateParticles();

        // --- Отрисовка игрока ---
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI*2); ctx.fill();
        // Линия прицела
        ctx.strokeStyle = '#333';
        ctx.beginPath(); ctx.moveTo(player.x, player.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();

        // HP
        ctx.fillStyle = 'red';
        ctx.font = '20px Arial';
        ctx.fillText("HP: " + "❤️".repeat(player.hp), 10, 30);

        animFrameId = requestAnimationFrame(loop);
    }
    loop();
}

function createParticles(x, y, color) {
    for(let i=0; i<8; i++) {
        particles.push({
            x: x, y: y,
            vx: (Math.random() - 0.5) * 5,
            vy: (Math.random() - 0.5) * 5,
            life: 20,
            color: color
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / 20;
        ctx.fillRect(p.x, p.y, 3, 3);
        ctx.globalAlpha = 1;
        if (p.life <= 0) particles.splice(i, 1);
    }
}