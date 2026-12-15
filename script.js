
// ========================================
// RETRO RACER - GAME ENGINE
// PROGRESSIVE DIFFICULTY UPDATE
// ========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const menuScreen = document.getElementById("menuScreen");
const gameScreen = document.getElementById("gameScreen");
const gameOverScreen = document.getElementById("gameOverScreen");

const usernameInput = document.getElementById("username");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const menuButton = document.getElementById("menuButton");

const leftButton = document.getElementById("leftButton");
const rightButton = document.getElementById("rightButton");

const scoreDisplay = document.getElementById("score");
const speedDisplay = document.getElementById("speed");
const difficultyDisplay = document.getElementById("difficulty");

const leaderboardList = document.getElementById("leaderboardList");

const finalName = document.getElementById("finalName");
const finalScore = document.getElementById("finalScore");

// ========================================
// GAME SETTINGS
// ========================================

const WIDTH = 480;
const HEIGHT = 640;

const ROAD_LEFT = 65;
const ROAD_RIGHT = 415;
const ROAD_WIDTH = ROAD_RIGHT - ROAD_LEFT;

let player;
let enemies = [];

let score = 0;
let speed = 4;
let roadOffset = 0;

let gameRunning = false;
let animationId = null;

let playerName = "PLAYER";

let leftPressed = false;
let rightPressed = false;

let enemyTimer = 0;
let lastTime = 0;

let crashState = null;

// ========================================
// DIFFICULTY SYSTEM
// ========================================

function getDifficulty() {

    if (score >= 2000) {
        return {
            name: "INSANE",
            level: 4,
            spawnInterval: 520,
            enemyBonus: 2.2,
            randomSpeed: 2.2
        };
    }

    if (score >= 1000) {
        return {
            name: "HARD",
            level: 3,
            spawnInterval: 760,
            enemyBonus: 1.5,
            randomSpeed: 1.8
        };
    }

    if (score >= 500) {
        return {
            name: "MEDIUM",
            level: 2,
            spawnInterval: 1050,
            enemyBonus: 0.9,
            randomSpeed: 1.4
        };
    }

    return {
        name: "EASY",
        level: 1,
        spawnInterval: 1450,
        enemyBonus: 0.3,
        randomSpeed: 1
    };

}

// ========================================
// PLAYER CAR
// ========================================

function createPlayer() {

    return {
        x: WIDTH / 2 - 24,
        y: HEIGHT - 125,
        width: 48,
        height: 85,
        moveSpeed: 5
    };

}

// ========================================
// PIXEL CAR DRAWING
// ========================================

function drawCar(x, y, color, width = 48, height = 85) {

    // Wheels
    ctx.fillStyle = "#111";

    ctx.fillRect(x - 5, y + 15, 8, 22);
    ctx.fillRect(x + width - 3, y + 15, 8, 22);

    ctx.fillRect(x - 5, y + height - 35, 8, 22);
    ctx.fillRect(x + width - 3, y + height - 35, 8, 22);

    // Main body
    ctx.fillStyle = color;
    ctx.fillRect(x + 5, y + 12, width - 10, height - 15);

    // Rear bumper
    ctx.fillStyle = "#aaa";
    ctx.fillRect(x + 3, y + height - 10, width - 6, 7);

    // Rear window
    ctx.fillStyle = "#182b42";
    ctx.fillRect(x + 11, y + 23, width - 22, 18);

    // Window highlight
    ctx.fillStyle = "#45647d";
    ctx.fillRect(x + 14, y + 25, width - 28, 4);

    // Roof detail
    ctx.fillStyle = color;
    ctx.fillRect(x + 12, y + 43, width - 24, 17);

    // Tail lights
    ctx.fillStyle = "#ff2525";
    ctx.fillRect(x + 7, y + height - 20, 10, 8);
    ctx.fillRect(x + width - 17, y + height - 20, 10, 8);

    // Lights glow
    ctx.fillStyle = "#ff9999";
    ctx.fillRect(x + 9, y + height - 19, 5, 3);
    ctx.fillRect(x + width - 15, y + height - 19, 5, 3);

}

