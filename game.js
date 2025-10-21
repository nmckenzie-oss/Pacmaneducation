// --- Game State Variables ---
const GAME_DISPLAY = document.getElementById('game-display');
const GRID_SIZE = 25; // Define the size of your text grid (e.g., 25x25)

// --- Add this to the top of your game.js file ---
// 1 = Wall, 0 = Path
const MAZE = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1],
    [1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 1],
    [1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
    // Note: This is a 13x25 maze. Adjust GRID_SIZE if necessary, 
    // or expand the maze to match the previous 25x25, but 13x25 is fine for testing.
];

// Let's adjust GRID_SIZE and maybe player start position for this sample maze
const GRID_HEIGHT = MAZE.length;    // 13
const GRID_WIDTH = MAZE[0].length;  // 25

// Update the player start position to be inside the path
let player = {
    x: 1, // Start at (1, 1) which is a path
    y: 1,
    char: '@', 
    direction: 'RIGHT',
    nextDirection: 'RIGHT'
};
// --- NEW: Game Status Variables ---
let score = 0;
let lives = 3;
let gameOver = false;
let collectionItem = null; // Holds the current word object and its position

// --- NEW: Question Variables ---
let allQuestions = []; // Stores the data from JSON
let currentQuestion = null;
let currentSequenceIndex = 0; // Tracks which word in the sequence we need next

// --- NEW: Time-based Scoring ---
let scoreTimer = 0; // Tracks time for score increment

// --- NEW: Function to Load Data ---
async function loadGameData() {
    try {
        const response = await fetch('questions.json');
        allQuestions = await response.json();
        // Start the game logic after data loads
        setupNewQuestion();
        requestAnimationFrame(gameLoop);
    } catch (error) {
        console.error("Failed to load questions.json:", error);
        GAME_DISPLAY.textContent = "ERROR: Could not load game data.";
    }
}

let gameRunning = true;
let lastTime = 0;
const moveInterval = 150; // Milliseconds per movement step (Pac-man style)

// --- Core Game Functions ---

/**
 * The main game loop function.
 * @param {number} timestamp - The time provided by requestAnimationFrame.
 */
function gameLoop(timestamp) {
    if (!gameRunning) return;

    const deltaTime = timestamp - lastTime;

    if (deltaTime >= moveInterval) {
        lastTime = timestamp;
        update();
        draw();
        
        // Time-Based Scoring (NEW)
        scoreTimer += deltaTime;
        if (scoreTimer >= 1000) { // Every 1000ms (1 second)
            score += Math.floor(Math.random() * 5) + 1; // Random 1 to 5
            updateHUD();
            scoreTimer = 0;
        }
    }
    
    // Request the next frame
    requestAnimationFrame(gameLoop);
}

/**
 * Updates the game state (movement, collisions, etc.).
 */
function update() {
    // 1. Update player direction buffer
    player.direction = player.nextDirection;

    // 2. Calculate the next position
    let newX = player.x;
    let newY = player.y;

    if (player.direction === 'UP') newY--;
    else if (player.direction === 'DOWN') newY++;
    else if (player.direction === 'LEFT') newX--;
    else if (player.direction === 'RIGHT') newX++;

    // 3. Simple Boundary Collision Check (will be replaced by maze walls in Step 2)
    if (newX >= 0 && newX < GRID_SIZE && newY >= 0 && newY < GRID_SIZE) {
        player.x = newX;
        player.y = newY;
    }
    if (isWithinBounds) {
        const targetTile = MAZE[newY][newX];

        if (targetTile === 0) {
            player.x = newX;
            player.y = newY;
            
            // --- NEW: Collection Check ---
            // Check if the player landed on a collection item
            const collected = collectionItem.find(item => item.x === player.x && item.y === player.y);
            if (collected) {
                handleCollection(collected);
            }
        } 
    }
}

/**
 * Renders the game state to the text display.
 */
function draw() {
    let output = '';

    for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
            // 1. Check for Player
            if (x === player.x && y === player.y) {
                output += player.char;
            } 
            // 2. Check for Collection Item (if not on player's spot)
            else if (collectionItem) {
                const item = collectionItem.find(i => i.x === x && i.y === y);
                if (item) {
                    output += item.char; // Draw the word's first letter
                } 
            }
            // 3. Draw Maze Tile
            else {
                const tile = MAZE[y][x];
                output += (tile === 1) ? '#' : ' '; 
            }
        }
        output += '\n'; 
    }
    GAME_DISPLAY.textContent = output;

    // Ensure the HUD is always up-to-date
    updateHUD();
}

// --- NEW: HUD Update Function ---
function updateHUD() {
    document.getElementById('score-display').textContent = score;
    document.getElementById('lives-display').textContent = lives;
    
    let questionText = "Complete the sequence.";
    if (currentQuestion) {
        // Highlight the next required word
        const nextWord = currentQuestion.sequence[currentSequenceIndex];
        let def = currentQuestion.definition;
        
        if (nextWord) {
            // Simple display logic: show the definition and the required word
            questionText = `Question: ${def} (Next word: ${nextWord})`;
        } else {
            questionText = `Question: ${def} (Sequence Complete!)`;
        }
    }
    document.getElementById('question-display').textContent = questionText;
}

/**
 * Updates the game state (movement, collisions, etc.).
 */
