# Fraction Frenzy Development Task List

## Phase 1: Project Setup & Infrastructure
- [x] **Initialize Phaser 3 project**  
  Set up basic Phaser 3 project structure with index.html, main.js, and asset folders  
  *Status: done | Priority: high*  
  *Notes: Using Phaser 3.80.1 CDN, procedural textures (no external assets)*

- [x] **Create basic scene structure**  
  Implement Boot, Preload, MainMenu, and Game scenes  
  *Status: done | Priority: high*  
  *Notes: All 4 scenes implemented with transitions and fade effects*

- [x] **Configure physics system**  
  Set up Arcade Physics for block movement and collision detection  
  *Status: done | Priority: high*  
  *Notes: Using custom grid-based collision instead of Arcade physics bodies*

## Phase 2: Block Mechanics Foundation
- [x] **Implement falling block system**  
  Create blocks that fall from top of screen at steady speed  
  *Status: done | Priority: high*  
  *Notes: Timer-based falling with configurable speed per level*

- [x] **Add horizontal block movement**  
  Enable left/right arrow key control for falling blocks  
  *Status: done | Priority: high*  
  *Notes: With key repeat delay for smooth movement*

- [x] **Implement block locking mechanism**  
  Blocks lock in place when hitting bottom or another block  
  *Status: done | Priority: high*  
  *Notes: Snaps to 65px grid (6x10 layout) with pulse animation on lock*

- [x] **Create block spawner**  
  Randomly generate new blocks at top center with varying fractions  
  *Status: done | Priority: high*  
  *Notes: Level-based fraction complexity via Fraction.random() with family grouping*

## Phase 3: Fraction Logic System
- [x] **Build Fraction.js helper class**  
  Create reusable fraction handling with methods for add(), simplify(), toMixedNumber()  
  *Status: done | Priority: high*  
  *Notes: Full GCD/LCM, simplification, mixed numbers, level-based random, complementary spawn*

- [x] **Integrate fraction values with blocks**  
  Attach fraction objects to each block sprite  
  *Status: done | Priority: high*  
  *Notes: Text overlay + pie chart visualization on each block*

- [x] **Implement fraction addition logic**  
  System correctly sums fractions when blocks collide vertically  
  *Status: done | Priority: high*  
  *Notes: Uses Fraction.add() with auto-simplification*

- [x] **Add mixed number conversion**  
  Convert improper fractions to whole + fraction (e.g. 5/4 → 1 1/4)  
  *Status: done | Priority: high*  
  *Notes: toMixedNumber(), getWholePart(), getRemainder() implemented*

- [x] **Implement denominator family grouping**  
  Denominators grouped by compatibility for intuitive mental math  
  *Status: done | Priority: high*  
  *Notes: L1=[2,4], L2=[2,3,6], L3=[2,4,8], L4=[2,3,4,6], L5=[2,3,4,6,8], L6+=[2,3,4,5,6,8,10]*

- [x] **Add complementary spawn bias**  
  35% chance to spawn a fraction that completes an existing stack  
  *Status: done | Priority: high*  
  *Notes: generateSmartFraction() checks all columns, uses Fraction.randomComplementary()*

- [x] **Cap numerator by level**  
  Limit numerator size at lower levels for easier fractions  
  *Status: done | Priority: high*  
  *Notes: L1=50%, L2=60%, L3-4=75%, L5=85%, L6+=100% of denominator*

## Phase 4: Collision & Gameplay Mechanics
- [x] **Detect vertical block collisions**  
  Identify when falling block lands on another block  
  *Status: done | Priority: high*  
  *Notes: Grid-based collision via GridManager.canMoveTo()*

- [x] **Implement fraction exact-match logic**  
  When blocks stack physically, calculate total sum of contiguous stack  
  *Status: done | Priority: high*  
  *Notes: Only clears if exact integer (Perfect Match), otherwise stacks physically*

- [x] **Handle integer formation & chain reactions**  
  Remove blocks and award points when sum equals exactly a whole number  
  *Status: done | Priority: high*  
  *Notes: Settles floating blocks and checks for chain reactions*

- [x] **Manage overflow fractions**  
  When sum > whole number, stack is blocked/inactive until cleared  
  *Status: done | Priority: high*  
  *Notes: Blocks stack physically like Tetris, no automatic remainder merging*

- [x] **Implement game over condition**  
  End game when blocks stack to top of screen  
  *Status: done | Priority: high*  
  *Notes: Checks top 2 rows, shows game over overlay with score*

- [x] **Implement wildcard block system**  
  ★ block that auto-becomes the needed fraction to complete integer  
  *Status: done | Priority: medium*  
  *Notes: 8% spawn chance at level 3+. Yellow tint, ★ label. Auto-resolves on merge check.*