// ========================================
// CRASH EXPLOSION ANIMATION
// ========================================

function triggerCrash() {

    if (crashState) return;

    const particles = [];

    for (let i = 0; i < 35; i++) {

        particles.push({

            x: player.x + player.width / 2,
            y: player.y + player.height / 2,

            vx: (Math.random() - 0.5) * 12,
            vy: (Math.random() - 0.5) * 12,

            size: Math.random() * 8 + 4,

            color: [
                "#ff3333",
                "#ff7700",
                "#ffcc33",
                "#ffffff"
            ][Math.floor(Math.random() * 4)]

        });

    }

    crashState = {
        startedAt: performance.now(),
        particles: particles
    };

    leftPressed = false;
    rightPressed = false;

}

// ========================================
// DRAW CRASH ANIMATION
// ========================================

function drawCrashAnimation(timestamp) {

    const elapsed = timestamp - crashState.startedAt;

    crashState.particles.forEach(particle => {

        particle.x += particle.vx;
        particle.y += particle.vy;

        particle.vy += 0.15;

        particle.vx *= 0.98;
        particle.vy *= 0.98;

        ctx.fillStyle = particle.color;

        ctx.fillRect(
            particle.x,
            particle.y,
            particle.size,
            particle.size
        );

    });

    // Flashing player car
    if (elapsed < 200 && Math.floor(elapsed / 50) % 2 === 0) {

        ctx.save();
        ctx.globalAlpha = 0.8;

        drawCar(
            player.x,
            player.y,
            "#ffffff",
            player.width,
            player.height
        );

        ctx.restore();

    }

    // White impact flash
    if (elapsed < 100) {

        ctx.fillStyle =
            `rgba(255,255,255,${1 - elapsed / 100})`;

        ctx.fillRect(0, 0, WIDTH, HEIGHT);

    }

}

// ========================================
// DRAW ROAD
// ========================================

function drawRoad(delta) {

    // Grass
    ctx.fillStyle = "#26753a";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Road
    ctx.fillStyle = "#444";
    ctx.fillRect(ROAD_LEFT, 0, ROAD_WIDTH, HEIGHT);

    // Road shoulders
    ctx.fillStyle = "#dedede";
    ctx.fillRect(ROAD_LEFT, 0, 8, HEIGHT);
    ctx.fillRect(ROAD_RIGHT - 8, 0, 8, HEIGHT);

    // Road edges
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(ROAD_LEFT + 8, 0, 3, HEIGHT);
    ctx.fillRect(ROAD_RIGHT - 11, 0, 3, HEIGHT);

    // Lane markings
    roadOffset += speed * delta / 16;

    if (roadOffset > 80) {
        roadOffset = 0;
    }

    ctx.fillStyle = "#f4d85c";

    for (let y = -80 + roadOffset; y < HEIGHT; y += 80) {
        ctx.fillRect(WIDTH / 2 - 4, y, 8, 42);
    }

    // Side scenery
    for (let y = -60 + roadOffset; y < HEIGHT; y += 120) {
        drawTree(25, y);
        drawTree(435, y + 50);
    }

}

// ========================================
// DRAW PIXEL TREE
// ========================================

function drawTree(x, y) {

    ctx.fillStyle = "#653b26";
    ctx.fillRect(x + 12, y + 22, 9, 22);

    ctx.fillStyle = "#124d29";
    ctx.fillRect(x + 3, y + 5, 28, 25);

    ctx.fillStyle = "#248c43";
    ctx.fillRect(x + 8, y, 18, 18);

    ctx.fillStyle = "#46b85b";
    ctx.fillRect(x + 11, y + 4, 8, 5);

}

// ========================================
// SPAWN ENEMY CARS
// ========================================

