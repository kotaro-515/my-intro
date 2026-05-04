// Matter.js modules
const Engine = Matter.Engine,
      Render = Matter.Render,
      Runner = Matter.Runner,
      Bodies = Matter.Bodies,
      Composite = Matter.Composite,
      Events = Matter.Events,
      Body = Matter.Body,
      Vector = Matter.Vector;

// Game container and dimensions
const container = document.getElementById('game-container');
const width = 900;
const height = 700;

// Setup Engine and World
const engine = Engine.create();
const world = engine.world;

// Setup Renderer
const canvas = document.getElementById('game-canvas');
const render = Render.create({
    canvas: canvas,
    engine: engine,
    options: {
        width: width,
        height: height,
        wireframes: false,
        background: 'transparent' // Use CSS background
    }
});

Render.run(render);

// Setup Runner
const runner = Runner.create();
Runner.run(runner, engine);

// Theme Colors
const colors = {
    paddle: '#38bdf8',
    ball: '#f43f5e',
    wall: 'rgba(255,255,255,0.1)',
    blocks: [
        '#3b82f6', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6'
    ]
};

// --- Game Objects ---

// Walls
const wallOptions = { 
    isStatic: true, 
    render: { fillStyle: colors.wall, visible: false },
    restitution: 0.5
};
// Add invisible walls around the playable area (except bottom)
const leftWall = Bodies.rectangle(-25, height / 2, 50, height * 2, wallOptions);
const rightWall = Bodies.rectangle(width + 25, height / 2, 50, height * 2, wallOptions);
const ceiling = Bodies.rectangle(width / 2, -25, width * 2, 50, wallOptions);
// We add a 'ground' way below to catch the ball when it falls out
const ground = Bodies.rectangle(width / 2, height + 200, width * 2, 100, { isStatic: true, label: 'ground' });

Composite.add(world, [leftWall, rightWall, ceiling, ground]);

// Paddle
const paddleWidth = 160;
const paddleHeight = 24;
const paddle = Bodies.rectangle(width / 2, height - 60, paddleWidth, paddleHeight, {
    isStatic: true,
    chamfer: { radius: 12 }, // rounded corners
    render: { fillStyle: colors.paddle },
    label: 'paddle'
});
Composite.add(world, paddle);

// Blocks
let totalBlocks = 0;
function createBlocks() {
    const rows = 6;
    const cols = 10;
    const blockW = 70;
    const blockH = 28;
    const padding = 12;
    const startX = (width - (cols * (blockW + padding))) / 2 + blockW / 2;
    const startY = 120;

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            // Randomly skip some blocks for a chaotic pattern
            if (Math.random() < 0.15) continue;
            
            const x = startX + c * (blockW + padding);
            const y = startY + r * (blockH + padding);
            
            // Random color from palette
            const color = colors.blocks[Math.floor(Math.random() * colors.blocks.length)];
            
            const block = Bodies.rectangle(x, y, blockW, blockH, {
                isStatic: true,
                chamfer: { radius: 6 },
                label: 'block',
                render: { fillStyle: color, strokeStyle: 'rgba(255,255,255,0.3)', lineWidth: 1 }
            });
            Composite.add(world, block);
            totalBlocks++;
        }
    }
}

// Bumper (Pinball element)
function createBumpers() {
    const bumperOptions = {
        isStatic: true,
        restitution: 1.5, // Super bouncy
        label: 'bumper',
        render: { fillStyle: '#fbbf24', strokeStyle: '#fff', lineWidth: 2 }
    };
    
    const bumper1 = Bodies.circle(width * 0.2, height * 0.5, 30, bumperOptions);
    const bumper2 = Bodies.circle(width * 0.8, height * 0.5, 30, bumperOptions);
    Composite.add(world, [bumper1, bumper2]);
}

