// Characters Data
const CHARACTERS = [
    { id: 'ryusei', name: 'リュウセイ', color: '#ff4d4d', type: 'shotokan' },
    { id: 'kenta', name: 'ケンタ', color: '#ff9900', type: 'shotokan' },
    { id: 'chunmei', name: 'チュンメイ', color: '#33ccff', type: 'fast' },
    { id: 'guileton', name: 'ガイルトン', color: '#33cc33', type: 'charger' },
    { id: 'zangitch', name: 'ザンギッチ', color: '#cc0000', type: 'grappler' },
    { id: 'dhalshin', name: 'ダルシン', color: '#cccc00', type: 'zoner' }
];

// App State
const state = {
    mode: null, // 'cpu' or 'online'
    cpuLevel: 5,
    peer: null,
    conn: null,
    isHost: true,
    roomId: null,
    p1Char: null,
    p2Char: null,
    p1Ready: false,
    p2Ready: false,
    gameStarted: false,
};

// DOM Elements
const screens = document.querySelectorAll('.screen');
const startBtn = document.getElementById('start-btn');
const cpuModeBtn = document.getElementById('cpu-mode-btn');
const onlineModeBtn = document.getElementById('online-mode-btn');
const cpuLevelInput = document.getElementById('cpu-level');
const cpuLevelNextBtn = document.getElementById('cpu-level-next-btn');
const createRoomBtn = document.getElementById('create-room-btn');
const joinRoomBtn = document.getElementById('join-room-btn');
const createdRoomId = document.getElementById('created-room-id');
const joinRoomIdInput = document.getElementById('join-room-id');
const joinRoomSubmitBtn = document.getElementById('join-room-submit-btn');
const joinError = document.getElementById('join-error');
const charGrid = document.getElementById('char-grid');
const p1Name = document.querySelector('.p1-name');
const p2Name = document.querySelector('.p2-name');
const p1Portrait = document.querySelector('.p1-portrait');
const p2Portrait = document.querySelector('.p2-portrait');
const charSelectDoneBtn = document.getElementById('char-select-done-btn');
const p1ReadyBtn = document.getElementById('p1-ready-btn');
const p2ReadyStatus = document.getElementById('p2-ready-status');
const startMatchInstruction = document.getElementById('start-match-instruction');
const p2SelectTitle = document.getElementById('p2-select-title');
const p2ReadyTitle = document.getElementById('p2-ready-title');
const gameP1Name = document.getElementById('game-p1-name');
const gameP2Name = document.getElementById('game-p2-name');

// Navigation Helper
function showScreen(screenId) {
    screens.forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

// Initialization
function init() {
    // Generate Character Grid
    CHARACTERS.forEach(char => {
        const div = document.createElement('div');
        div.className = 'char-option';
        div.style.background = char.color;
        div.dataset.id = char.id;
        div.innerText = char.name.charAt(0);
        div.addEventListener('click', () => selectCharacter(char.id));
        charGrid.appendChild(div);
    });

    // Event Listeners
    startBtn.addEventListener('click', () => showScreen('mode-select-screen'));
    
    cpuModeBtn.addEventListener('click', () => {
        state.mode = 'cpu';
        state.isHost = true;
        p2SelectTitle.innerText = 'CPU';
        p2ReadyTitle.innerText = 'CPU';
        showScreen('cpu-level-screen');
    });

    onlineModeBtn.addEventListener('click', () => {
        state.mode = 'online';
        p2SelectTitle.innerText = 'OPPONENT';
        p2ReadyTitle.innerText = 'OPPONENT';
        showScreen('online-mode-select-screen');
    });

    cpuLevelNextBtn.addEventListener('click', () => {
        state.cpuLevel = parseInt(cpuLevelInput.value);
        showScreen('char-select-screen');
    });

    createRoomBtn.addEventListener('click', () => {
        state.isHost = true;
        setupPeerJS(true);
        showScreen('room-create-screen');
    });

    joinRoomBtn.addEventListener('click', () => {
        state.isHost = false;
        showScreen('room-join-screen');
    });

    joinRoomSubmitBtn.addEventListener('click', () => {
        const id = joinRoomIdInput.value;
        if (id.length === 6) {
            setupPeerJS(false, id);
            joinError.innerText = '接続中...';
        } else {
            joinError.innerText = '6桁のIDを入力してください';
        }
    });

    charSelectDoneBtn.addEventListener('click', () => {
        if (state.mode === 'online') {
            sendData({ type: 'CHAR_READY', char: state.p1Char.id });
            showScreen('ready-screen');
        } else {
            // CPU automatically selects a random char
            const randomChar = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
            state.p2Char = randomChar;
            state.p2Ready = true;
            state.p1Ready = true; // Skip ready screen for CPU
            // Go straight to game screen for CPU match
            showScreen('game-screen');
            gameP1Name.innerText = state.p1Char.name;
            gameP2Name.innerText = state.p2Char.name;
            
            // Show FIGHT and wait for click
            const matchMsg = document.getElementById('match-message');
            matchMsg.innerText = "FIGHT!";
            matchMsg.classList.remove('hidden');
            
            const clickToStart = () => {
                matchMsg.classList.add('hidden');
                document.getElementById('game-screen').removeEventListener('click', clickToStart);
                startMatch();
            };
            document.getElementById('game-screen').addEventListener('click', clickToStart);
        }
    });

    p1ReadyBtn.addEventListener('click', () => {
        state.p1Ready = true;
        p1ReadyBtn.innerText = '準備完了';
        p1ReadyBtn.classList.add('ready');
        if (state.mode === 'online') {
            sendData({ type: 'READY_UP' });
        }
        checkStartMatch();
    });

    // Global Key Listener for Space to start match
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && state.p1Ready && state.p2Ready && !state.gameStarted) {
            startMatch();
        }
    });
}

