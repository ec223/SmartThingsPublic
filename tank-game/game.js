// Game canvas and context
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game state
let gameRunning = true;
let score = 0;
let keys = {};
let lastShot = 0;
const SHOOT_COOLDOWN = 500; // milliseconds

// Tank class
class Tank {
    constructor(x, y, color, isPlayer = false) {
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 40;
        this.color = color;
        this.angle = 0;
        this.speed = 2;
        this.turretAngle = 0;
        this.isPlayer = isPlayer;
        this.health = 3;

        // AI properties
        if (!isPlayer) {
            this.lastShot = 0;
            this.shootCooldown = 2000;
            this.changeDirectionTime = 0;
            this.moveDirection = Math.random() * Math.PI * 2;
        }
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // Draw tank body
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);

        // Draw tank outline
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeRect(-this.width/2, -this.height/2, this.width, this.height);

        // Draw turret
        ctx.rotate(this.turretAngle - this.angle);
        ctx.fillStyle = this.color;
        ctx.fillRect(-5, -5, 30, 10);
        ctx.strokeRect(-5, -5, 30, 10);

        // Draw health bar
        if (!this.isPlayer) {
            ctx.rotate(-(this.turretAngle));
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(-this.width/2, -this.height/2 - 10, this.width, 4);
            ctx.fillStyle = '#00ff00';
            ctx.fillRect(-this.width/2, -this.height/2 - 10, this.width * (this.health / 3), 4);
        }

        ctx.restore();
    }

    move(dx, dy) {
        const newX = this.x + dx;
        const newY = this.y + dy;

        // Keep tank within bounds
        if (newX > this.width/2 && newX < canvas.width - this.width/2) {
            this.x = newX;
        }
        if (newY > this.height/2 && newY < canvas.height - this.height/2) {
            this.y = newY;
        }

        // Update angle based on movement
        if (dx !== 0 || dy !== 0) {
            this.angle = Math.atan2(dy, dx);
        }
    }

    aimAt(x, y) {
        this.turretAngle = Math.atan2(y - this.y, x - this.x);
    }

    shoot() {
        const bullet = new Bullet(
            this.x + Math.cos(this.turretAngle) * 25,
            this.y + Math.sin(this.turretAngle) * 25,
            this.turretAngle,
            this.isPlayer
        );
        bullets.push(bullet);
    }

    // AI behavior for enemy tanks
    updateAI(playerTank) {
        const now = Date.now();

        // Aim at player
        this.aimAt(playerTank.x, playerTank.y);

        // Shoot at player
        if (now - this.lastShot > this.shootCooldown) {
            this.shoot();
            this.lastShot = now;
        }

        // Change direction periodically
        if (now - this.changeDirectionTime > 2000) {
            this.moveDirection = Math.random() * Math.PI * 2;
            this.changeDirectionTime = now;
        }

        // Move in current direction
        const dx = Math.cos(this.moveDirection) * this.speed * 0.5;
        const dy = Math.sin(this.moveDirection) * this.speed * 0.5;
        this.move(dx, dy);

        // Avoid getting too close to player
        const distToPlayer = Math.hypot(playerTank.x - this.x, playerTank.y - this.y);
        if (distToPlayer < 150) {
            const awayAngle = Math.atan2(this.y - playerTank.y, this.x - playerTank.x);
            const dx = Math.cos(awayAngle) * this.speed;
            const dy = Math.sin(awayAngle) * this.speed;
            this.move(dx, dy);
        }
    }
}

// Bullet class
class Bullet {
    constructor(x, y, angle, isPlayerBullet) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.speed = 8;
        this.radius = 5;
        this.isPlayerBullet = isPlayerBullet;
    }

    draw() {
        ctx.fillStyle = this.isPlayerBullet ? '#ffff00' : '#ff0000';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.stroke();
    }

    update() {
        this.x += Math.cos(this.angle) * this.speed;
        this.y += Math.sin(this.angle) * this.speed;
    }

    isOutOfBounds() {
        return this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height;
    }
}

// Game objects
let player = new Tank(canvas.width / 2, canvas.height / 2, '#00aa00', true);
let enemies = [];
let bullets = [];
let mouseX = 0;
let mouseY = 0;

