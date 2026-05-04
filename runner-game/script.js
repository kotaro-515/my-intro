// Game variables
let scene, camera, renderer;
let player, avatarGroup;
let gridHelper, floor;
let objects = []; // 障害物とアイテムの配列

// アバターのパーツ定義（可愛いキャラクターに変更）
const colors = [
    0xffbbcc, // 0: ピンク
    0xddaa77, // 1: 茶色
    0xffffff, // 2: 白
    0xaaddff, // 3: 水色
    0xffffaa  // 4: 黄色
];

const baseMaterials = colors.map(c => new THREE.MeshStandardMaterial({color: c, roughness: 0.7, metalness: 0.0}));
const eyeMat = new THREE.MeshStandardMaterial({color: 0x111111, roughness: 0.2});
const blushMat = new THREE.MeshStandardMaterial({color: 0xff88aa, roughness: 0.8});
const noseMat = new THREE.MeshStandardMaterial({color: 0xff7799, roughness: 0.5});

function addCuteFace(group, zOffset=0) {
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), eyeMat);
    eyeL.position.set(-0.2, 0.05, 0.45 + zOffset);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), eyeMat);
    eyeR.position.set(0.2, 0.05, 0.45 + zOffset);
    const blushL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), blushMat);
    blushL.position.set(-0.35, -0.05, 0.42 + zOffset);
    blushL.scale.z = 0.5;
    const blushR = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), blushMat);
    blushR.position.set(0.35, -0.05, 0.42 + zOffset);
    blushR.scale.z = 0.5;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), noseMat);
    nose.position.set(0, -0.05, 0.48 + zOffset);
    group.add(eyeL, eyeR, blushL, blushR, nose);
}

const createHead = [
    (mat) => { // 0: うさぎ風
        const g = new THREE.Group();
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 32), mat);
        const earL = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.4, 16, 16), mat);
        earL.position.set(-0.25, 0.6, 0);
        const earR = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.4, 16, 16), mat);
        earR.position.set(0.25, 0.6, 0);
        g.add(head, earL, earR);
        addCuteFace(g);
        return g;
    },
    (mat) => { // 1: くま風
        const g = new THREE.Group();
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 32), mat);
        const earL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), mat);
        earL.position.set(-0.35, 0.4, 0);
        const earR = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), mat);
        earR.position.set(0.35, 0.4, 0);
        g.add(head, earL, earR);
        addCuteFace(g);
        return g;
    },
    (mat) => { // 2: ねこ風
        const g = new THREE.Group();
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 32), mat);
        const earL = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 16), mat);
        earL.position.set(-0.3, 0.45, 0);
        earL.rotation.z = Math.PI / 8;
        const earR = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 16), mat);
        earR.position.set(0.3, 0.45, 0);
        earR.rotation.z = -Math.PI / 8;
        g.add(head, earL, earR);
        addCuteFace(g);
        return g;
    },
    (mat) => { // 3: いぬ（たれ耳）風
        const g = new THREE.Group();
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 32), mat);
        const earL = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.3, 16, 16), mat);
        earL.position.set(-0.45, 0.1, 0);
        earL.rotation.z = Math.PI / 4;
        const earR = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.3, 16, 16), mat);
        earR.position.set(0.45, 0.1, 0);
        earR.rotation.z = -Math.PI / 4;
        g.add(head, earL, earR);
        addCuteFace(g);
        return g;
    },
    (mat) => { // 4: かえる風
        const g = new THREE.Group();
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 32), mat);
        const eyeBaseL = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), mat);
        eyeBaseL.position.set(-0.25, 0.4, 0.1);
        const eyeBaseR = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), mat);
        eyeBaseR.position.set(0.25, 0.4, 0.1);
        g.add(head, eyeBaseL, eyeBaseR);
        addCuteFace(g, 0.05); // かえるは少し顔のパーツを前に出す
        return g;
    }
];

