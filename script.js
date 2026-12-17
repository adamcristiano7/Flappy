const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const bestElement = document.getElementById("best");

const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startButton = document.getElementById("startButton");

const secretMessage = document.getElementById("secretMessage");
const continueButton = document.getElementById("continueButton");

let secretShown = false;


// Game settings
const WIDTH = 400;
const HEIGHT = 600;

const bird = {
    x: 90,
    y: 280,
    radius: 16,
    velocity: 0,
    gravity: 0.42,
    jump: -7.5
};

let pipes = [];
let score = 0;
let bestScore = Number(localStorage.getItem("flappyBest")) || 0;

let gameState = "ready";
let frame = 0;
let animationId;

const PIPE_WIDTH = 65;
const PIPE_GAP = 165;

bestElement.textContent = bestScore;

// =================================
// DRAW BACKGROUND
// =================================

function drawBackground() {

    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);

    gradient.addColorStop(0, "#38bdf8");
    gradient.addColorStop(1, "#bae6fd");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Clouds
    drawCloud(70, 100);
    drawCloud(280, 180);
    drawCloud(180, 330);

// Romantic background message
ctx.save();

ctx.font = "bold 22px Poppins, sans-serif";
ctx.textAlign = "center";
ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
ctx.shadowColor = "rgba(255, 255, 255, 0.5)";
ctx.shadowBlur = 12;

ctx.fillText("I love Dafinah ♥", 200, 270);

ctx.restore();


    // Ground
    ctx.fillStyle = "#84cc16";
    ctx.fillRect(0, HEIGHT - 35, WIDTH, 35);

    ctx.fillStyle = "#65a30d";
    ctx.fillRect(0, HEIGHT - 35, WIDTH, 7);

    // Ground details
    ctx.fillStyle = "#a3e635";

    for (let i = 0; i < WIDTH; i += 25) {
        ctx.fillRect(i, HEIGHT - 17, 12, 3);
    }
}

function drawCloud(x, y) {

    ctx.fillStyle = "rgba(255,255,255,0.65)";

    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.arc(x + 20, y - 10, 22, 0, Math.PI * 2);
    ctx.arc(x + 42, y, 17, 0, Math.PI * 2);
    ctx.fill();
}

// =================================
// DRAW BIRD
// =================================

