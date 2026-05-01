const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const menu = document.getElementById("menu");
const gameUI = document.getElementById("game-ui");
const gameOverScreen = document.getElementById("game-over");
const winnerText = document.getElementById("winner-text");
const playerScoreEl = document.getElementById("player-score");
const aiScoreEl = document.getElementById("ai-score");

const WINNING_SCORE = 5;

let animationId;
let isGameRunning = false;

// Difficulty configurations
const difficultySettings = {
    easy: { speed: 2.5 },
    medium: { speed: 5 },
    hard: { speed: 8 }
};

let currentDifficulty = 'medium';

// Constants
const PADDLE_WIDTH = 12;
const PADDLE_HEIGHT = 100;
const PADDLE_SPEED = 7;
const BALL_SIZE = 10;
const INITIAL_BALL_SPEED = 6;

// Game Entities
let player = {
    x: 10,
    y: canvas.height / 2 - PADDLE_HEIGHT / 2,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    color: "#00ffcc",
    score: 0
};

let ai = {
    x: canvas.width - PADDLE_WIDTH - 10,
    y: canvas.height / 2 - PADDLE_HEIGHT / 2,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    color: "#ff0055",
    score: 0,
    speed: 5
};

let ball = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    size: BALL_SIZE,
    speed: INITIAL_BALL_SPEED,
    dx: INITIAL_BALL_SPEED,
    dy: INITIAL_BALL_SPEED,
    color: "#fff"
};

// Input handling
let upPressed = false;
let downPressed = false;

document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") upPressed = true;
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") downPressed = true;
});

document.addEventListener("keyup", (e) => {
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") upPressed = false;
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") downPressed = false;
});

canvas.addEventListener("mousemove", (e) => {
    let rect = canvas.getBoundingClientRect();
    let mouseY = e.clientY - rect.top;
    
    player.y = mouseY - player.height / 2;
    
    if (player.y < 0) player.y = 0;
    if (player.y > canvas.height - player.height) player.y = canvas.height - player.height;
});

// Drawing helpers
function drawRect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
}

function drawCircle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2, false);
    ctx.closePath();
    ctx.fill();
}

function drawNet() {
    for (let i = 0; i <= canvas.height; i += 20) {
        drawRect(canvas.width / 2 - 2, i, 4, 10, "#555");
    }
}

// Game Logic
function resetBall() {
    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;
    
    // Send ball to the player who just scored, or random if starting
    ball.dx = (Math.random() > 0.5 ? 1 : -1) * INITIAL_BALL_SPEED;
    ball.dy = (Math.random() > 0.5 ? 1 : -1) * INITIAL_BALL_SPEED;
    ball.speed = INITIAL_BALL_SPEED;
    
    player.y = canvas.height / 2 - PADDLE_HEIGHT / 2;
    ai.y = canvas.height / 2 - PADDLE_HEIGHT / 2;
}

function update() {
    // Player movement
    if (upPressed && player.y > 0) {
        player.y -= PADDLE_SPEED;
    } else if (downPressed && player.y < canvas.height - player.height) {
        player.y += PADDLE_SPEED;
    }

    // AI movement
    let aiTargetY = ball.y - ai.height / 2;
    // Add some "reaction delay" or imperfect tracking for lower difficulties if needed
    // Simple approach: limit speed
    if (ai.y < aiTargetY) {
        ai.y += ai.speed;
    } else if (ai.y > aiTargetY) {
        ai.y -= ai.speed;
    }

    // Constrain AI
    if (ai.y < 0) ai.y = 0;
    if (ai.y > canvas.height - ai.height) ai.y = canvas.height - ai.height;

    // Ball movement
    ball.x += ball.dx;
    ball.y += ball.dy;

    // Wall collision (top/bottom)
    if (ball.y - ball.size < 0 || ball.y + ball.size > canvas.height) {
        ball.dy = -ball.dy;
        // Fix sticking issue
        if (ball.y - ball.size < 0) ball.y = ball.size;
        if (ball.y + ball.size > canvas.height) ball.y = canvas.height - ball.size;
    }

    // Determine target paddle for collision
    let paddle = (ball.x < canvas.width / 2) ? player : ai;

    // Paddle collision
    if (collision(ball, paddle)) {
        // Find where ball hit the paddle
        let collidePoint = ball.y - (paddle.y + paddle.height / 2);
        
        // Normalize value between -1 and 1
        collidePoint = collidePoint / (paddle.height / 2);
        
        // Calculate bounce angle (max 45 degrees)
        let angleRad = collidePoint * (Math.PI / 4);
        
        // Direction based on which paddle hit
        let direction = (ball.x < canvas.width / 2) ? 1 : -1;
        
        ball.dx = direction * ball.speed * Math.cos(angleRad);
        ball.dy = ball.speed * Math.sin(angleRad);
        
        // Speed up the ball slightly every hit
        ball.speed += 0.5;
    }

    // Scoring
    if (ball.x - ball.size < 0) {
        ai.score++;
        updateScoreboard();
        checkWin();
        if(isGameRunning) resetBall();
    } else if (ball.x + ball.size > canvas.width) {
        player.score++;
        updateScoreboard();
        checkWin();
        if(isGameRunning) resetBall();
    }
}

function collision(b, p) {
    return b.x + b.size > p.x && 
           b.x - b.size < p.x + p.width && 
           b.y + b.size > p.y && 
           b.y - b.size < p.y + p.height;
}

function updateScoreboard() {
    playerScoreEl.innerText = player.score;
    aiScoreEl.innerText = ai.score;
}

function checkWin() {
    if (player.score >= WINNING_SCORE || ai.score >= WINNING_SCORE) {
        isGameRunning = false;
        gameUI.classList.add("hidden");
        gameOverScreen.classList.remove("hidden");
        
        if (player.score >= WINNING_SCORE) {
            winnerText.innerText = "You Win!";
            winnerText.style.color = "#00ffcc";
        } else {
            winnerText.innerText = "AI Wins!";
            winnerText.style.color = "#ff0055";
        }
    }
}

function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    drawNet();
    drawRect(player.x, player.y, player.width, player.height, player.color);
    drawRect(ai.x, ai.y, ai.width, ai.height, ai.color);
    drawCircle(ball.x, ball.y, ball.size, ball.color);
}

function loop() {
    if (!isGameRunning) return;
    update();
    draw();
    animationId = requestAnimationFrame(loop);
}

// UI Actions
window.startGame = function(difficulty) {
    currentDifficulty = difficulty;
    ai.speed = difficultySettings[difficulty].speed;
    
    player.score = 0;
    ai.score = 0;
    updateScoreboard();
    resetBall();
    
    menu.classList.add("hidden");
    gameOverScreen.classList.add("hidden");
    gameUI.classList.remove("hidden");
    
    isGameRunning = true;
    loop();
};

window.showMenu = function() {
    gameOverScreen.classList.add("hidden");
    menu.classList.remove("hidden");
};