const createBody = [
    (mat) => { // 0: ぽっちゃり丸
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.65, 32, 32), mat);
        m.scale.y = 1.1;
        return m;
    },
    (mat) => { // 1: ベル型（ワンピース風）
        const m = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.2, 32), mat);
        m.position.y = -0.1;
        return m;
    },
    (mat) => { // 2: 俵型（ずんぐりむっくり）
        const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 0.4, 32, 32), mat);
        return m;
    },
    (mat) => { // 3: しずく型
        const g = new THREE.Group();
        const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.6, 32, 32), mat);
        bottom.position.y = -0.2;
        const top = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.8, 32), mat);
        top.position.y = 0.2;
        g.add(bottom, top);
        return g;
    },
    (mat) => { // 4: 浮き輪つき
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.0, 32), mat);
        const floaty = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.2, 16, 32), new THREE.MeshStandardMaterial({color: 0xff4444}));
        floaty.rotation.x = Math.PI / 2;
        floaty.position.y = -0.1;
        g.add(body, floaty);
        return g;
    }
];

const createLegs = [
    (mat) => { // 0: 短いぽてっとした足
        const g = new THREE.Group();
        const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.2, 16, 16), mat);
        l.position.set(-0.25, 0.2, 0);
        const r = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.2, 16, 16), mat);
        r.position.set(0.25, 0.2, 0);
        g.add(l, r);
        return g;
    },
    (mat) => { // 1: 丸い足（肉球風）
        const g = new THREE.Group();
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), mat);
        l.position.set(-0.3, 0.25, 0);
        const r = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), mat);
        r.position.set(0.3, 0.25, 0);
        g.add(l, r);
        return g;
    },
    (mat) => { // 2: 長靴
        const g = new THREE.Group();
        const bootMat = new THREE.MeshStandardMaterial({color: 0xdd4444});
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 16), bootMat);
        l.position.set(-0.25, 0.25, 0);
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 16), bootMat);
        r.position.set(0.25, 0.25, 0);
        g.add(l, r);
        return g;
    },
    (mat) => { // 3: スリッパ風
        const g = new THREE.Group();
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.4), mat);
        l.position.set(-0.25, 0.1, 0.05);
        const r = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.4), mat);
        r.position.set(0.25, 0.1, 0.05);
        g.add(l, r);
        return g;
    },
    (mat) => { // 4: ほっそりした足
        const g = new THREE.Group();
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 16), mat);
        l.position.set(-0.2, 0.3, 0);
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 16), mat);
        r.position.set(0.2, 0.3, 0);
        g.add(l, r);
        return g;
    }
];

let currentHead = 0;
let currentBody = 0;
let currentLegs = 0;

// ゲームステート
let isPlaying = false;
let isGameOver = false;
let score = 0;
let speed = 0;
let baseSpeed = 0.3; // 初期スピード
let lane = 0; // -1 (左), 0 (中央), 1 (右)
const laneWidth = 2.5;

let isJumping = false;
let yVelocity = 0;
const gravity = -0.015;

let isSliding = false;
let slideTimer = 0;

let invincibleTimer = 0;
let speedTimer = 0;
let nextRowDistance = 20;

init();
animate();

function init() {
    // シーンのセットアップ
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);
    scene.fog = new THREE.Fog(0x050510, 10, 80);

    // カメラのセットアップ
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 3, 7);
    camera.lookAt(0, 1.5, 0);

    // レンダラーのセットアップ
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('game-container').appendChild(renderer.domElement);

    // ライティング
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(10, 20, 10);
    dirLight.castShadow = true;
    dirLight.shadow.camera.top = 20;
    dirLight.shadow.camera.bottom = -20;
    dirLight.shadow.camera.left = -20;
    dirLight.shadow.camera.right = 20;
    scene.add(dirLight);

    // 環境（床・グリッド）
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x111122, roughness: 0.8 });
    floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    gridHelper = new THREE.GridHelper(200, 100, 0x00ffff, 0xff00ff);
    gridHelper.position.y = 0.01;
    gridHelper.material.opacity = 0.3;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);

    // プレイヤーのグループ
    player = new THREE.Group();
    scene.add(player);

    avatarGroup = new THREE.Group();
    player.add(avatarGroup);
    
    updateAvatar();

    // イベントリスナー
    window.addEventListener('resize', onWindowResize, false);
    window.addEventListener('keydown', onKeyDown, false);
}

function enableShadows(obj) {
    obj.castShadow = true;
    obj.receiveShadow = true;
    if (obj.children) {
        obj.children.forEach(enableShadows);
    }
}