function selectCharacter(id) {
    const char = CHARACTERS.find(c => c.id === id);
    state.p1Char = char;
    
    // Update UI
    document.querySelectorAll('.char-option').forEach(el => el.classList.remove('p1-selected'));
    document.querySelector(`.char-option[data-id="${id}"]`).classList.add('p1-selected');
    
    p1Name.innerText = char.name;
    p1Portrait.style.background = char.color;
    p1Portrait.innerText = char.name.charAt(0);
    
    charSelectDoneBtn.disabled = false;

    if (state.mode === 'online') {
        sendData({ type: 'CHAR_SELECT', char: id });
    }
}

function updateP2SelectDisplay() {
    if (!state.p2Char) return;
    document.querySelectorAll('.char-option').forEach(el => el.classList.remove('p2-selected'));
    const option = document.querySelector(`.char-option[data-id="${state.p2Char.id}"]`);
    if(option) option.classList.add('p2-selected');
    
    p2Name.innerText = state.p2Char.name;
    p2Portrait.style.background = state.p2Char.color;
    p2Portrait.innerText = state.p2Char.name.charAt(0);
}

function checkStartMatch() {
    if (state.p1Ready && state.p2Ready) {
        startMatchInstruction.classList.remove('hidden');
    }
}

// ==========================================
// PEER JS NETWORKING
// ==========================================
const PEER_PREFIX = 'sf-clone-game-';

function setupPeerJS(isHost, targetId = null) {
    // Generate 6 digit ID if host
    let id = isHost ? Math.floor(100000 + Math.random() * 900000).toString() : null;
    state.roomId = id;
    
    const peerId = isHost ? PEER_PREFIX + id : null;
    
    state.peer = new Peer(peerId, { debug: 2 });
    
    state.peer.on('open', (pid) => {
        console.log('My peer ID is: ' + pid);
        if (isHost) {
            createdRoomId.innerText = state.roomId;
        } else {
            // Guest connecting to host
            connectToPeer(PEER_PREFIX + targetId);
        }
    });

    if (isHost) {
        state.peer.on('connection', (c) => {
            if (state.conn) return; // Allow only 1 connection
            state.conn = c;
            setupConnection();
            showScreen('char-select-screen');
        });
    }

    state.peer.on('error', (err) => {
        console.error(err);
        if (!isHost) joinError.innerText = '接続に失敗しました。IDを確認してください。';
    });
}

function connectToPeer(id) {
    state.conn = state.peer.connect(id);
    state.conn.on('open', () => {
        setupConnection();
        showScreen('char-select-screen');
    });
}