function update() {
    // 1. Update player direction buffer
    // The player attempts to turn into the direction queued by the user.
    player.direction = player.nextDirection;

    // 2. Calculate the potential next position
    let newX = player.x;
    let newY = player.y;

    if (player.direction === 'UP') newY--;
    else if (player.direction === 'DOWN') newY++;
    else if (player.direction === 'LEFT') newX--;
    else if (player.direction === 'RIGHT') newX++;

    // 3. Wall Collision Check
    // First, check if the potential new position is within the grid boundaries.
    const isWithinBounds = (newX >= 0 && newX < GRID_WIDTH && newY >= 0 && newY < GRID_HEIGHT);

    if (isWithinBounds) {
        // Now, check the MAZE data at the potential new position.
        const targetTile = MAZE[newY][newX];

        if (targetTile === 0) { // 0 means it's a Path
            // Move is valid: Update the player's position
            player.x = newX;
            player.y = newY;
        } 
        // If targetTile is 1 (Wall), the player's position is NOT updated.
    }
    // If it's outside bounds, the player's position is NOT updated (stays put).
}

function setupNewQuestion() {
    // 1. If we have no questions or the current one is done, pick a new one
    if (!currentQuestion || currentSequenceIndex >= currentQuestion.sequence.length) {
        // Pick a random question from the array
        const randomIndex = Math.floor(Math.random() * allQuestions.length);
        currentQuestion = allQuestions[randomIndex];
        currentSequenceIndex = 0;
    }
    
    // 2. Get the target word
    const targetWordText = currentQuestion.sequence[currentSequenceIndex];
    const targetWordObject = currentQuestion.words.find(w => w.word === targetWordText);

    // 3. Generate collectable words (1 correct + 2 random incorrects for testing)
    const collectableWords = [targetWordObject];

    const incorrectWords = currentQuestion.words.filter(w => !w.correct);
    // Simple way to add 2 random incorrects for collection testing
    while (collectableWords.length < 3 && incorrectWords.length > 0) {
        const randIndex = Math.floor(Math.random() * incorrectWords.length);
        collectableWords.push(incorrectWords.splice(randIndex, 1)[0]);
    }

    // 4. Place them on the map
    collectionItem = collectableWords.map(wordObj => ({
        word: wordObj.word,
        isCorrect: wordObj.correct,
        x: -1, 
        y: -1,
        char: wordObj.word[0] // Use the first letter as the character
    }));

    // Place all words randomly on path tiles, at least 10 tiles away from player
    collectionItem.forEach(item => {
        let placed = false;
        while (!placed) {
            const randX = Math.floor(Math.random() * GRID_WIDTH);
            const randY = Math.floor(Math.random() * GRID_HEIGHT);

            // Check if it's a path tile and far enough away
            const distance = Math.abs(randX - player.x) + Math.abs(randY - player.y);
            
            if (MAZE[randY][randX] === 0 && distance >= 10) {
                item.x = randX;
                item.y = randY;
                placed = true;
            }
        }
    });

    // Display the question on the HUD
    updateHUD();
}

// Function to handle collecting a word
function handleCollection(collectedItem) {
    if (collectedItem.word === currentQuestion.sequence[currentSequenceIndex]) {
        // --- CORRECT COLLECTION ---
        score += 100;
        currentSequenceIndex++;

        // Check if the sequence is complete
        if (currentSequenceIndex >= currentQuestion.sequence.length) {
            // Sequence complete: Move to a new question
            alert("Sequence Complete! New Question.");
            setupNewQuestion(); 
        } else {
            // Sequence ongoing: Setup the next word for collection
            alert(`Correct! Collect the next word: ${currentQuestion.sequence[currentSequenceIndex]}`);
            setupNewQuestion(); // This function handles placing the next word
        }
    } else {
        // --- INCORRECT COLLECTION ---
        lives--;
        
        // Pixel Effect (Display a quick message/flash)
        document.body.style.backgroundColor = 'red';
        setTimeout(() => {
            document.body.style.backgroundColor = '#1a1a1a';
        }, 150);
        
        // Game Over Check
        if (lives <= 0) {
            gameOver = true;
            alert("Game Over! Out of lives.");
            // You can add a dedicated game over screen later
        } else {
            alert(`Wrong word! Lost 1 life. Lives remaining: ${lives}`);
            // Reset question or keep going? (Keeping question/sequence for now)
            
            // Re-place the current correct word randomly to add difficulty
            currentQuestion = null; // Force setupNewQuestion to re-roll
            setupNewQuestion();
        }
    }
    updateHUD();
}

// --- Input Handling ---

function setDirection(direction) {
    // We use nextDirection to allow the player to "queue" a turn 
    // before they have cleared a tile (like in Pac-man).
    player.nextDirection = direction;
}

// Attach event listeners to the on-screen buttons
document.getElementById('up-btn').addEventListener('click', () => setDirection('UP'));
document.getElementById('down-btn').addEventListener('click', () => setDirection('DOWN'));
document.getElementById('left-btn').addEventListener('click', () => setDirection('LEFT'));
document.getElementById('right-btn').addEventListener('click', () => setDirection('RIGHT'));

// Also add keyboard support for development/desktop testing
document.addEventListener('keydown', (event) => {
    switch (event.key) {
        case 'ArrowUp':
        case 'w':
            setDirection('UP');
            break;
        case 'ArrowDown':
        case 's':
            setDirection('DOWN');
            break;
        case 'ArrowLeft':
        case 'a':
            setDirection('LEFT');
            break;
        case 'ArrowRight':
        case 'd':
            setDirection('RIGHT');
            break;
    }
});


// Start the game!
loadGameData();