// アバターの更新
function updateAvatar() {
    // 古いパーツを削除
    while(avatarGroup.children.length > 0){ 
        avatarGroup.remove(avatarGroup.children[0]); 
    }

    const matHead = baseMaterials[currentHead];
    const matBody = baseMaterials[currentBody];
    const matLegs = baseMaterials[currentLegs];

    // 頭の生成
    const head = createHead[currentHead](matHead);
    head.position.y = 2.2;
    enableShadows(head);
    avatarGroup.add(head);

    // 体の生成
    const body = createBody[currentBody](matBody);
    body.position.y = 1.1;
    enableShadows(body);
    avatarGroup.add(body);

    // 足の生成
    const legs = createLegs[currentLegs](matLegs);
    legs.position.y = 0;
    enableShadows(legs);
    avatarGroup.add(legs);
}

// 全てのメッシュのemissive（発光）色を変更する関数（無敵エフェクト用）
function setEmissive(obj, hexColor) {
    if (obj.material && obj.material.emissive !== undefined) {
        // 色のマテリアルのみ変更（目やほっぺの黒/ピンクは除外）
        if (obj.material !== eyeMat && obj.material !== blushMat && obj.material !== noseMat) {
            obj.material.emissive.setHex(hexColor);
        }
    }
    if (obj.children) {
        obj.children.forEach(c => setEmissive(c, hexColor));
    }
}

// UIから呼ばれる関数群
window.changePart = function(part, dir) {
    if (part === 'head') {
        currentHead = (currentHead + dir + 5) % 5;
        document.getElementById('head-display').innerText = currentHead + 1;
    } else if (part === 'body') {
        currentBody = (currentBody + dir + 5) % 5;
        document.getElementById('body-display').innerText = currentBody + 1;
    } else if (part === 'legs') {
        currentLegs = (currentLegs + dir + 5) % 5;
        document.getElementById('legs-display').innerText = currentLegs + 1;
    }
    updateAvatar();
}

window.startGame = function() {
    document.getElementById('start-screen').style.display = 'none';
    document.getElementById('game-ui').style.display = 'block';
    
    // ゲームの初期化
    isPlaying = true;
    isGameOver = false;
    score = 0;
    baseSpeed = 0.3;
    speed = baseSpeed;
    lane = 0;
    isJumping = false;
    isSliding = false;
    player.position.set(0, 0, 0);
    avatarGroup.rotation.y = 0;
    avatarGroup.scale.y = 1;
    avatarGroup.position.y = 0;
    invincibleTimer = 0;
    speedTimer = 0;
    nextRowDistance = 20;
    document.getElementById('status-display').innerText = "";
    
    // カメラをゲーム用の位置に
    camera.position.set(0, 5, 10);
    
    // オブジェクトをすべて削除
    objects.forEach(obj => scene.remove(obj));
    objects = [];
}

window.resetGame = function() {
    document.getElementById('game-over-screen').style.display = 'none';
    document.getElementById('start-screen').style.display = 'block';
    camera.position.set(0, 3, 7);
    camera.lookAt(0, 1.5, 0);
    player.position.set(0, 0, 0);
    updateAvatar(); // 無敵エフェクトなどのリセット
}

// キーボード操作
function onKeyDown(e) {
    if (!isPlaying || isGameOver) return;
    
    if (e.key === 'ArrowLeft') {
        if (lane > -1) lane--;
    } else if (e.key === 'ArrowRight') {
        if (lane < 1) lane++;
    } else if (e.key === 'ArrowUp') {
        if (!isJumping && !isSliding) {
            isJumping = true;
            yVelocity = 0.35; // ジャンプ力
        }
    } else if (e.key === 'ArrowDown') {
        if (!isSliding) {
            isSliding = true;
            slideTimer = 40; // 滑るフレーム数
            if (isJumping) {
                // 空中で下を押したら急降下
                yVelocity = -0.4;
            } else {
                // 地上なら姿勢を低くする
                avatarGroup.scale.y = 0.5;
                avatarGroup.position.y = -0.6;
            }
        }
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// === 障害物・アイテムの生成 ===

function createHurdle(x) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({color: 0xff8800});
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 0.2), mat);
    bar.position.set(0, 0.8, 0);
    bar.castShadow = true;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, 0.2), mat);
    postL.position.set(-1.1, 0.4, 0);
    postL.castShadow = true;
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, 0.2), mat);
    postR.position.set(1.1, 0.4, 0);
    postR.castShadow = true;
    group.add(bar, postL, postR);
    group.position.set(x, 0, -80);
    group.userData = { type: 'obstacle' };
    scene.add(group);
    objects.push(group);
}