function spawnEnemy() {

    const lanes = [130, 240, 350];

    const difficulty = getDifficulty();

    // Avoid stacking cars in the same lane too closely.
    let availableLanes = lanes.filter(lane => {

        return !enemies.some(enemy =>
            Math.abs((enemy.x + enemy.width / 2) - lane) < 20 &&
            enemy.y < 155
        );

    });

    if (availableLanes.length === 0 || difficulty.level >= 4) {
        availableLanes = lanes;
    }

    const lane = availableLanes[
        Math.floor(Math.random() * availableLanes.length)
    ];

    const colors = [
        "#e63946",
        "#3498db",
        "#f1c40f",
        "#9b59b6",
        "#e67e22"
    ];

    const extraSpeed =
        difficulty.enemyBonus +
        Math.random() * difficulty.randomSpeed;

    enemies.push({

        x: lane - 24,
        y: -100,
        width: 48,
        height: 85,

        color: colors[Math.floor(Math.random() * colors.length)],

        // Every enemy can have a different speed.
        speed: speed + extraSpeed,

        passed: false

    });

}

// ========================================
// DRAW ENEMIES
// ========================================

function drawEnemies(delta) {

    enemies.forEach(enemy => {

        enemy.y += enemy.speed * delta / 16;

        drawCar(
            enemy.x,
            enemy.y,
            enemy.color,
            enemy.width,
            enemy.height
        );

    });

    enemies = enemies.filter(enemy => enemy.y < HEIGHT + 100);

}

// ========================================
// COLLISION DETECTION
// ========================================

function checkCollision() {

    for (const enemy of enemies) {

        const padding = 10;

        if (

            player.x + padding < enemy.x + enemy.width - padding &&

            player.x + player.width - padding > enemy.x + padding &&

            player.y + padding < enemy.y + enemy.height - padding &&

            player.y + player.height - padding > enemy.y + padding

        ) {

            triggerCrash();
            return;

        }

    }

}

// ========================================
// PLAYER MOVEMENT
// ========================================

function movePlayer(delta) {

    const movement = player.moveSpeed * delta / 16;

    if (leftPressed) {
        player.x -= movement;
    }

    if (rightPressed) {
        player.x += movement;
    }

    // Keep car inside road
    player.x = Math.max(
        ROAD_LEFT + 12,
        Math.min(
            ROAD_RIGHT - player.width - 12,
            player.x
        )
    );

}

// ========================================
// SCORE AND SPEED
// ========================================

function updateScore() {

    score += 1;

    // Gradually increase road speed.
    speed = Math.min(14, 4 + Math.floor(score / 350));

    const difficulty = getDifficulty();

    scoreDisplay.textContent = score;
    speedDisplay.textContent = Math.floor(speed / 2);

    if (difficultyDisplay) {
        difficultyDisplay.textContent = difficulty.name;
    }

}

// ========================================
// GAME LOOP
// ========================================