function setupConnection() {
    state.conn.on('data', (data) => {
        handlePeerData(data);
    });
    state.conn.on('close', () => {
        alert('通信が切断されました');
        location.reload();
    });
}

function sendData(data) {
    if (state.conn && state.conn.open) {
        state.conn.send(data);
    }
}

function handlePeerData(data) {
    switch (data.type) {
        case 'CHAR_SELECT':
            state.p2Char = CHARACTERS.find(c => c.id === data.char);
            updateP2SelectDisplay();
            break;
        case 'CHAR_READY':
            state.p2Char = CHARACTERS.find(c => c.id === data.char);
            updateP2SelectDisplay();
            // Fall through to ready logic but don't set ready yet, wait for READY_UP
            break;
        case 'READY_UP':
            state.p2Ready = true;
            p2ReadyStatus.innerText = '準備完了';
            p2ReadyStatus.classList.add('ready');
            checkStartMatch();
            break;
        case 'START_MATCH':
            if (!state.gameStarted) startMatch(true); // From peer
            break;
        case 'GAME_STATE':
            // Guest receiving state from Host
            if (!state.isHost) {
                syncGameState(data.state);
            }
            break;
        case 'PLAYER_INPUT':
            // Host receiving input from Guest
            if (state.isHost && game) {
                game.p2.keys = data.keys;
            }
            break;
    }
}

// ==========================================
// GAME ENGINE
// ==========================================

function startMatch(fromPeer = false) {
        if (state.gameStarted) return;
        
        if (state.mode === 'online' && !fromPeer) {
            sendData({ type: 'START_MATCH' });
            const matchMsg = document.getElementById('match-message');
            matchMsg.innerText = "FIGHT!";
            matchMsg.classList.remove('hidden');
            setTimeout(() => matchMsg.classList.add('hidden'), 1500);
        } else if (state.mode === 'online') {
            const matchMsg = document.getElementById('match-message');
            matchMsg.innerText = "FIGHT!";
            matchMsg.classList.remove('hidden');
            setTimeout(() => matchMsg.classList.add('hidden'), 1500);
        }
        
        state.gameStarted = true;
        showScreen('game-screen');
        gameP1Name.innerText = state.p1Char.name;
        gameP2Name.innerText = state.p2Char.name;
        
        initGame();
    }

let game = null;