// Ball
let ball;
function spawnBall() {
    ball = Bodies.circle(width / 2, height - 100, 12, {
        restitution: 1.0, // perfectly bouncy
        friction: 0.001,
        frictionAir: 0.001,
        density: 0.005,
        label: 'ball',
        render: { 
            fillStyle: '#fff',
            strokeStyle: colors.ball,
            lineWidth: 4
        }
    });
    Composite.add(world, ball);
    
    // Initial gentle push upwards
    Body.setVelocity(ball, { x: (Math.random() - 0.5) * 5, y: -8 });
}

// --- Game Logic ---

let score = 0;
let isGameOver = false;
let gravityTimer = null;
const scoreEl = document.getElementById('score');
const overlay = document.getElementById('overlay');
const finalScoreEl = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');
const overlayTitle = document.getElementById('overlay-title');
const gravityIndicator = document.getElementById('gravity-indicator');

// Mouse interaction for paddle
canvas.addEventListener('mousemove', (e) => {
    if (isGameOver) return;
    
    const rect = canvas.getBoundingClientRect();
    // Calculate scale ratio in case canvas is resized by CSS
    const scaleX = canvas.width / rect.width;
    const mouseX = (e.clientX - rect.left) * scaleX;
    
    // Constrain paddle to screen
    const pX = Math.max(paddleWidth / 2 + 10, Math.min(width - paddleWidth / 2 - 10, mouseX));
    
    Body.setPosition(paddle, { x: pX, y: paddle.position.y });
});

// Collision Events
Events.on(engine, 'collisionStart', (event) => {
    const pairs = event.pairs;
    
    for (let i = 0; i < pairs.length; i++) {
        const bodyA = pairs[i].bodyA;
        const bodyB = pairs[i].bodyB;
        
        // Block collision
        if (bodyA.label === 'block' && bodyB.label === 'ball') {
            breakBlock(bodyA);
        } else if (bodyB.label === 'block' && bodyA.label === 'ball') {
            breakBlock(bodyB);
        }
        
        // Bumper collision (visual effect)
        if (bodyA.label === 'bumper' || bodyB.label === 'bumper') {
            const bumper = bodyA.label === 'bumper' ? bodyA : bodyB;
            bumper.render.fillStyle = '#fff';
            setTimeout(() => { bumper.render.fillStyle = '#fbbf24'; }, 100);
            
            // Add a little extra chaotic force to the ball
            Body.applyForce(ball, ball.position, { 
                x: (Math.random() - 0.5) * 0.05, 
                y: (Math.random() - 0.5) * 0.05 
            });
        }
    }
});

function breakBlock(block) {
    Composite.remove(world, block);
    score += 10;
    scoreEl.textContent = score;
    totalBlocks--;
    
    if (totalBlocks <= 0) {
        gameOver(true);
    }
}

// Game Loop / Update Event
Events.on(engine, 'beforeUpdate', () => {
    if (isGameOver || !ball) return;
    
    // Check if ball fell out of bounds (bottom)
    // We only penalize if it falls past the paddle
    if (ball.position.y > height + 20) {
        gameOver(false);
    }
    
    // Check if ball somehow flew out the top/sides heavily due to chaotic gravity
    if (ball.position.y < -100 || ball.position.x < -100 || ball.position.x > width + 100) {
        // Bring it back to center
        Body.setPosition(ball, { x: width/2, y: height/2 });
        Body.setVelocity(ball, { x: 0, y: 0 });
    }
    
    // Speed limits
    const speed = Vector.magnitude(ball.velocity);
    const minSpeed = 3;
    const maxSpeed = 16;
    
    if (speed < minSpeed) {
        // Give it a tiny nudge if it gets stuck
        const nudgeX = (Math.random() - 0.5) * 0.005;
        const nudgeY = (Math.random() - 0.5) * 0.005;
        Body.applyForce(ball, ball.position, { x: nudgeX, y: nudgeY });
    } else if (speed > maxSpeed) {
        // Cap max speed
        Body.setVelocity(ball, Vector.mult(Vector.normalise(ball.velocity), maxSpeed));
    }
});

