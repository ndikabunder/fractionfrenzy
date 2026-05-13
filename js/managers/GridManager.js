/**
 * GridManager — Manages the logical grid for block placement,
 * collision detection, and line clearing.
 */
class GridManager {
    /**
     * @param {number} cols - Number of columns
     * @param {number} rows - Number of rows
     * @param {number} cellSize - Size of each cell in pixels
     * @param {number} offsetX - Grid X offset from screen left
     * @param {number} offsetY - Grid Y offset from screen top
     */
    constructor(cols, rows, cellSize, offsetX, offsetY) {
        this.cols = cols;
        this.rows = rows;
        this.cellSize = cellSize;
        this.offsetX = offsetX;
        this.offsetY = offsetY;
        // 2D array: null = empty, otherwise holds block reference
        this.grid = [];
        for (let r = 0; r < rows; r++) {
            this.grid[r] = new Array(cols).fill(null);
        }
    }

    /**
     * Convert pixel X to grid column.
     */
    pixelToCol(x) {
        return Math.round((x - this.offsetX) / this.cellSize);
    }

    /**
     * Convert pixel Y to grid row.
     */
    pixelToRow(y) {
        return Math.round((y - this.offsetY) / this.cellSize);
    }

    /**
     * Convert grid column to pixel X (center of cell).
     */
    colToPixel(col) {
        return this.offsetX + col * this.cellSize;
    }

    /**
     * Convert grid row to pixel Y (center of cell).
     */
    rowToPixel(row) {
        return this.offsetY + row * this.cellSize;
    }

    /**
     * Check if a grid position is valid and empty.
     */
    isValidAndEmpty(col, row) {
        if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return false;
        return this.grid[row][col] === null;
    }

    /**
     * Check if a grid position is within bounds.
     */
    isInBounds(col, row) {
        return col >= 0 && col < this.cols && row >= 0 && row < this.rows;
    }

    /**
     * Place a block reference at a grid position.
     */
    placeBlock(col, row, blockRef) {
        if (this.isInBounds(col, row)) {
            this.grid[row][col] = blockRef;
        }
    }

    /**
     * Remove block from grid position.
     */
    removeBlock(col, row) {
        if (this.isInBounds(col, row)) {
            this.grid[row][col] = null;
        }
    }

    /**
     * Get block at grid position.
     */
    getBlock(col, row) {
        if (!this.isInBounds(col, row)) return undefined;
        return this.grid[row][col];
    }

    /**
     * Check if the block can move to the given grid position.
     */
    canMoveTo(col, row) {
        return this.isInBounds(col, row) && this.grid[row][col] === null;
    }

    /**
     * Check if any blocks are in the "game over" zone (top rows).
     * @param {number} topRows - Number of rows from top to check (default 1)
     */
    isGameOver(topRows = 1) {
        for (let r = 0; r < topRows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (this.grid[r][c] !== null) return true;
            }
        }
        return false;
    }

    /**
     * Check for full rows (all columns filled).
     * @returns {number[]} Array of row indices that are full
     */
    getFullRows() {
        const fullRows = [];
        for (let r = 0; r < this.rows; r++) {
            let full = true;
            for (let c = 0; c < this.cols; c++) {
                if (this.grid[r][c] === null) {
                    full = false;
                    break;
                }
            }
            if (full) fullRows.push(r);
        }
        return fullRows;
    }

    /**
     * Clear a row and shift everything above down.
     * @param {number} row - Row index to clear
     * @returns {Array} Array of block references that were in the cleared row
     */
    clearRow(row) {
        const cleared = this.grid[row].filter(b => b !== null);
        // Shift rows above down by one
        for (let r = row; r > 0; r--) {
            this.grid[r] = [...this.grid[r - 1]];
        }
        this.grid[0] = new Array(this.cols).fill(null);
        return cleared;
    }

    /**
     * Reset the entire grid.
     */
    reset() {
        for (let r = 0; r < this.rows; r++) {
            this.grid[r] = new Array(this.cols).fill(null);
        }
    }

    /**
     * Get the lowest empty row in a given column (for drop preview).
     */
    getLowestEmptyRow(col) {
        for (let r = this.rows - 1; r >= 0; r--) {
            if (this.grid[r][col] === null) return r;
        }
        return -1; // Column is full
    }
}