function createWall(x) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({color: 0xff3333});
    // 上部の壁（下をスライディングでくぐる）
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1, 0.4), mat);
    bar.position.set(0, 2.5, 0);
    bar.castShadow = true;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3, 0.4), mat);
    postL.position.set(-1.0, 1.5, 0);
    postL.castShadow = true;
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3, 0.4), mat);
    postR.position.set(1.0, 1.5, 0);
    postR.castShadow = true;
    group.add(bar, postL, postR);
    group.position.set(x, 0, -80);
    group.userData = { type: 'obstacle' };
    scene.add(group);
    objects.push(group);
}

function createColumn(x) {
    // 左右に避ける高い柱
    const mat = new THREE.MeshStandardMaterial({color: 0x3333ff});
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 1), mat);
    mesh.position.set(x, 2, -80);
    mesh.castShadow = true;
    mesh.userData = { type: 'obstacle' };
    scene.add(mesh);
    objects.push(mesh);
}

function spawnRow() {
    const lanes = [-laneWidth, 0, laneWidth];
    
    // 20%の確率でアイテムを生成
    if (Math.random() < 0.2) {
        const itemLane = lanes[Math.floor(Math.random() * 3)];
        const type = Math.floor(Math.random() * 2); // 0: 加速, 1: 無敵
        let mesh;
        if (type === 0) {
            // 加速（黄色の球体）
            mesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), new THREE.MeshStandardMaterial({color: 0xffff00, emissive: 0x666600}));
        } else {
            // 無敵（水色のダイヤ型）
            mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), new THREE.MeshStandardMaterial({color: 0x00ffff, emissive: 0x006666}));
        }
        mesh.position.set(itemLane, 1, -80);
        mesh.castShadow = true;
        mesh.userData = { type: 'item', itemType: type };
        scene.add(mesh);
        objects.push(mesh);
        return; 
    }

    // 障害物を1〜2個生成
    const numObs = Math.random() < 0.4 ? 2 : 1;
    const usedLanes = [];
    
    for (let i=0; i<numObs; i++) {
        let laneIdx;
        do {
            laneIdx = Math.floor(Math.random() * 3);
        } while (usedLanes.includes(laneIdx));
        usedLanes.push(laneIdx);
        
        const laneX = lanes[laneIdx];
        const type = Math.floor(Math.random() * 3);
        if (type === 0) createHurdle(laneX);
        else if (type === 1) createWall(laneX);
        else createColumn(laneX);
    }
}

// ランキング（ローカルストレージを使用）
function updateLeaderboard(newScore) {
    let scores = JSON.parse(localStorage.getItem('runnerScores')) || [];
    scores.push(Math.floor(newScore));
    scores.sort((a, b) => b - a); // 降順ソート
    scores = scores.slice(0, 5); // トップ5を保持
    localStorage.setItem('runnerScores', JSON.stringify(scores));
    let rank = scores.indexOf(Math.floor(newScore)) + 1;
    return { rank, scores };
}

function gameOver() {
    isPlaying = false;
    isGameOver = true;
    document.getElementById('game-ui').style.display = 'none';
    
    let {rank, scores} = updateLeaderboard(score);
    document.getElementById('final-score').innerText = Math.floor(score);
    document.getElementById('final-rank').innerText = rank > 0 ? `🎊 第 ${rank} 位 🎊` : "ランク外";
    
    let html = '<h3>🏆 ランキング トップ5</h3><ul>';
    scores.forEach((s, i) => {
        let medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🏅';
        html += `<li><span>${medal} ${i+1}位</span> <span>${s}m</span></li>`;
    });
    html += '</ul>';
    document.getElementById('leaderboard').innerHTML = html;
    
    setTimeout(() => {
        document.getElementById('game-over-screen').style.display = 'block';
    }, 500); // ぶつかった瞬間を少し見せてから表示
}