// --- Chaotic Gravity Mechanics ---

const arrows = {
    up: '⬆️ UP',
    down: '⬇️ DOWN',
    left: '⬅️ LEFT',
    right: '➡️ RIGHT',
    zero: '⏺️ ZERO',
    diagonal_up_right: '↗️ UP-R',
    diagonal_up_left: '↖️ UP-L',
    diagonal_down_right: '↘️ DN-R',
    diagonal_down_left: '↙️ DN-L'
};

function changeGravity() {
    if (isGameOver) return;
    
    // Random gravity between -1.2 and 1.2
    const maxG = 1.2;
    const gx = (Math.random() * 2 - 1) * maxG; 
    let gy = (Math.random() * 2 - 1) * maxG;
    
    // Reduce chance of strong upward gravity so the game is playable
    if (gy < -0.3) gy *= 0.5;
    
    engine.world.gravity.x = gx;
    engine.world.gravity.y = gy;
    
    // Determine direction for indicator
    let direction = '';
    const threshold = 0.3;
    
    if (Math.abs(gx) < threshold && Math.abs(gy) < threshold) direction = arrows.zero;
    else if (gx > threshold && gy > threshold) direction = arrows.diagonal_down_right;
    else if (gx < -threshold && gy > threshold) direction = arrows.diagonal_down_left;
    else if (gx > threshold && gy < -threshold) direction = arrows.diagonal_up_right;
    else if (gx < -threshold && gy < -threshold) direction = arrows.diagonal_up_left;
    else if (Math.abs(gx) > Math.abs(gy)) {
        direction = gx > 0 ? arrows.right : arrows.left;
    } else {
        direction = gy > 0 ? arrows.down : arrows.up;
    }
    
    gravityIndicator.textContent = `GRAVITY: ${direction}`;
    
    // Visual chaotic effect
    const boxEl = document.querySelector('.gravity-box');
    boxEl.style.transform = 'scale(1.1)';
    boxEl.style.borderColor = colors.paddle;
    
    const randomHue = Math.floor(Math.random() * 360);
    container.style.boxShadow = `0 25px 50px -12px rgba(0,0,0,0.5), 0 0 50px hsla(${randomHue}, 100%, 50%, 0.3)`;
    
    setTimeout(() => {
        boxEl.style.transform = 'scale(1)';
        boxEl.style.borderColor = 'var(--glass-border)';
    }, 200);
}

// --- Game State Management ---

function startGame() {
    // Reset state
    isGameOver = false;
    score = 0;
    totalBlocks = 0;
    scoreEl.textContent = score;
    overlay.classList.add('hidden');
    container.style.boxShadow = '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 40px rgba(56, 189, 248, 0.2)';
    
    // Reset gravity
    engine.world.gravity.x = 0;
    engine.world.gravity.y = 1;
    gravityIndicator.textContent = `GRAVITY: ⬇️ DOWN`;
    
    // Clear world
    Composite.clear(world);
    Engine.clear(engine);
    
    // Add base elements
    Composite.add(world, [leftWall, rightWall, ceiling, ground, paddle]);
    
    createBlocks();
    createBumpers();
    spawnBall();
    
    // Start gravity timer
    if (gravityTimer) clearInterval(gravityTimer);
    gravityTimer = setInterval(changeGravity, 3000); // Change every 3 seconds
}

function gameOver(isWin) {
    isGameOver = true;
    if (gravityTimer) clearInterval(gravityTimer);
    
    overlayTitle.textContent = isWin ? 'Stage Cleared!' : 'Game Over';
    overlayTitle.style.background = isWin ? 'linear-gradient(135deg, #10b981, #3b82f6)' : 'linear-gradient(135deg, #f43f5e, #fb923c)';
    overlayTitle.style.webkitBackgroundClip = 'text';
    
    finalScoreEl.textContent = score;
    overlay.classList.remove('hidden');
}

restartBtn.addEventListener('click', startGame);

// Initialize
startGame();