function initGame() {
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    
    // Key State Tracking
    const keys = {
        a: false, w: false, s: false, d: false, 
        Enter: false, Shift: false
    };

    window.addEventListener('keydown', (e) => {
        if(keys.hasOwnProperty(e.key === ' ' ? 'Space' : e.key) || ['a','w','s','d','Enter','Shift'].includes(e.key)) {
            // Handle Shift which is sometimes sent as ShiftLeft
            if (e.key === 'Shift') keys['Shift'] = true;
            else if (['a','w','s','d','Enter'].includes(e.key)) keys[e.key] = true;
        }
    });

    window.addEventListener('keyup', (e) => {
        if (e.key === 'Shift') keys['Shift'] = false;
        else if (['a','w','s','d','Enter'].includes(e.key)) keys[e.key] = false;
    });

    class Fighter {
        constructor(x, y, color, isP1) {
            this.x = x;
            this.y = y;
            this.width = 60;
            this.height = 120;
            this.color = color;
            this.isP1 = isP1;
            this.hp = 50;
            
            // Physics
            this.vx = 0;
            this.vy = 0;
            this.gravity = 0.8;
            this.jumpForce = -15;
            this.speed = 5;
            
            // State
            this.isGrounded = false;
            this.isCrouching = false;
            this.isGuarding = false;
            this.isAttacking = false;
            this.attackCooldown = 0;
            this.hitStun = 0;
            
            // Input keys mapping (for host authority)
            this.keys = { ...keys };
        }

        update(dt) {
            if (this.hitStun > 0) {
                this.hitStun--;
                this.isAttacking = false;
            }

            if (this.attackCooldown > 0) {
                this.attackCooldown--;
            }

            // Apply gravity
            this.vy += this.gravity;
            this.y += this.vy;

            // Floor collision
            if (this.y + this.height >= 400) {
                this.y = 400 - this.height;
                this.vy = 0;
                this.isGrounded = true;
            } else {
                this.isGrounded = false;
            }

            if (this.hitStun > 0) return; // Can't act while in hitstun

            // Handle Inputs
            this.isCrouching = this.keys['s'] && this.isGrounded;
            this.isGuarding = this.keys['Shift'];

            if (this.isCrouching) {
                this.height = 80;
                this.y = 400 - this.height; // Snap to ground
                this.vx = 0;
            } else {
                this.height = 120;
                if (this.isGrounded && this.y + this.height > 400) {
                     this.y = 400 - this.height;
                }
                
                // Movement
                if (!this.isGuarding && !this.isAttacking) {
                    if (this.keys['d']) this.vx = this.speed;
                    else if (this.keys['a']) this.vx = -this.speed;
                    else this.vx = 0;
                    
                    // Jump
                    if (this.keys['w'] && this.isGrounded) {
                        this.vy = this.jumpForce;
                        this.isGrounded = false;
                    }
                } else {
                    this.vx = 0;
                }
            }

            this.x += this.vx;

            // Boundaries
            if (this.x < 0) this.x = 0;
            if (this.x + this.width > 800) this.x = 800 - this.width;

            // Attacks
            if (this.keys['Enter'] && !this.isAttacking && this.attackCooldown === 0) {
                this.performAttack();
            }

            if (this.isAttacking) {
                this.attackFrames--;
                if (this.attackFrames <= 0) {
                    this.isAttacking = false;
                    this.attackCooldown = 20; // Cooldown after attack
                }
            }
        }

        performAttack() {
            this.isAttacking = true;
            this.attackFrames = 15; // Active frames
            
            // Determine attack type based on direction keys
            let type = 'neutral';
            if (this.keys['w']) type = 'up';
            else if (this.keys['s']) type = 'low';
            else if (this.keys['d']) type = 'forward';
            else if (this.keys['a']) type = 'back'; // Maps to projectile
            
            this.currentAttack = {
                type: type,
                hit: false
            };
            
            if (type === 'back') {
                // Spawn projectile
                game.projectiles.push({
                    x: this.isP1 ? this.x + this.width : this.x - 40,
                    y: this.y + 20,
                    vx: this.isP1 ? 10 : -10,
                    width: 40,
                    height: 20,
                    color: this.color,
                    owner: this.isP1 ? 'p1' : 'p2',
                    active: true
                });
                this.isAttacking = false; // Projectile cast time over
                this.attackCooldown = 30;
            }
        }

        draw(ctx) {
            // Draw character
            ctx.fillStyle = this.hitStun > 0 && Math.floor(Date.now() / 50) % 2 === 0 ? 'white' : this.color;
            ctx.fillRect(this.x, this.y, this.width, this.height);
            
            // Guard visual
            if (this.isGuarding) {
                ctx.strokeStyle = '#06d6a0';
                ctx.lineWidth = 4;
                ctx.strokeRect(this.x - 5, this.y - 5, this.width + 10, this.height + 10);
            }
            
            // Attack hitbox visual (melee)
            if (this.isAttacking && this.currentAttack.type !== 'back') {
                ctx.fillStyle = 'white';
                let hx, hy, hw, hh;
                
                if (this.currentAttack.type === 'forward' || this.currentAttack.type === 'neutral') {
                    hw = 60; hh = 20;
                    hx = this.isP1 ? this.x + this.width : this.x - hw;
                    hy = this.y + 30;
                } else if (this.currentAttack.type === 'up') {
                    hw = 30; hh = 60;
                    hx = this.isP1 ? this.x + 20 : this.x + 10;
                    hy = this.y - hh;
                } else if (this.currentAttack.type === 'low') {
                    hw = 60; hh = 20;
                    hx = this.isP1 ? this.x + this.width : this.x - hw;
                    hy = this.y + this.height - 20;
                }
                
                ctx.fillRect(hx, hy, hw, hh);
            }
        }

        getHitbox() {
            if (!this.isAttacking || this.currentAttack.type === 'back' || this.currentAttack.hit) return null;
            let hx, hy, hw, hh;
            if (this.currentAttack.type === 'forward' || this.currentAttack.type === 'neutral') {
                hw = 60; hh = 20; hx = this.isP1 ? this.x + this.width : this.x - hw; hy = this.y + 30;
            } else if (this.currentAttack.type === 'up') {
                hw = 30; hh = 60; hx = this.isP1 ? this.x + 20 : this.x + 10; hy = this.y - hh;
            } else if (this.currentAttack.type === 'low') {
                hw = 60; hh = 20; hx = this.isP1 ? this.x + this.width : this.x - hw; hy = this.y + this.height - 20;
            }
            return { x: hx, y: hy, width: hw, height: hh };
        }

        takeDamage(amount, type) {
            if (this.isGuarding && type !== 'low') { // Simple block logic
                // Blocked
                return;
            }
            this.hp -= amount;
            this.hitStun = 20;
            if (this.hp < 0) this.hp = 0;
            
            // Knockback
            this.vx = this.isP1 ? -5 : 5;
            this.vy = -5;
            this.isGrounded = false;
            
            updateUI();
        }
    }

    game = {
        p1: new Fighter(100, 280, state.p1Char.color, true),
        p2: new Fighter(640, 280, state.p2Char.color, false),
        projectiles: [],
        running: true,
        matchOver: false,
        timer: 99,
        lastTime: Date.now()
    };

    // AI Logic for CPU mode
    function updateAI() {
        if (state.mode !== 'cpu' || game.matchOver) return;
        
        let cpuKeys = { a: false, w: false, s: false, d: false, Enter: false, Shift: false };
        const p1 = game.p1;
        const cpu = game.p2;
        
        const dist = cpu.x - (p1.x + p1.width);
        
        // Very basic AI based on level
        const level = state.cpuLevel;
        const chance = Math.random();
        
        if (cpu.hitStun > 0) return; // Do nothing if hit
        
        if (dist > 150) {
            cpuKeys.a = true; // Move towards P1
            if (chance < 0.05 * level) cpuKeys.Enter = true; // Random projectile
        } else if (dist < 80) {
            if (p1.isAttacking && chance < 0.1 * level) {
                cpuKeys.Shift = true; // Block
            } else if (chance < 0.08 * level) {
                cpuKeys.Enter = true; // Attack
                if (chance < 0.03 * level) cpuKeys.w = true; // Up attack
            } else {
                cpuKeys.d = true; // Retreat
            }
        } else {
            cpuKeys.a = true;
            if (chance < 0.05 * level) {
                cpuKeys.Enter = true;
                cpuKeys.d = true; // Forward attack
            }
        }
        
        game.p2.keys = cpuKeys;
    }

    function checkCollisions() {
        // Melee P1 -> P2
        let p1Hitbox = game.p1.getHitbox();
        if (p1Hitbox && checkRectCollision(p1Hitbox, game.p2)) {
            game.p2.takeDamage(5, game.p1.currentAttack.type);
            game.p1.currentAttack.hit = true;
        }

        // Melee P2 -> P1
        let p2Hitbox = game.p2.getHitbox();
        if (p2Hitbox && checkRectCollision(p2Hitbox, game.p1)) {
            game.p1.takeDamage(5, game.p2.currentAttack.type);
            game.p2.currentAttack.hit = true;
        }

        // Projectiles
        game.projectiles.forEach(p => {
            if (!p.active) return;
            let target = p.owner === 'p1' ? game.p2 : game.p1;
            if (checkRectCollision(p, target)) {
                target.takeDamage(5, 'projectile');
                p.active = false;
            }
        });
    }

    function checkRectCollision(r1, r2) {
        return r1.x < r2.x + r2.width &&
               r1.x + r1.width > r2.x &&
               r1.y < r2.y + r2.height &&
               r1.y + r1.height > r2.y;
    }

    function updateUI() {
        document.getElementById('p1-hp-fill').style.width = `${(game.p1.hp / 50) * 100}%`;
        document.getElementById('p2-hp-fill').style.width = `${(game.p2.hp / 50) * 100}%`;
        
        if (game.p1.hp <= 0 || game.p2.hp <= 0) {
            endMatch();
        }
    }

    function endMatch() {
        game.matchOver = true;
        const msg = document.getElementById('match-message');
        if (game.p1.hp <= 0 && game.p2.hp <= 0) msg.innerText = "DRAW";
        else if (game.p1.hp <= 0) msg.innerText = state.isHost ? "YOU LOSE" : "YOU WIN";
        else msg.innerText = state.isHost ? "YOU WIN" : "YOU LOSE";
        
        if (state.mode === 'cpu') {
            msg.innerText = game.p1.hp <= 0 ? "YOU LOSE" : "YOU WIN";
        }
        
        msg.classList.remove('hidden');
    }

    const matchMessage = document.getElementById('match-message');
    // For CPU we already handle the click to hide, for online we handle it in startMatch


    // Main Game Loop
    function loop() {
        if (!game.running) return;
        requestAnimationFrame(loop);

        // Host handles logic, Guest only sends inputs and receives state
        if (state.isHost) {
            // Update inputs
            game.p1.keys = { ...keys };
            
            if (state.mode === 'cpu') {
                updateAI();
            }
            
            // Physics & Logic
            if (!game.matchOver) {
                game.p1.update();
                game.p2.update();
                
                // Update Projectiles
                game.projectiles.forEach(p => {
                    if (p.active) p.x += p.vx;
                    if (p.x < -100 || p.x > 900) p.active = false;
                });
                
                checkCollisions();
                
                // Timer
                let now = Date.now();
                if (now - game.lastTime > 1000 && game.timer > 0) {
                    game.timer--;
                    document.getElementById('game-timer').innerText = game.timer;
                    game.lastTime = now;
                    if (game.timer <= 0) endMatch();
                }
            }

            // Broadcast state to Guest
            if (state.mode === 'online') {
                sendData({
                    type: 'GAME_STATE',
                    state: {
                        p1: { x: game.p1.x, y: game.p1.y, hp: game.p1.hp, isGuarding: game.p1.isGuarding, isAttacking: game.p1.isAttacking, currentAttack: game.p1.currentAttack, hitStun: game.p1.hitStun },
                        p2: { x: game.p2.x, y: game.p2.y, hp: game.p2.hp, isGuarding: game.p2.isGuarding, isAttacking: game.p2.isAttacking, currentAttack: game.p2.currentAttack, hitStun: game.p2.hitStun },
                        projectiles: game.projectiles,
                        timer: game.timer
                    }
                });
            }
        } else {
            // Guest mode: Send local keys to host
            sendData({ type: 'PLAYER_INPUT', keys: keys });
        }

        // Render (Both Host and Guest)
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Floor
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 400, 800, 50);

        game.p1.draw(ctx);
        game.p2.draw(ctx);
        
        game.projectiles.forEach(p => {
            if (p.active) {
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x + p.width/2, p.y + p.height/2, 15, 0, Math.PI*2);
                ctx.fill();
            }
        });
    }

    loop();
}