- [x] **Implement column lock system**  
  Lock one column temporarily at high levels  
  *Status: done | Priority: medium*  
  *Notes: Level 9+, ~6% chance after clear. Locks non-center column for 5 blocks. Red overlay + ✕.*

## Phase 5: Visual Feedback & Effects
- [x] **Create fraction visualization system**  
  Replace text overlays with simple pie chart graphics  
  *Status: done | Priority: medium*  
  *Notes: Pie chart drawn via Phaser.Graphics slice() on each block (65x65px)*  

- [x] **Add successful merge effects**  
  Particle burst + sound when blocks clear  
  *Status: done | Priority: medium*  
  *Notes: Orange/white particle burst + score popup animation*  

- [x] **Implement incorrect merge feedback**  
  Screen shake + low sound ONLY when stack overflows (>1)  
  *Status: done | Priority: medium*  
  *Notes: Camera shake + Error SFX on overflow*  

- [x] **Add active stack visual guides**  
  Golden outline and Sum label on active stacks  
  *Status: done | Priority: medium*  
  *Notes: Dim inactive/overflowed blocks. Fixed bug where non-contiguous blocks were visually merged.*

- [x] **Add progress bar under stacks**  
  Color-coded bar showing how close stack is to 1  
  *Status: done | Priority: medium*  
  *Notes: Blue (<60%) → Gold (60-90%) → Green (>90%). Hidden if at grid bottom boundary.*

- [x] **Design block lock-in animation**  
  Brief scale pulse when blocks settle  
  *Status: done | Priority: low*  
  *Notes: 1.12x scale for 80ms with Quad.easeOut*  

## Phase 6: Progression & Difficulty
- [x] **Build level manager**  
  Track current level, increase fall speed every 6 lines cleared  
  *Status: done | Priority: medium*  
  *Notes: 160px/s base + 25px/s per level, LevelManager class*  

- [x] **Implement fraction complexity scaling**  
  Level 1-6+ with denominator family grouping  
  *Status: done | Priority: medium*  
  *Notes: Families ensure LCM stays small. L1=[2,4], L2=[2,3,6], etc.*  

- [x] **Add line clear counter**  
  Track cleared lines for level progression  
  *Status: done | Priority: medium*  
  *Notes: Displayed in HUD (landscape), triggers level up at 6 lines*  

- [x] **Create bonus system**  
  Award extra points for clearing multiple lines at once  
  *Status: done | Priority: low*  
  *Notes: 1x/2x/3x multiplier in LevelManager.addScore()*  

- [x] **Implement combo timer system**  
  Consecutive clears within 3 seconds get multiplier bonus  
  *Status: done | Priority: medium*  
  *Notes: Level 4+. 2nd clear=x1.5, 3rd+=x2. Visual "🔥 COMBO" text. Resets after 3s idle.*

- [x] **Implement bonus multiplier event**  
  Timed x3 score event every 35-50 seconds  
  *Status: done | Priority: medium*  
  *Notes: "⚡ BONUS ×3 ⚡" inside grid top, lasts 10s, pulses red. Stacks with combo.*

## Phase 7: User Interface Systems
- [x] **Design persistent HUD**  
  Show score, level, lines cleared, and next block preview  
  *Status: done | Priority: medium*  
  *Notes: Landscape: left panel (hint+power-ups) + right panel (score/level/lines/next/speed). Portrait: top bar [Next|Score|Level|Hint] + bottom power-up bar.*  

- [x] **Implement start/restart screens**  
  Main menu with start button and game over screen with final score  
  *Status: done | Priority: medium*  
  *Notes: Animated main menu + polished game over overlay with stats summary (Score/Level/Clears/Best Combo), confetti particles on new high score, responsive panel width*  

- [x] **Add tutorial scene (hands-on)**  
  Interactive mini-game tutorial shown before starting the game  
  *Status: done | Priority: medium*  
  *Notes: Tutorial is played like gameplay (move, drop, clear, overflow) with SFX and subtle particles*  

- [x] **Add hint system**  
  Limited hints to suggest the best column for the current block  
  *Status: done | Priority: medium*  
  *Notes: SPACE to use hint, 3 hints per level, resets on level up; hint arrow appears inside the grid*  

- [x] **Add mobile gesture controls**  
  Allow playing on mobile without virtual D-pad  
  *Status: done | Priority: medium*  
  *Notes: Tap left/right side to move; swipe left/right to move; swipe down to drop*  