// Initialize enemies
function spawnEnemies() {
    enemies = [];
    for (let i = 0; i < 3; i++) {
        let x, y;
        do {
            x = Math.random() * (canvas.width - 100) + 50;
            y = Math.random() * (canvas.height - 100) + 50;
        } while (Math.hypot(x - player.x, y - player.y) < 200); // Spawn away from player

        enemies.push(new Tank(x, y, '#aa0000', false));
    }
}

// Input handling
document.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;

    // Shoot on space
    if (e.key === ' ' && gameRunning) {
        e.preventDefault();
        const now = Date.now();
        if (now - lastShot > SHOOT_COOLDOWN) {
            player.shoot();
            lastShot = now;
        }
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
});

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
});

// Collision detection
function checkCollision(rect1, rect2, radius) {
    // Circle to rectangle collision
    const distX = Math.abs(rect2.x - rect1.x);
    const distY = Math.abs(rect2.y - rect1.y);

    if (distX > (rect2.width/2 + radius)) return false;
    if (distY > (rect2.height/2 + radius)) return false;

    if (distX <= rect2.width/2) return true;
    if (distY <= rect2.height/2) return true;

    const dx = distX - rect2.width/2;
    const dy = distY - rect2.height/2;
    return (dx * dx + dy * dy <= radius * radius);
}

// Update game state
function update() {
    if (!gameRunning) return;

    // Update player movement
    let dx = 0;
    let dy = 0;

    if (keys['arrowup'] || keys['w']) dy -= player.speed;
    if (keys['arrowdown'] || keys['s']) dy += player.speed;
    if (keys['arrowleft'] || keys['a']) dx -= player.speed;
    if (keys['arrowright'] || keys['d']) dx += player.speed;

    if (dx !== 0 || dy !== 0) {
        player.move(dx, dy);
    }

    // Update player aim
    player.aimAt(mouseX, mouseY);

    // Update enemies
    for (let enemy of enemies) {
        enemy.updateAI(player);
    }

    // Update bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].update();

        // Remove bullets that are out of bounds
        if (bullets[i].isOutOfBounds()) {
            bullets.splice(i, 1);
            continue;
        }

        // Check bullet collisions with tanks
        if (bullets[i].isPlayerBullet) {
            // Player bullets hit enemies
            for (let j = enemies.length - 1; j >= 0; j--) {
                if (checkCollision(bullets[i], enemies[j], bullets[i].radius)) {
                    enemies[j].health--;
                    bullets.splice(i, 1);

                    if (enemies[j].health <= 0) {
                        enemies.splice(j, 1);
                        score += 100;
                        document.getElementById('score').textContent = score;

                        // Spawn new enemy
                        let x, y;
                        do {
                            x = Math.random() * (canvas.width - 100) + 50;
                            y = Math.random() * (canvas.height - 100) + 50;
                        } while (Math.hypot(x - player.x, y - player.y) < 200);
                        enemies.push(new Tank(x, y, '#aa0000', false));
                    }
                    break;
                }
            }
        } else {
            // Enemy bullets hit player
            if (checkCollision(bullets[i], player, bullets[i].radius)) {
                player.health--;
                bullets.splice(i, 1);

                if (player.health <= 0) {
                    gameOver();
                }
            }
        }
    }
}

// Draw everything
function draw() {
    // Clear canvas
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // Draw player
    player.draw();

    // Draw enemies
    for (let enemy of enemies) {
        enemy.draw();
    }

    // Draw bullets
    for (let bullet of bullets) {
        bullet.draw();
    }

    // Draw player health
    ctx.fillStyle = '#fff';
    ctx.font = '20px Arial';
    ctx.fillText('Health: ' + player.health, 10, 30);
}

// Game loop
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Game over
function gameOver() {
    gameRunning = false;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').style.display = 'block';
}

// Restart game
function restartGame() {
    gameRunning = true;
    score = 0;
    player = new Tank(canvas.width / 2, canvas.height / 2, '#00aa00', true);
    player.health = 3;
    bullets = [];
    spawnEnemies();
    document.getElementById('score').textContent = score;
    document.getElementById('gameOver').style.display = 'none';
}

// Start game
spawnEnemies();
gameLoop();