function syncGameState(newState) {
    if (!game) return;
    
    // Smooth or snap update
    game.p1.x = newState.p1.x;
    game.p1.y = newState.p1.y;
    game.p1.hp = newState.p1.hp;
    game.p1.isGuarding = newState.p1.isGuarding;
    game.p1.isAttacking = newState.p1.isAttacking;
    game.p1.currentAttack = newState.p1.currentAttack;
    game.p1.hitStun = newState.p1.hitStun;
    
    game.p2.x = newState.p2.x;
    game.p2.y = newState.p2.y;
    game.p2.hp = newState.p2.hp;
    game.p2.isGuarding = newState.p2.isGuarding;
    game.p2.isAttacking = newState.p2.isAttacking;
    game.p2.currentAttack = newState.p2.currentAttack;
    game.p2.hitStun = newState.p2.hitStun;
    
    game.projectiles = newState.projectiles;
    
    if (game.timer !== newState.timer) {
        game.timer = newState.timer;
        document.getElementById('game-timer').innerText = game.timer;
    }
    
    document.getElementById('p1-hp-fill').style.width = `${(game.p1.hp / 50) * 100}%`;
    document.getElementById('p2-hp-fill').style.width = `${(game.p2.hp / 50) * 100}%`;
    
    if ((game.p1.hp <= 0 || game.p2.hp <= 0) && !game.matchOver) {
        game.matchOver = true;
        const msg = document.getElementById('match-message');
        if (game.p1.hp <= 0 && game.p2.hp <= 0) msg.innerText = "DRAW";
        else if (game.p2.hp <= 0) msg.innerText = "YOU WIN";
        else msg.innerText = "YOU LOSE";
        msg.classList.remove('hidden');
    }
}

// Start
init();
