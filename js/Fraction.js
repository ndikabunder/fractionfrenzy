/**
 * Fraction.js — Reusable fraction math utility class for Fraction Frenzy.
 * Handles addition, simplification, mixed number conversion, and display.
 */
class Fraction {
    /**
     * @param {number} numerator
     * @param {number} denominator
     */
    constructor(numerator, denominator) {
        if (denominator === 0) throw new Error('Denominator cannot be zero');
        this.numerator = numerator;
        this.denominator = denominator;
        this.simplify();
    }

    /**
     * Greatest Common Divisor using Euclidean algorithm.
     */
    static gcd(a, b) {
        a = Math.abs(a);
        b = Math.abs(b);
        while (b) {
            [a, b] = [b, a % b];
        }
        return a;
    }

    /**
     * Least Common Multiple.
     */
    static lcm(a, b) {
        return Math.abs(a * b) / Fraction.gcd(a, b);
    }

    /**
     * Simplify the fraction in-place.
     * @returns {Fraction} this
     */
    simplify() {
        const g = Fraction.gcd(this.numerator, this.denominator);
        this.numerator = this.numerator / g;
        this.denominator = this.denominator / g;
        // Keep denominator positive
        if (this.denominator < 0) {
            this.numerator = -this.numerator;
            this.denominator = -this.denominator;
        }
        return this;
    }

    /**
     * Add another fraction to this one.
     * @param {Fraction} other
     * @returns {Fraction} new Fraction representing the sum
     */
    add(other) {
        const lcm = Fraction.lcm(this.denominator, other.denominator);
        const num = this.numerator * (lcm / this.denominator) +
                    other.numerator * (lcm / other.denominator);
        return new Fraction(num, lcm);
    }

    /**
     * Subtract another fraction from this one.
     * @param {Fraction} other
     * @returns {Fraction}
     */
    subtract(other) {
        const lcm = Fraction.lcm(this.denominator, other.denominator);
        const num = this.numerator * (lcm / this.denominator) -
                    other.numerator * (lcm / other.denominator);
        return new Fraction(num, lcm);
    }

    /**
     * Check if this fraction equals a whole number.
     * @returns {boolean}
     */
    isInteger() {
        return this.numerator % this.denominator === 0;
    }

    /**
     * Get the integer value (only valid when isInteger() is true).
     * @returns {number}
     */
    toInteger() {
        return this.numerator / this.denominator;
    }

    /**
     * Get the decimal value of this fraction.
     * @returns {number}
     */
    toDecimal() {
        return this.numerator / this.denominator;
    }

    /**
     * Convert to mixed number representation.
     * @returns {{ whole: number, numerator: number, denominator: number }}
     */
    toMixedNumber() {
        const whole = Math.floor(this.numerator / this.denominator);
        const remainder = this.numerator % this.denominator;
        return {
            whole: whole,
            numerator: remainder,
            denominator: this.denominator
        };
    }

    /**
     * Get the whole-number part (floor of the value).
     * @returns {number}
     */
    getWholePart() {
        return Math.floor(this.numerator / this.denominator);
    }

    /**
     * Get the fractional remainder after extracting whole parts.
     * @returns {Fraction}
     */
    getRemainder() {
        const remainder = this.numerator % this.denominator;
        if (remainder === 0) return null;
        return new Fraction(remainder, this.denominator);
    }

    /**
     * Clone this fraction.
     * @returns {Fraction}
     */
    clone() {
        return new Fraction(this.numerator, this.denominator);
    }

    /**
     * Display as string, e.g. "1/2", "3/4", "1".
     * @returns {string}
     */
    toString() {
        if (this.denominator === 1) return `${this.numerator}`;
        return `${this.numerator}/${this.denominator}`;
    }

    /**
     * Check if fraction value is greater than a given number.
     * @param {number} value
     * @returns {boolean}
     */
    isGreaterThan(value) {
        return this.toDecimal() > value;
    }

    /**
     * Generate a random fraction appropriate for a given level.
     * Uses "family" grouping — denominators within each level are multiples
     * of each other, making mental math intuitive.
     * @param {number} level - Current game level (1-based)
     * @returns {Fraction}
     */
    static random(level) {
        // Denominator families: each group contains denominators that are
        // multiples of each other, so LCM stays small and mental math is easy.
        let denominators;
        let maxNumeratorRatio; // Cap numerator at this fraction of denominator

        if (level <= 1) {
            // Family: powers of 2 only
            denominators = [2, 4];
            maxNumeratorRatio = 0.5; // Only 1/2, 1/4, 2/4(=1/2) — very simple
        } else if (level === 2) {
            // Family: 2, 3, 6 (LCM = 6)
            denominators = [2, 3, 6];
            maxNumeratorRatio = 0.6; // e.g. 1/2, 1/3, 2/3, 1/6, 2/6, 3/6
        } else if (level === 3) {
            // Family: 2, 4, 8 (powers of 2)
            denominators = [2, 4, 8];
            maxNumeratorRatio = 0.75; // Up to 3/4, 5/8, etc.
        } else if (level === 4) {
            // Family: 2, 3, 4, 6 (LCM = 12, but combinations are intuitive)
            denominators = [2, 3, 4, 6];
            maxNumeratorRatio = 0.75;
        } else if (level === 5) {
            // Expand: 2, 3, 4, 6, 8
            denominators = [2, 3, 4, 6, 8];
            maxNumeratorRatio = 0.85;
        } else {
            // Full mix for experts: 2, 3, 4, 5, 6, 8, 10
            denominators = [2, 3, 4, 5, 6, 8, 10];
            maxNumeratorRatio = 1.0; // Full range
        }

        const denom = denominators[Math.floor(Math.random() * denominators.length)];
        // Cap numerator based on level difficulty
        const maxNumer = Math.max(1, Math.floor((denom - 1) * maxNumeratorRatio));
        const numer = Math.floor(Math.random() * maxNumer) + 1;
        return new Fraction(numer, denom);
    }

    /**
     * Generate a fraction that complements an existing stack sum to reach 1.
     * Used by the "smart spawn" system to occasionally give helpful pieces.
     * @param {Fraction} stackSum - Current sum of a stack (must be < 1)
     * @param {number} level - Current game level
     * @returns {Fraction|null} Complementary fraction, or null if not possible
     */
    static randomComplementary(stackSum, level) {
        if (!stackSum || stackSum.toDecimal() >= 1 || stackSum.toDecimal() <= 0) return null;

        // The complement needed to reach exactly 1
        const complement = new Fraction(
            stackSum.denominator - stackSum.numerator,
            stackSum.denominator
        );

        // Only return if the complement is a proper fraction (0 < x < 1)
        if (complement.numerator <= 0 || complement.numerator >= complement.denominator) return null;

        // Check if this complement's denominator fits the current level's pool
        let denominators;
        if (level <= 1) denominators = [2, 4];
        else if (level === 2) denominators = [2, 3, 6];
        else if (level === 3) denominators = [2, 4, 8];
        else if (level === 4) denominators = [2, 3, 4, 6];
        else if (level === 5) denominators = [2, 3, 4, 6, 8];
        else denominators = [2, 3, 4, 5, 6, 8, 10];

        // Accept if the simplified complement's denominator is in the pool
        if (denominators.includes(complement.denominator)) {
            return complement;
        }

        return null;
    }
}