- [x] **Implement sound/music controls & audio**  
  Load BGM and SFX (Move, Drop, Clear, Error, LevelUp, GameOver)  
  *Status: done | Priority: high*  
  *Notes: Assets loaded from assets/audio/*

- [x] **Implement power-up system**  
  4 power-ups earned every 5 clears, usable via keys or tap  
  *Status: done | Priority: medium*  
  *Notes: Hammer(1)=destroy top block, Freeze(2)=pause 5s, Shuffle(3)=randomize grid, Sniper(4)=complement next block. First-time tutorial popup with description.*

- [x] **Implement achievement system**  
  10 achievements tracked in localStorage with popup notifications  
  *Status: done | Priority: low*  
  *Notes: First Clear, Stacker(5), Fraction Master(15), Unstoppable(30), Combo Starter, Combo King, Halfway There(L5), Veteran(L10), High Scorer(500), Score Legend(2000). Popup inside grid top.*

## Phase 8: Polish & Optimization
- [x] **Refine block locking precision**  
  Ensure blocks snap cleanly to grid without overlap  
  *Status: done | Priority: high*  
  *Notes: Grid snap on lock via colToPixel/rowToPixel*  

- [x] **Optimize collision detection**  
  Reduce unnecessary physics checks as block count increases  
  *Status: done | Priority: medium*  
  *Notes: Grid-based O(1) lookups instead of physics overlap*  

- [x] **Balance scoring and progression**  
  Playtest to adjust points, speed increases, and fraction distribution  
  *Status: done | Priority: medium*  
  *Notes: Level multiplier + combo multiplier + bonus event multiplier. Denominator families for intuitive math.*  

- [x] **Add save/load for high scores**  
  Store top 5 scores in localStorage with player initials  
  *Status: done | Priority: low*  
  *Notes: LevelManager handles localStorage read/write*  

- [x] **Performance optimization**  
  Target 60fps on low-end devices  
  *Status: done | Priority: low*  
  *Notes: Procedural textures, grid-based collision, 60fps target*  

- [x] **Add favicon and app icon**  
  Set game icon for browser tab and mobile bookmark  
  *Status: done | Priority: medium*  
  *Notes: assets/image/Icon.png used as favicon + apple-touch-icon in index.html*

- [x] **Polish game over screen**  
  Stats summary with Score/Level/Clears/Best Combo + confetti on high score  
  *Status: done | Priority: medium*  
  *Notes: Responsive panel (min 400px or width-40). 3-column stats layout. Gold border + confetti particles (5 bursts, 6 colors, gravity) on new high score. Works on mobile and desktop.*

## Phase 9: Responsive Mobile & Desktop Layout
- [x] **Implement dual-mode portrait/landscape layout**  
  Game auto-detects orientation and builds appropriate UI layout  
  *Status: done | Priority: high*  
  *Notes: MainMenu + Tutorial restart on orientation change; GameScene preserves state*  

- [x] **Adaptive HUD for portrait mode**  
  Top bar [Next|Score|Level|Hint] + power-up bar below grid  
  *Status: done | Priority: high*  
  *Notes: Removed LINES/SPEED/NEXT LVL from portrait (not actionable). Power-up icons tappable with count above.*  

- [x] **Adaptive HUD for landscape mode**  
  Left panel (hint + power-ups vertical) + right panel (stats)  
  *Status: done | Priority: high*  
  *Notes: Left panel vertically centered with background, 80px spacing. Right panel: score/level/lines/next/speed.*

- [x] **Dynamic block/cell sizing**  
  CELL and block sprite scale calculated from viewport dimensions  
  *Status: done | Priority: high*  
  *Notes: Portrait: margin 8px, safeTop 20px, botHudH 65px. Landscape CELL capped at 65px.*  

- [x] **Full-viewport CSS + Phaser RESIZE mode**  
  Canvas fills entire screen without hardcoded width/height  
  *Status: done | Priority: high*  
  *Notes: CSS #game-container position:fixed 100vw/100vh with radial gradient background; Phaser Scale.RESIZE*  

## Milestone Checkpoints
- [x] **Milestone 1: Basic Falling Blocks**  
  Blocks fall, move left/right, lock to grid (End of Phase 2)  

- [x] **Milestone 2: Functional Fraction Math**  
  Blocks correctly add fractions and clear on integers (End of Phase 4)  

- [x] **Milestone 3: Complete Gameplay Loop**  
  Levels, scoring, win/lose conditions working (End of Phase 6)  

- [x] **Milestone 4: Polished Prototype**  
  All core systems complete with placeholder art (End of Phase 8)  

- [x] **Milestone 5: Asset-Integrated Release**  
  Custom audio assets swapped in, UI modernized, gameplay balanced  

- [x] **Milestone 6: Responsive Fullscreen Release**  
  Portrait mobile + landscape desktop dual-mode layout implemented  

- [x] **Milestone 7: Gameplay Depth Update**  
  Combo timer, power-ups, wildcard blocks, bonus events, achievements, column lock, smart fraction spawning, progress bars  

---

*Update task statuses as you progress. All tasks begin as pending.  
High priority tasks should be completed before moving to medium/low priority items.*
