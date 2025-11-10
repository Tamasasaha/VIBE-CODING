// Wait for DOM to be ready
document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById("game-container");
    
    // Initialize Kaboom with the container as root
    kaboom({
        width: 800,
        height: 600,
        background: [135, 206, 235], // Sky blue background
        root: container // Target the container element
    });

    // Define player properties
    const PLAYER_SPEED = 200;
    const JUMP_FORCE = 400;
    const GRAVITY = 800;

    // Game state
    let score = 0;
    let lives = 3;

    // Set gravity
    setGravity(GRAVITY);

    // Create platforms (squares/rectangles) - create these first for proper collision
    const platforms = [
        // Ground platform
        add([
            rect(800, 40),
            pos(0, 560),
            area(),
            body({ isStatic: true }),
            color(34, 139, 34), // Green
            "platform"
        ]),
        // Floating platforms
        add([
            rect(150, 20),
            pos(200, 400),
            area(),
            body({ isStatic: true }),
            color(255, 165, 0), // Orange
            "platform"
        ]),
        add([
            rect(150, 20),
            pos(450, 300),
            area(),
            body({ isStatic: true }),
            color(255, 165, 0), // Orange
            "platform"
        ]),
        add([
            rect(150, 20),
            pos(100, 200),
            area(),
            body({ isStatic: true }),
            color(255, 165, 0), // Orange
            "platform"
        ]),
        add([
            rect(150, 20),
            pos(550, 150),
            area(),
            body({ isStatic: true }),
            color(255, 165, 0), // Orange
            "platform"
        ]),
        add([
            rect(150, 20),
            pos(300, 100),
            area(),
            body({ isStatic: true }),
            color(255, 165, 0), // Orange
            "platform"
        ])
    ];

    // Create player (square) - start on ground platform (create after platforms)
    const player = add([
        rect(40, 40),
        pos(100, 515), // Start slightly above the ground platform for proper collision
        area(),
        body(),
        color(255, 100, 100), // Red square
        "player"
    ]);
    
    // HUD
    const scoreText = add([
        text(`Score: ${score}`, { size: 18 }),
        pos(10, 10),
        color(255, 255, 255),
        fixed(),
        "hud"
    ]);
    const livesText = add([
        text(`Lives: ${lives}`, { size: 18 }),
        pos(10, 34),
        color(255, 255, 255),
        fixed(),
        "hud"
    ]);

    // Ensure player collides with platforms
    player.onCollide("platform", () => {
        // Collision is handled automatically by body() and solid()
    });

    // Coins (collectibles)
    const coins = [
        add([rect(16, 16), pos(230, 370), area(), color(255, 215, 0), "coin"]),
        add([rect(16, 16), pos(480, 270), area(), color(255, 215, 0), "coin"]),
        add([rect(16, 16), pos(130, 170), area(), color(255, 215, 0), "coin"]),
        add([rect(16, 16), pos(580, 120), area(), color(255, 215, 0), "coin"]),
        add([rect(16, 16), pos(330, 70), area(), color(255, 215, 0), "coin"])
    ];

    player.onCollide("coin", (c) => {
        destroy(c);
        score += 10;
        scoreText.text = `Score: ${score}`;
    });

    // Enemies (patrolling)
    function addEnemy(p, range = 100, speed = 60) {
        const originX = p.x;
        const enemy = add([
            rect(30, 30),
            pos(p),
            area(),
            body(),
            color(100, 100, 255),
            "enemy",
            {
                dir: 1,
                range,
                originX,
                speed
            }
        ]);
        enemy.onUpdate(() => {
            enemy.move(enemy.speed * enemy.dir, 0);
            if (enemy.pos.x > enemy.originX + enemy.range) enemy.dir = -1;
            if (enemy.pos.x < enemy.originX - enemy.range) enemy.dir = 1;
        });
        return enemy;
    }

    addEnemy(vec2(260, 370), 120, 70);
    addEnemy(vec2(470, 270), 100, 60);

    // Spikes / hazards
    const hazards = [
        add([rect(30, 20), pos(350, 540), area(), color(169, 169, 169), "hazard"]),
        add([rect(30, 20), pos(390, 540), area(), color(169, 169, 169), "hazard"])
    ];

    // Moving platform
    const movingPlat = add([
        rect(120, 20),
        pos(520, 450),
        area(),
        body({ isStatic: true }),
        color(255, 140, 0),
        "platform",
        {
            left: 420,
            right: 680,
            dir: 1,
            speed: 60
        }
    ]);
    movingPlat.onUpdate(() => {
        movingPlat.move(movingPlat.speed * movingPlat.dir, 0);
        if (movingPlat.pos.x > movingPlat.right) movingPlat.dir = -1;
        if (movingPlat.pos.x < movingPlat.left) movingPlat.dir = 1;
    });

    // Goal / flag
    const goal = add([
        rect(24, 60),
        pos(760, 500),
        area(),
        color(50, 205, 50),
        "goal"
    ]);

    // Hurt / respawn logic
    function respawnPlayer() {
        player.pos = vec2(100, 515);
        player.vel = vec2(0, 0);
    }

    function takeDamage() {
        lives -= 1;
        livesText.text = `Lives: ${lives}`;
        if (lives <= 0) {
            // Game over -> reset state
            lives = 3;
            score = 0;
            livesText.text = `Lives: ${lives}`;
            scoreText.text = `Score: ${score}`;
        }
        respawnPlayer();
    }

    player.onCollide("hazard", () => {
        takeDamage();
    });

    player.onCollide("enemy", (e) => {
        // Stomp if falling, else take damage
        if (player.vel.y > 0) {
            destroy(e);
            player.jump(JUMP_FORCE * 0.8);
            score += 20;
            scoreText.text = `Score: ${score}`;
        } else {
            takeDamage();
        }
    });

    player.onCollide("goal", () => {
        // Simple level reset: reposition some items and increment score
        score += 50;
        scoreText.text = `Score: ${score}`;
        respawnPlayer();
        // Re-add enemies if destroyed
        addEnemy(vec2(260, 370), 120, 80);
        addEnemy(vec2(470, 270), 100, 70);
    });

    // Player movement controls
    onKeyDown("left", () => {
        player.move(-PLAYER_SPEED, 0);
    });

    onKeyDown("right", () => {
        player.move(PLAYER_SPEED, 0);
    });

    onKeyDown("a", () => {
        player.move(-PLAYER_SPEED, 0);
    });

    onKeyDown("d", () => {
        player.move(PLAYER_SPEED, 0);
    });

    // Jump (only when on ground/platform)
    onKeyPress("space", () => {
        if (player.isGrounded()) {
            player.jump(JUMP_FORCE);
        }
    });

    onKeyPress("w", () => {
        if (player.isGrounded()) {
            player.jump(JUMP_FORCE);
        }
    });

    // Keep player in bounds
    player.onUpdate(() => {
        // Camera follow
        camPos(player.pos);

        // Prevent player from going off screen horizontally
        if (player.pos.x < 0) {
            player.pos.x = 0;
        }
        if (player.pos.x > width() - player.width) {
            player.pos.x = width() - player.width;
        }
        
        // Prevent player from falling below the screen (safety check)
        if (player.pos.y > height() + 100) {
            player.pos = vec2(100, 515); // Reset to starting position
            player.vel = vec2(0, 0); // Reset velocity
        }
    });

    // Add instructions text
    add([
        text("A/D or Left/Right to move | W/Space to jump", {
            size: 14
        }),
        pos(10, 58),
        color(255, 255, 255),
        fixed()
    ]);
});