function drawBird() {

    ctx.save();

    ctx.translate(bird.x, bird.y);

    const angle = Math.max(
        -0.4,
        Math.min(0.8, bird.velocity * 0.06)
    );

    ctx.rotate(angle);

    // Body
    ctx.fillStyle = "#facc15";

    ctx.beginPath();
    ctx.arc(0, 0, bird.radius, 0, Math.PI * 2);
    ctx.fill();

    // Wing
    ctx.fillStyle = "#eab308";

    ctx.beginPath();
    ctx.ellipse(-5, 4, 9, 6, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = "white";

    ctx.beginPath();
    ctx.arc(7, -6, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1e293b";

    ctx.beginPath();
    ctx.arc(9, -6, 2, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = "#f97316";

    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(25, 4);
    ctx.lineTo(13, 8);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

// =================================
// DRAW PIPES
// =================================

function drawPipes() {

    pipes.forEach(pipe => {

        const bottomY = pipe.topHeight + PIPE_GAP;

        // Upper pipe
        ctx.fillStyle = "#16a34a";

        ctx.fillRect(
            pipe.x,
            0,
            PIPE_WIDTH,
            pipe.topHeight
        );

        // Upper pipe edge
        ctx.fillStyle = "#15803d";

        ctx.fillRect(
            pipe.x - 5,
            pipe.topHeight - 15,
            PIPE_WIDTH + 10,
            15
        );

        // Lower pipe
        ctx.fillStyle = "#16a34a";

        ctx.fillRect(
            pipe.x,
            bottomY,
            PIPE_WIDTH,
            HEIGHT - bottomY - 35
        );

        // Lower pipe edge
        ctx.fillStyle = "#15803d";

        ctx.fillRect(
            pipe.x - 5,
            bottomY,
            PIPE_WIDTH + 10,
            15
        );

    });
}

// =================================
// CREATE NEW PIPES
// =================================

function createPipe() {

    const minHeight = 70;
    const maxHeight = HEIGHT - PIPE_GAP - 100;

    const topHeight =
        Math.random() * (maxHeight - minHeight) + minHeight;

    pipes.push({
        x: WIDTH,
        topHeight: topHeight,
        scored: false
    });
}

// =================================
// UPDATE GAME
// =================================

function updateGame() {

    frame++;

    // Bird physics
    bird.velocity += bird.gravity;
    bird.y += bird.velocity;

    // Pipe generation
    if (frame % 100 === 0) {
        createPipe();
    }

    // Pipe movement
    const speed = 2.5 + Math.min(score * 0.08, 2);

    pipes.forEach(pipe => {

        pipe.x -= speed;

        // Score
        
if (!pipe.scored && pipe.x + PIPE_WIDTH < bird.x) {

    score++;
    pipe.scored = true;

    scoreElement.textContent = score;

    // Special surprise at 10 points
    if (score === 10 && !secretShown) {

        secretShown = true;

        gameState = "paused";

        secretMessage.classList.add("show");
    }
}


    });

    // Remove old pipes
    pipes = pipes.filter(pipe => pipe.x + PIPE_WIDTH > 0);

    // Collision detection
    if (bird.y + bird.radius >= HEIGHT - 35 ||
        bird.y - bird.radius <= 0) {

        endGame();
        return;
    }

    for (const pipe of pipes) {

        const bottomY = pipe.topHeight + PIPE_GAP;

        const hitsPipe =
            bird.x + bird.radius > pipe.x - 5 &&
            bird.x - bird.radius < pipe.x + PIPE_WIDTH + 5;

        const hitsTop =
            bird.y - bird.radius < pipe.topHeight;

        const hitsBottom =
            bird.y + bird.radius > bottomY;

        if (hitsPipe && (hitsTop || hitsBottom)) {
            endGame();
            return;
        }
    }
}

// =================================
// GAME LOOP
// =================================

function gameLoop() {

    if (gameState !== "playing") return;

    updateGame();

    drawBackground();
    drawPipes();
    drawBird();

    if (gameState === "playing") {
        animationId = requestAnimationFrame(gameLoop);
    }
}

// =================================
// BIRD JUMP
// =================================

function flap() {

    if (gameState !== "playing") return;

    bird.velocity = bird.jump;
}

// =================================
// START GAME
// =================================

function startGame() {
secretShown = false;

secretMessage.classList.remove("show");
    cancelAnimationFrame(animationId);

    bird.y = 280;
    bird.velocity = 0;

    pipes = [];
    score = 0;
    frame = 0;

    scoreElement.textContent = 0;

    gameState = "playing";

    overlay.classList.add("hidden");

    flap();

    drawBackground();
    gameLoop();
}

// =================================
// GAME OVER
// =================================


function endGame() {

    if (gameState !== "playing") return;

    gameState = "over";

    let newRecord = false;

    if (score > bestScore) {

        bestScore = score;
        newRecord = true;

        localStorage.setItem("flappyBest", bestScore);

        bestElement.textContent = bestScore;
    }

    overlayTitle.textContent = newRecord
        ? "You're Amazing, Dafinah! 💖"
        : "Aww, Don't Give Up! ❤️";

    if (newRecord) {

        overlayText.textContent =
            `New personal best: ${score}! 
            You did amazing, Dafinah! Keep shining! ✨`;

    } else {

        overlayText.textContent =
            `Your score: ${score} | Best: ${bestScore}. 
            No matter the score, you will always be special. ❤️`;

    }

    startButton.textContent = "PLAY AGAIN ❤️";

    overlay.classList.remove("hidden");
}


// =================================
// USER CONTROLS
// =================================

// Mouse click
canvas.addEventListener("click", flap);

// Keyboard controls
document.addEventListener("keydown", event => {

    if (event.code === "Space") {

        event.preventDefault();

        if (gameState === "playing") {
            flap();
        }
    }

});

// Mobile touch
canvas.addEventListener("touchstart", event => {

    event.preventDefault();
    flap();

}, { passive: false });

// Start button
startButton.addEventListener("click", startGame);

// =================================
// INITIAL SCREEN
// =================================

drawBackground();
drawBird();

continueButton.addEventListener("click", () => {

    secretMessage.classList.remove("show");

    gameState = "playing";

    gameLoop();

});