function gameLoop(timestamp) {

    if (!gameRunning) return;

    const delta = lastTime
        ? Math.min(timestamp - lastTime, 40)
        : 16;

    lastTime = timestamp;

    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    // Screen shake
    let shakeX = 0;
    let shakeY = 0;

    if (crashState) {

        const elapsed = timestamp - crashState.startedAt;

        if (elapsed < 350) {

            const intensity = (1 - elapsed / 350) * 10;

            shakeX = (Math.random() - 0.5) * intensity;
            shakeY = (Math.random() - 0.5) * intensity;

        }

    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    drawRoad(delta);

    // Player movement
    if (!crashState) {
        movePlayer(delta);
    }

    drawEnemies(delta);

    // Spawn enemies
    if (!crashState) {

        enemyTimer += delta;

        const spawnInterval = getDifficulty().spawnInterval;

        if (enemyTimer >= spawnInterval) {
            spawnEnemy();
            enemyTimer = 0;
        }

    }

    // Draw player or explosion
    if (crashState) {

        drawCrashAnimation(timestamp);

    } else {

        drawCar(
            player.x,
            player.y,
            "#e63946",
            player.width,
            player.height
        );

        checkCollision();

    }

    ctx.restore();

    // Wait for explosion before Game Over
    if (crashState) {

        const elapsed = timestamp - crashState.startedAt;

        if (elapsed >= 900) {
            endGame();
            return;
        }

    } else {

        updateScore();

    }

    animationId = requestAnimationFrame(gameLoop);

}

// ========================================
// START GAME
// ========================================

function startGame() {

    const name = usernameInput.value.trim();

    if (!name) {
        alert("Please enter your driver name!");
        usernameInput.focus();
        return;
    }

    playerName = name.substring(0, 12);

    menuScreen.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    gameScreen.classList.remove("hidden");

    score = 0;
    speed = 4;

    enemies = [];
    enemyTimer = 0;
    roadOffset = 0;

    crashState = null;

    lastTime = 0;

    leftPressed = false;
    rightPressed = false;

    player = createPlayer();

    scoreDisplay.textContent = "0";
    speedDisplay.textContent = "2";

    if (difficultyDisplay) {
        difficultyDisplay.textContent = "EASY";
    }

    gameRunning = true;

    cancelAnimationFrame(animationId);

    animationId = requestAnimationFrame(gameLoop);

}

// ========================================
// GAME OVER
// ========================================

function endGame() {

    gameRunning = false;

    cancelAnimationFrame(animationId);

    leftPressed = false;
    rightPressed = false;

    saveScore();

    finalName.textContent = playerName;
    finalScore.textContent = score;

    gameScreen.classList.add("hidden");
    gameOverScreen.classList.remove("hidden");

}

// ========================================
// LEADERBOARD
// ========================================

function getScores() {

    try {

        return JSON.parse(
            localStorage.getItem("retroRacerScores")
        ) || [];

    } catch (error) {

        return [];

    }

}

function saveScore() {

    const scores = getScores();

    scores.push({
        name: playerName,
        score: score
    });

    scores.sort((a, b) => b.score - a.score);

    // Keep top 10
    const topScores = scores.slice(0, 10);

    localStorage.setItem(
        "retroRacerScores",
        JSON.stringify(topScores)
    );

    displayLeaderboard();

}

function displayLeaderboard() {

    const scores = getScores();

    leaderboardList.innerHTML = "";

    if (scores.length === 0) {

        leaderboardList.innerHTML = "<li>No records yet</li>";
        return;

    }

    scores.forEach(entry => {

        const item = document.createElement("li");

        item.textContent =
            `${entry.name} — ${entry.score}`;

        leaderboardList.appendChild(item);

    });

}

// ========================================
// KEYBOARD CONTROLS
// ========================================

document.addEventListener("keydown", event => {

    if (
        ["ArrowLeft", "ArrowRight", " "].includes(event.key)
    ) {
        event.preventDefault();
    }

    if (
        event.key === "ArrowLeft" ||
        event.key.toLowerCase() === "a"
    ) {
        leftPressed = true;
    }

    if (
        event.key === "ArrowRight" ||
        event.key.toLowerCase() === "d"
    ) {
        rightPressed = true;
    }

});

document.addEventListener("keyup", event => {

    if (
        event.key === "ArrowLeft" ||
        event.key.toLowerCase() === "a"
    ) {
        leftPressed = false;
    }

    if (
        event.key === "ArrowRight" ||
        event.key.toLowerCase() === "d"
    ) {
        rightPressed = false;
    }

});

// ========================================
// MOBILE TOUCH CONTROLS
// ========================================

function setupTouchButton(button, direction) {

    button.addEventListener("pointerdown", event => {

        event.preventDefault();

        if (direction === "left") {
            leftPressed = true;
        } else {
            rightPressed = true;
        }

    });

    const release = event => {

        event.preventDefault();

        if (direction === "left") {
            leftPressed = false;
        } else {
            rightPressed = false;
        }

    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
    button.addEventListener("pointerleave", release);

}

setupTouchButton(leftButton, "left");
setupTouchButton(rightButton, "right");

// ========================================
// BUTTON EVENTS
// ========================================

startButton.addEventListener("click", startGame);

restartButton.addEventListener("click", startGame);

menuButton.addEventListener("click", () => {

    gameRunning = false;

    cancelAnimationFrame(animationId);

    crashState = null;

    gameScreen.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    menuScreen.classList.remove("hidden");

    leftPressed = false;
    rightPressed = false;

});

// ========================================
// INITIALIZE
// ========================================

displayLeaderboard();
