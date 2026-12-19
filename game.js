/**
 * Number Guessing Game (Party & Solo Edition)
 * Supports 1 to 6 players, custom names, turn rotation, and leaderboard tracking
 */

(function () {
    'use strict';

    // Player Presets (Avatars & Theme Colors for up to 6 players)
    const PLAYER_PRESETS = [
        { name: 'Alex', avatar: '🦊', color: '#f43f5e', glow: 'rgba(244, 63, 94, 0.4)' },
        { name: 'Sam', avatar: '🐼', color: '#06b6d4', glow: 'rgba(6, 182, 212, 0.4)' },
        { name: 'Maya', avatar: '🦁', color: '#10b981', glow: 'rgba(16, 185, 129, 0.4)' },
        { name: 'Leo', avatar: '🐯', color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.4)' },
        { name: 'Noah', avatar: '🐸', color: '#8b5cf6', glow: 'rgba(139, 92, 246, 0.4)' },
        { name: 'Emma', avatar: '🦄', color: '#ec4899', glow: 'rgba(236, 72, 153, 0.4)' }
    ];

    // Difficulty Presets
    const DIFFICULTIES = {
        easy: { min: 1, max: 50, attempts: 10, multiplier: 1 },
        medium: { min: 1, max: 100, attempts: 8, multiplier: 1.5 },
        hard: { min: 1, max: 200, attempts: 7, multiplier: 2 }
    };

    // State
    const state = {
        mode: 'multi', // 'solo' or 'multi'
        playerCount: 3,
        players: [],
        currentTurnIndex: 0,
        round: 1,
        difficulty: 'medium',
        min: 1,
        max: 100,
        minBound: 1,
        maxBound: 100,
        secretNumber: 0,
        attemptsLeft: 8,
        maxAttempts: 8,
        guesses: [],
        isRoundOver: false,
        hintUsedCount: 0
    };

    // DOM Elements Cache
    const el = {
        lobbyScreen: document.getElementById('lobby-screen'),
        gameScreen: document.getElementById('game-screen'),
        modeButtons: document.querySelectorAll('.mode-btn'),
        playerCountGroup: document.getElementById('player-count-group'),
        playerCountPills: document.querySelectorAll('.count-pill'),
        playerNamesGroup: document.getElementById('player-names-group'),
        playerInputsContainer: document.getElementById('player-inputs-container'),
        startGameBtn: document.getElementById('start-game-btn'),
        leaveGameBtn: document.getElementById('leave-game-btn'),
        restartRoundBtn: document.getElementById('restart-round-btn'),
        soundBtn: document.getElementById('sound-btn'),
        roundIndicator: document.getElementById('round-indicator'),
        playersScoreboard: document.getElementById('players-scoreboard'),
        activeTurnBanner: document.getElementById('active-turn-banner'),
        activePlayerAvatar: document.getElementById('active-player-avatar'),
        activePlayerTitle: document.getElementById('active-player-title'),
        turnSubtitle: document.getElementById('turn-subtitle'),
        roundAttemptsLeft: document.getElementById('round-attempts-left'),
        rangeMinLabel: document.getElementById('range-min-label'),
        rangeMaxLabel: document.getElementById('range-max-label'),
        rangeCurrentSpan: document.getElementById('range-current-span'),
        rangeProgressBar: document.getElementById('range-progress-bar'),
        messageBox: document.getElementById('message-box'),
        guessForm: document.getElementById('guess-form'),
        guessInput: document.getElementById('guess-input'),
        submitGuessBtn: document.getElementById('submit-guess-btn'),
        hintBtn: document.getElementById('hint-btn'),
        hintDisplay: document.getElementById('hint-display'),
        historyBadge: document.getElementById('history-badge'),
        historyFeed: document.getElementById('history-feed'),
        roundModal: document.getElementById('round-modal'),
        modalCelebrationIcon: document.getElementById('modal-celebration-icon'),
        modalHeading: document.getElementById('modal-heading'),
        modalSubheading: document.getElementById('modal-subheading'),
        modalLeaderboard: document.getElementById('modal-leaderboard'),
        modalNextRoundBtn: document.getElementById('modal-next-round-btn'),
        modalFinishMatchBtn: document.getElementById('modal-finish-match-btn')
    };

    function renderPlayerInputs() {
        el.playerInputsContainer.innerHTML = '';
        const count = state.mode === 'solo' ? 1 : state.playerCount;

        for (let i = 0; i < count; i++) {
            const preset = PLAYER_PRESETS[i];
            const div = document.createElement('div');
            div.className = 'player-input-card';
            div.style.setProperty('--player-theme', preset.color);

            div.innerHTML = `
                <span class="player-avatar-badge">${preset.avatar}</span>
                <input 
                    type="text" 
                    class="player-name-input" 
                    id="pname-${i}" 
                    placeholder="Player ${i + 1}" 
                    value="${state.mode === 'solo' ? 'Player 1' : preset.name}"
                    maxlength="15"
                >
            `;
            el.playerInputsContainer.appendChild(div);
        }
    }

    function setupPlayersRoster() {
        const count = state.mode === 'solo' ? 1 : state.playerCount;
        state.players = [];

        for (let i = 0; i < count; i++) {
            const input = document.getElementById(`pname-${i}`);
            const customName = input && input.value.trim() ? input.value.trim() : `Player ${i + 1}`;
            const preset = PLAYER_PRESETS[i];

            state.players.push({
                id: i,
                name: customName,
                avatar: preset.avatar,
                color: preset.color,
                glow: preset.glow,
                score: 0,
                wins: 0
            });
        }
    }

    function getSelectedDifficulty() {
        const checked = document.querySelector('input[name="difficulty"]:checked');
        return checked ? checked.value : 'medium';
    }

    function getRandomNumber(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function launchGame() {
        state.difficulty = getSelectedDifficulty();
        const diffConfig = DIFFICULTIES[state.difficulty];

        state.min = diffConfig.min;
        state.max = diffConfig.max;
        
        const baseAttempts = diffConfig.attempts;
        state.maxAttempts = state.players.length > 2 ? Math.max(baseAttempts, state.players.length * 3) : baseAttempts;

        state.round = 1;

        el.lobbyScreen.classList.add('hidden');
        el.gameScreen.classList.remove('hidden');

        startRound();
    }

    function startRound() {
        state.attemptsLeft = state.maxAttempts;
        state.minBound = state.min;
        state.maxBound = state.max;
        state.secretNumber = getRandomNumber(state.min, state.max);
        state.guesses = [];
        state.isRoundOver = false;
        state.hintUsedCount = 0;

        // In multiplayer, starting player rotates each round
        state.currentTurnIndex = (state.round - 1) % state.players.length;

        if (window.confettiEngine) window.confettiEngine.stop();

        el.roundIndicator.textContent = `Round ${state.round}`;
        el.roundAttemptsLeft.textContent = state.attemptsLeft;

        el.guessInput.value = '';
        el.guessInput.min = state.min;
        el.guessInput.max = state.max;
        el.guessInput.placeholder = `${state.min} to ${state.max}`;
        el.guessInput.disabled = false;
        el.submitGuessBtn.disabled = false;

        el.hintBtn.disabled = false;
        el.hintDisplay.className = 'hint-callout hidden';
        el.hintDisplay.textContent = '';

        el.historyFeed.innerHTML = '<span class="no-history-text">No guesses yet. First player, step up!</span>';
        el.historyBadge.textContent = '0 guesses';

        el.roundModal.classList.add('hidden');

        renderScoreboard();
        updateActiveTurnUI();
        updateRangeVisualizer();

        const activePlayer = state.players[state.currentTurnIndex];
        showMessage(`Welcome to Round ${state.round}! Target is between ${state.min} and ${state.max}. ${activePlayer.name}, you go first!`, 'info');

        setTimeout(() => el.guessInput.focus(), 150);
    }

    function renderScoreboard() {
        el.playersScoreboard.innerHTML = '';

        state.players.forEach((p, idx) => {
            const card = document.createElement('div');
            const isTurn = idx === state.currentTurnIndex;

            card.className = `player-badge-card ${isTurn ? 'active-turn' : ''}`;
            card.style.setProperty('--player-color', p.color);
            card.style.setProperty('--player-glow', p.glow);

            card.innerHTML = `
                ${isTurn ? '<span class="turn-pill-tag">TURN</span>' : ''}
                <span class="p-avatar">${p.avatar}</span>
                <span class="p-name">${p.name}</span>
                <span class="p-score">${p.score} pts ${p.wins > 0 ? `• 🏆 ${p.wins}` : ''}</span>
            `;

            el.playersScoreboard.appendChild(card);
        });
    }

    function updateActiveTurnUI() {
        const p = state.players[state.currentTurnIndex];

        el.activePlayerAvatar.textContent = p.avatar;
        el.activePlayerTitle.textContent = `${p.name}'s Turn`;
        el.turnSubtitle.textContent = `Pick a number between ${state.minBound} and ${state.maxBound}!`;

        el.activeTurnBanner.style.setProperty('--player-color', p.color);
        el.guessInput.style.setProperty('--player-color', p.color);
        el.guessInput.style.setProperty('--player-glow', p.glow);
    }

    function updateRangeVisualizer() {
        const totalSpan = state.max - state.min;
        const leftPercent = ((state.minBound - state.min) / totalSpan) * 100;
        const widthPercent = ((state.maxBound - state.minBound) / totalSpan) * 100;

        el.rangeMinLabel.textContent = state.minBound;
        el.rangeMaxLabel.textContent = state.maxBound;
        el.rangeCurrentSpan.textContent = `${state.minBound} — ${state.maxBound}`;

        el.rangeProgressBar.style.left = `${Math.max(0, leftPercent)}%`;
        el.rangeProgressBar.style.width = `${Math.min(100, Math.max(3, widthPercent))}%`;
    }

    function showMessage(text, type = 'info') {
        el.messageBox.textContent = text;
        el.messageBox.className = `message-banner ${type}`;
    }

    function triggerShake() {
        el.guessInput.classList.remove('shake');
        void el.guessInput.offsetWidth;
        el.guessInput.classList.add('shake');
    }

    function processGuess() {
        if (state.isRoundOver) return;

        const rawValue = el.guessInput.value.trim();
        const guess = parseInt(rawValue, 10);
        const currentPlayer = state.players[state.currentTurnIndex];

        if (rawValue === '' || isNaN(guess)) {
            triggerShake();
            if (window.soundEngine) window.soundEngine.playError();
            showMessage(`⚠️ ${currentPlayer.name}, please enter a valid number!`, 'warning');
            return;
        }

        if (guess < state.min || guess > state.max) {
            triggerShake();
            if (window.soundEngine) window.soundEngine.playError();
            showMessage(`⚠️ ${currentPlayer.name}, guess must be between ${state.min} and ${state.max}!`, 'warning');
            return;
        }

        if (state.guesses.some(g => g.number === guess)) {
            triggerShake();
            if (window.soundEngine) window.soundEngine.playError();
            showMessage(`⚠️ ${guess} was already guessed! Try another number.`, 'warning');
            return;
        }

        state.attemptsLeft--;
        el.roundAttemptsLeft.textContent = state.attemptsLeft;

        if (guess === state.secretNumber) {
            handleRoundVictory(currentPlayer, guess);
            return;
        }

        let direction = '';
        if (guess < state.secretNumber) {
            direction = 'low';
            if (guess >= state.minBound) {
                state.minBound = guess + 1;
            }
            if (window.soundEngine) window.soundEngine.playHigher();
            showMessage(`📉 Too low, ${currentPlayer.name}! Target is higher than ${guess}.`, 'low');
        } else {
            direction = 'high';
            if (guess <= state.maxBound) {
                state.maxBound = guess - 1;
            }
            if (window.soundEngine) window.soundEngine.playLower();
            showMessage(`📈 Too high, ${currentPlayer.name}! Target is lower than ${guess}.`, 'high');
        }

        recordHistory(currentPlayer, guess, direction);
        updateRangeVisualizer();

        if (state.attemptsLeft <= 0) {
            handleRoundDraw();
            return;
        }

        state.currentTurnIndex = (state.currentTurnIndex + 1) % state.players.length;
        renderScoreboard();
        updateActiveTurnUI();

        el.guessInput.value = '';
        el.guessInput.focus();
    }

    function recordHistory(player, number, direction) {
        if (state.guesses.length === 0) {
            el.historyFeed.innerHTML = '';
        }

        state.guesses.push({ player, number, direction });

        const chip = document.createElement('span');
        const icon = direction === 'low' ? '⬆️' : direction === 'high' ? '⬇️' : '🎯';
        const label = direction === 'low' ? 'Too Low' : direction === 'high' ? 'Too High' : 'Correct!';

        chip.className = `history-chip ${direction}`;
        chip.innerHTML = `${player.avatar} <strong>${player.name}: ${number}</strong> <small>(${icon} ${label})</small>`;
        el.historyFeed.prepend(chip);

        el.historyBadge.textContent = `${state.guesses.length} ${state.guesses.length === 1 ? 'guess' : 'guesses'}`;
    }

    function handleRoundVictory(winner, winningNumber) {
        state.isRoundOver = true;
        el.guessInput.disabled = true;
        el.submitGuessBtn.disabled = true;

        recordHistory(winner, winningNumber, 'correct');
        updateRangeVisualizer();

        const points = (state.attemptsLeft + 1) * 100 * DIFFICULTIES[state.difficulty].multiplier;
        winner.score += points;
        winner.wins += 1;

        if (window.soundEngine) window.soundEngine.playVictory();
        if (window.confettiEngine) window.confettiEngine.start(4500, 120);

        showMessage(`🎉 DIRECT HIT! ${winner.name} cracked the code (${winningNumber})!`, 'success');
        renderScoreboard();

        setTimeout(() => {
            openRoundModal(winner, winningNumber, points);
        }, 800);
    }

    function handleRoundDraw() {
        state.isRoundOver = true;
        el.guessInput.disabled = true;
        el.submitGuessBtn.disabled = true;

        if (window.soundEngine) window.soundEngine.playDefeat();
        showMessage(`💥 Out of attempts! The secret number was ${state.secretNumber}.`, 'high');

        setTimeout(() => {
            openRoundModal(null, state.secretNumber, 0);
        }, 800);
    }

    function openRoundModal(winner, secret, pointsEarned) {
        if (winner) {
            el.modalCelebrationIcon.textContent = '🏆';
            el.modalHeading.textContent = `${winner.name} Wins Round ${state.round}!`;
            el.modalSubheading.textContent = `${winner.avatar} Guessed the secret number ${secret} correctly! (+${pointsEarned} pts)`;
        } else {
            el.modalCelebrationIcon.textContent = '⏱️';
            el.modalHeading.textContent = `Round ${state.round} Over!`;
            el.modalSubheading.textContent = `Nobody guessed it! The secret number was ${secret}.`;
        }

        const sorted = [...state.players].sort((a, b) => b.score - a.score || b.wins - a.wins);
        el.modalLeaderboard.innerHTML = '';

        sorted.forEach((p, rank) => {
            const row = document.createElement('div');
            row.className = `leaderboard-row ${rank === 0 ? 'rank-1' : ''}`;
            const medal = rank === 0 ? '🥇' : rank === 1 ? '🥈' : rank === 2 ? '🥉' : `#${rank + 1}`;

            row.innerHTML = `
                <span>${medal} ${p.avatar} ${p.name}</span>
                <span>${p.score} pts ${p.wins > 0 ? `(${p.wins} wins)` : ''}</span>
            `;
            el.modalLeaderboard.appendChild(row);
        });

        el.roundModal.classList.remove('hidden');
    }

    function handleHint() {
        if (state.isRoundOver) return;
        state.hintUsedCount++;

        let hint = '';
        if (state.hintUsedCount === 1) {
            const isEven = state.secretNumber % 2 === 0;
            hint = `Hint 1: The secret number is ${isEven ? 'EVEN' : 'ODD'}.`;
        } else if (state.hintUsedCount === 2) {
            if (state.secretNumber % 5 === 0) {
                hint = `Hint 2: The secret number is a multiple of 5.`;
            } else if (state.secretNumber % 3 === 0) {
                hint = `Hint 2: The secret number is a multiple of 3.`;
            } else {
                hint = `Hint 2: The secret number is NOT divisible by 3 or 5.`;
            }
        } else {
            const mid = Math.round((state.minBound + state.maxBound) / 2);
            if (state.secretNumber >= mid) {
                hint = `Hint 3: The secret number lies between ${mid} and ${state.maxBound}.`;
            } else {
                hint = `Hint 3: The secret number lies between ${state.minBound} and ${mid}.`;
            }
            el.hintBtn.disabled = true;
        }

        if (window.soundEngine) window.soundEngine.playHint();
        el.hintDisplay.textContent = hint;
        el.hintDisplay.classList.remove('hidden');
    }

    // Event Listeners
    el.modeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const mode = btn.getAttribute('data-gamemode');
            if (mode === state.mode) return;

            el.modeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.mode = mode;

            if (mode === 'solo') {
                el.playerCountGroup.classList.add('hidden');
            } else {
                el.playerCountGroup.classList.remove('hidden');
            }

            renderPlayerInputs();
            if (window.soundEngine) window.soundEngine.playClick();
        });
    });

    el.playerCountPills.forEach(pill => {
        pill.addEventListener('click', () => {
            const count = parseInt(pill.getAttribute('data-count'), 10);
            if (count === state.playerCount) return;

            el.playerCountPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            state.playerCount = count;

            renderPlayerInputs();
            if (window.soundEngine) window.soundEngine.playClick();
        });
    });

    el.startGameBtn.addEventListener('click', () => {
        if (window.soundEngine) window.soundEngine.playClick();
        setupPlayersRoster();
        launchGame();
    });

    el.leaveGameBtn.addEventListener('click', () => {
        if (confirm('Leave current game and return to player setup?')) {
            if (window.soundEngine) window.soundEngine.playClick();
            if (window.confettiEngine) window.confettiEngine.stop();
            el.roundModal.classList.add('hidden');
            el.gameScreen.classList.add('hidden');
            el.lobbyScreen.classList.remove('hidden');
        }
    });

    el.restartRoundBtn.addEventListener('click', () => {
        if (window.soundEngine) window.soundEngine.playClick();
        startRound();
    });

    el.modalNextRoundBtn.addEventListener('click', () => {
        if (window.soundEngine) window.soundEngine.playClick();
        state.round++;
        startRound();
    });

    el.modalFinishMatchBtn.addEventListener('click', () => {
        if (window.soundEngine) window.soundEngine.playClick();
        el.roundModal.classList.add('hidden');
        el.gameScreen.classList.add('hidden');
        el.lobbyScreen.classList.remove('hidden');
    });

    el.guessForm.addEventListener('submit', (e) => {
        e.preventDefault();
        processGuess();
    });

    el.hintBtn.addEventListener('click', handleHint);

    function updateSoundBtn() {
        if (window.soundEngine) {
            el.soundBtn.textContent = window.soundEngine.isMuted ? '🔇' : '🔊';
        }
    }
    el.soundBtn.addEventListener('click', () => {
        if (window.soundEngine) {
            window.soundEngine.toggleMute();
            updateSoundBtn();
            if (!window.soundEngine.isMuted) window.soundEngine.playClick();
        }
    });
    updateSoundBtn();

    window.addEventListener('keydown', (e) => {
        if ((e.key === 'r' || e.key === 'R') && !el.gameScreen.classList.contains('hidden') && document.activeElement !== el.guessInput) {
            startRound();
        }
    });

    renderPlayerInputs();
})();