// メインループ
function animate() {
    requestAnimationFrame(animate);

    if (!isPlaying && !isGameOver) {
        // スタート画面ではアバターを回転させ、背景を少し動かす
        avatarGroup.rotation.y += 0.01;
        gridHelper.position.z += 0.05;
        if (gridHelper.position.z > 2) gridHelper.position.z -= 2;
    } else if (isPlaying) {
        // --- プレイヤーの移動処理 ---
        const targetX = lane * laneWidth;
        player.position.x += (targetX - player.position.x) * 0.2; // スムーズなレーン移動

        if (isJumping) {
            player.position.y += yVelocity;
            yVelocity += gravity;
            if (player.position.y <= 0) {
                player.position.y = 0;
                isJumping = false;
                // 空中で下ボタンが押されていたら、着地後すぐにスライディング
                if (isSliding) {
                    avatarGroup.scale.y = 0.5;
                    avatarGroup.position.y = -0.6;
                }
            }
        }

        if (isSliding && !isJumping) {
            slideTimer--;
            if (slideTimer <= 0) {
                isSliding = false;
                avatarGroup.scale.y = 1;
                avatarGroup.position.y = 0;
            }
        }

        // --- カメラ追従 ---
        camera.position.x += (player.position.x * 0.5 - camera.position.x) * 0.1;

        // --- オブジェクトのスポーン ---
        if (score > nextRowDistance) {
            spawnRow();
            nextRowDistance += 15 + Math.random() * 15; // 次のスポーン距離
        }

        // --- 当たり判定とオブジェクトの移動 ---
        const playerBox = new THREE.Box3().setFromObject(avatarGroup);
        // 少しだけ当たり判定を小さくして避けやすくする
        playerBox.expandByScalar(-0.15);

        for (let i = objects.length - 1; i >= 0; i--) {
            let obj = objects[i];
            obj.position.z += speed;

            // アイテムのアニメーション
            if (obj.userData.type === 'item') {
                obj.rotation.y += 0.05;
                obj.rotation.x += 0.05;
            }

            // 通り過ぎたオブジェクトを削除
            if (obj.position.z > 10) {
                scene.remove(obj);
                objects.splice(i, 1);
                continue;
            }

            // 衝突判定
            const objBox = new THREE.Box3().setFromObject(obj);
            if (playerBox.intersectsBox(objBox)) {
                if (obj.userData.type === 'obstacle') {
                    if (invincibleTimer > 0) {
                        // 無敵中は障害物を破壊
                        scene.remove(obj);
                        objects.splice(i, 1);
                    } else {
                        gameOver(); // ゲームオーバー
                    }
                } else if (obj.userData.type === 'item') {
                    if (obj.userData.itemType === 0) {
                        // 加速アイテム（5秒間）
                        speedTimer = 300; // 60fps * 5s
                        speed = baseSpeed * 1.8;
                        document.getElementById('status-display').innerText = "⚡ 加速中！";
                        document.getElementById('status-display').style.color = "#ffff00";
                    } else {
                        // 無敵アイテム（3秒間）
                        invincibleTimer = 180; // 60fps * 3s
                        document.getElementById('status-display').innerText = "🛡️ 無敵！";
                        document.getElementById('status-display').style.color = "#00ffff";
                        setEmissive(avatarGroup, 0x004444); // 色を変える
                    }
                    scene.remove(obj);
                    objects.splice(i, 1);
                }
            }
        }

        // --- タイマー処理 ---
        if (speedTimer > 0) {
            speedTimer--;
            if (speedTimer <= 0) {
                speed = baseSpeed;
                if (invincibleTimer <= 0) document.getElementById('status-display').innerText = "";
            }
        }
        if (invincibleTimer > 0) {
            invincibleTimer--;
            if (invincibleTimer <= 0) {
                setEmissive(avatarGroup, 0x000000); // 元に戻す
                if (speedTimer <= 0) document.getElementById('status-display').innerText = "";
            }
        }

        // --- 背景の移動 ---
        gridHelper.position.z += speed;
        if (gridHelper.position.z > 2) gridHelper.position.z -= 2;

        // --- スコアと難易度上昇 ---
        score += speed;
        baseSpeed += 0.00005; // 徐々にスピードアップ
        document.getElementById('score-display').innerText = `距離: ${Math.floor(score)}m`;
    }

    renderer.render(scene, camera);
}
