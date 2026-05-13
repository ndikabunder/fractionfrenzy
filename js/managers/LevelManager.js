/**
 * LevelManager — Handles level progression, difficulty scaling,
 * fall speed, and scoring.
 */
class LevelManager {
    constructor() {
        this.reset();
    }

    reset() {
        this.level = 1;
        this.score = 0;
        this.linesCleared = 0;
        this.totalLinesCleared = 0;
        this.linesPerLevel = 6;      // Faster level progression
        this.baseSpeed = 160;        // Faster initial speed (was 100)
        this.speedIncrement = 25;    // Steeper difficulty curve (was 15)
        this.highScores = this.loadHighScores();
    }

    /**
     * Get current fall speed based on level.
     * @returns {number} Fall speed in pixels/second
     */
    getFallSpeed() {
        return this.baseSpeed + (this.level - 1) * this.speedIncrement;
    }

    /**
     * Award points for clearing blocks.
     * @param {number} integerValue - The integer value formed
     * @param {number} simultaneousClears - Number of simultaneous clears
     * @param {number} comboMultiplier - Combo multiplier from consecutive clears
     * @returns {number} Points awarded
     */
    addScore(integerValue, simultaneousClears = 1, comboMultiplier = 1) {
        const basePoints = integerValue * 10;
        let multiplier = 1;
        if (simultaneousClears === 2) multiplier = 2;
        else if (simultaneousClears >= 3) multiplier = 3;

        const points = Math.floor(basePoints * multiplier * this.level * comboMultiplier);
        this.score += points;
        return points;
    }

    /**
     * Register cleared lines and check for level up.
     * @param {number} lines - Number of lines cleared
     * @returns {boolean} True if leveled up
     */
    addLines(lines) {
        this.linesCleared += lines;
        this.totalLinesCleared += lines;

        if (this.linesCleared >= this.linesPerLevel) {
            this.linesCleared -= this.linesPerLevel;
            this.level++;
            return true; // Leveled up
        }
        return false;
    }

    /**
     * Get lines remaining until next level.
     */
    getLinesUntilNextLevel() {
        return this.linesPerLevel - this.linesCleared;
    }

    /**
     * Load high scores from localStorage.
     * @returns {Array<{name: string, score: number}>}
     */
    loadHighScores() {
        try {
            const data = localStorage.getItem('fractionFrenzy_highScores');
            return data ? JSON.parse(data) : [];
        } catch (e) {
            return [];
        }
    }

    /**
     * Save a new high score.
     * @param {string} name - Player initials (3 chars)
     * @param {number} score
     */
    saveHighScore(name, score) {
        this.highScores.push({ name, score });
        this.highScores.sort((a, b) => b.score - a.score);
        this.highScores = this.highScores.slice(0, 5); // Keep top 5
        try {
            localStorage.setItem('fractionFrenzy_highScores', JSON.stringify(this.highScores));
        } catch (e) {
            console.warn('Could not save high scores:', e);
        }
    }

    /**
     * Check if a score qualifies for the high score list.
     */
    isHighScore(score) {
        if (this.highScores.length < 5) return true;
        return score > this.highScores[this.highScores.length - 1].score;
    }
}
