import { museumArtifacts } from "@/components/museum/artifacts";

export const WIDTH = 800;
export const HEIGHT = 500;
export const PIXEL_SCALE = 0.5;
const PIXEL_SIZE = 1 / PIXEL_SCALE;
const BRICK_COLUMNS = 5;
const BRICK_ROWS = 4;
export const BRICK_WIDTH = 128;
export const BRICK_HEIGHT = 44;
export const BRICK_SPRITE_SIZE = 40;
const BRICK_GAP_X = 20;
const BRICK_GAP_Y = 14;
const PADDLE_WIDTH = 168;
export const PADDLE_HALF_WIDTH = PADDLE_WIDTH / 2;
const BRICK_STAGGER_MS = 48;
const BRICK_SCALE_DURATION_MS = 650;
export const BRICK_REVEAL_DURATION =
  (BRICK_COLUMNS * BRICK_ROWS - 1) * BRICK_STAGGER_MS +
  BRICK_SCALE_DURATION_MS;

export type Phase = "preparing" | "ready" | "playing" | "cleared";
export type WallEdge = "left" | "right" | "top" | "bottom";
export type Brick = { x: number; y: number; alive: boolean; color: string; artifactIndex: number };
export type SweptCollision = {
  axis: "x" | "y";
  normal: -1 | 1;
  time: number;
  x: number;
  y: number;
};
export type WallCrack = { edge: WallEdge; offset: number; branch: number };
export type BreakableSiteElement = { element: HTMLElement; blockedBy: HTMLElement[] };
export type OutsideBall = { x: number; y: number; vx: number; vy: number };
export type ScreenBrickKind = "artifact" | "error" | "code";
export type ScreenBrickVariant = "normal" | "inverted-colors" | "upside-down" | "mirror";
export type ScreenBrick = {
  id: number;
  left: number;
  top: number;
  width: number;
  height: number;
  kind: ScreenBrickKind;
  variant: ScreenBrickVariant;
  artifactIndex: number;
  color: string;
  content: string;
  alive: boolean;
  spawned: boolean;
};
export type Game = {
  ballX: number;
  ballY: number;
  ballVX: number;
  ballVY: number;
  paddleX: number;
  bricks: Brick[];
  phase: Phase;
  bricksRevealAt: number;
  wallHits: number;
  wallCracks: WallCrack[];
  outsideBall: OutsideBall | null;
  outsidePaddleX: number;
  screenBricks: ScreenBrick[];
  screenBricksRemaining: number;
  screenBricksSpawnedAt: number;
};

export function getSweptAabbCollision(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  radius: number,
  left: number,
  top: number,
  right: number,
  bottom: number,
): SweptCollision | null {
  const expandedLeft = left - radius;
  const expandedTop = top - radius;
  const expandedRight = right + radius;
  const expandedBottom = bottom + radius;
  const deltaX = endX - startX;
  const deltaY = endY - startY;

  const makeCollision = (axis: "x" | "y", normal: -1 | 1, time: number): SweptCollision => {
    const x = startX + deltaX * time;
    const y = startY + deltaY * time;
    return {
      axis,
      normal,
      time,
      x: axis === "x"
        ? (normal < 0 ? expandedLeft - 1 : expandedRight + 1)
        : x,
      y: axis === "y"
        ? (normal < 0 ? expandedTop - 1 : expandedBottom + 1)
        : y,
    };
  };

  if (
    startX > expandedLeft &&
    startX < expandedRight &&
    startY > expandedTop &&
    startY < expandedBottom
  ) {
    const leftPenetration = startX - expandedLeft;
    const rightPenetration = expandedRight - startX;
    const topPenetration = startY - expandedTop;
    const bottomPenetration = expandedBottom - startY;
    const penetrationX = Math.min(leftPenetration, rightPenetration);
    const penetrationY = Math.min(topPenetration, bottomPenetration);

    if (penetrationX <= penetrationY) {
      return makeCollision("x", leftPenetration <= rightPenetration ? -1 : 1, 0);
    }
    return makeCollision("y", topPenetration <= bottomPenetration ? -1 : 1, 0);
  }

  let entryX = Number.NEGATIVE_INFINITY;
  let exitX = Number.POSITIVE_INFINITY;
  let entryY = Number.NEGATIVE_INFINITY;
  let exitY = Number.POSITIVE_INFINITY;

  if (deltaX > 0) {
    entryX = (expandedLeft - startX) / deltaX;
    exitX = (expandedRight - startX) / deltaX;
  } else if (deltaX < 0) {
    entryX = (expandedRight - startX) / deltaX;
    exitX = (expandedLeft - startX) / deltaX;
  } else if (startX < expandedLeft || startX > expandedRight) {
    return null;
  }

  if (deltaY > 0) {
    entryY = (expandedTop - startY) / deltaY;
    exitY = (expandedBottom - startY) / deltaY;
  } else if (deltaY < 0) {
    entryY = (expandedBottom - startY) / deltaY;
    exitY = (expandedTop - startY) / deltaY;
  } else if (startY < expandedTop || startY > expandedBottom) {
    return null;
  }

  const entryTime = Math.max(entryX, entryY);
  const exitTime = Math.min(exitX, exitY);
  if (entryTime > exitTime || entryTime < 0 || entryTime > 1 || exitTime < 0) return null;

  if (entryX >= entryY) {
    return makeCollision("x", deltaX > 0 ? -1 : 1, entryTime);
  }
  return makeCollision("y", deltaY > 0 ? -1 : 1, entryTime);
}

const brickColors = ["#ffcf5c", "#ff6b6b", "#c084fc", "#8ce99a"];
const snapPixel = (value: number) => Math.round(value / PIXEL_SIZE) * PIXEL_SIZE;
export const WALL_BREACH_HITS = 4;
export const MAX_WALL_CRACKS = 32;
export const SCREEN_BRICK_SPAWN_GROUP_SIZE = 1;
export const SCREEN_BRICK_SPAWN_DELAY_MS = 100;
const screenBrickSpecs: Array<{ kind: ScreenBrickKind; variant: ScreenBrickVariant }> = [
  { kind: "artifact", variant: "normal" },
  { kind: "artifact", variant: "inverted-colors" },
  { kind: "artifact", variant: "upside-down" },
  { kind: "artifact", variant: "mirror" },
  { kind: "error", variant: "normal" },
  { kind: "code", variant: "normal" },
];
const errorBlockLabels = ["ERROR 404", "!! BUG !!", "NaN"];
const codeBlockSnippets = ["<main>", "if (ball.x)", "return <Brick />", "className='pixel'", "game.phase", "</section>"];
const artifactSpriteCache = new Map<string, HTMLImageElement>();
let gameBackground: HTMLCanvasElement | null = null;

function getGameBackground(): HTMLCanvasElement {
  if (gameBackground) return gameBackground;

  const background = document.createElement("canvas");
  background.width = WIDTH;
  background.height = HEIGHT;
  const context = background.getContext("2d");
  if (!context) throw new Error("Unable to create the Brick Breaker background canvas");

  context.fillStyle = "#080d18";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = "rgba(155, 216, 208, 0.12)";
  for (let y = 16; y < HEIGHT; y += 32) {
    for (let x = 16; x < WIDTH; x += 32) {
      if ((x / 32 + y / 32) % 2 === 0) context.fillRect(x, y, 2, 2);
    }
  }

  gameBackground = background;
  return background;
}

export function getArtifactSprite(src: string): HTMLImageElement {
  const cachedSprite = artifactSpriteCache.get(src);
  if (cachedSprite) return cachedSprite;

  const sprite = new window.Image();
  sprite.src = src;
  artifactSpriteCache.set(src, sprite);
  return sprite;
}

function createBricks(): Brick[] {
  const startX = snapPixel((WIDTH - BRICK_COLUMNS * (BRICK_WIDTH + BRICK_GAP_X) + BRICK_GAP_X) / 2);

  return Array.from({ length: BRICK_ROWS * BRICK_COLUMNS }, (_, index) => {
    const row = Math.floor(index / BRICK_COLUMNS);
    const column = index % BRICK_COLUMNS;
    return {
      x: startX + column * (BRICK_WIDTH + BRICK_GAP_X),
      y: 62 + row * (BRICK_HEIGHT + BRICK_GAP_Y),
      alive: true,
      color: brickColors[row],
      artifactIndex: index % museumArtifacts.length,
    };
  });
}

export function createScreenBricks(viewportWidth: number, viewportHeight: number): ScreenBrick[] {
  const margin = 12;
  const availableWidth = Math.max(1, viewportWidth - margin * 2);
  const halfHeight = viewportHeight / 2;
  const bottomBoundary = Math.max(0, halfHeight - 8);
  const topBoundary = Math.min(72, halfHeight * 0.23, Math.max(0, bottomBoundary - 24));
  const availableHeight = Math.max(1, bottomBoundary - topBoundary);
  const count = Math.max(6, Math.min(24, Math.round(availableWidth / 65)));
  const specs = Array.from({ length: count }, (_, index) => screenBrickSpecs[index % screenBrickSpecs.length]);
  const maxWidth = Math.max(1, Math.min(390, availableWidth));
  const maxHeight = Math.max(1, Math.min(210, availableHeight));
  const minWidth = Math.min(126, maxWidth);
  const minHeight = Math.min(72, maxHeight);

  for (let index = specs.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [specs[index], specs[swapIndex]] = [specs[swapIndex], specs[index]];
  }

  return specs.map((spec, index) => {
    const width = Math.round(minWidth + Math.random() * (maxWidth - minWidth));
    const height = Math.round(minHeight + Math.random() * (maxHeight - minHeight));
    return {
      id: index,
      left: margin + Math.random() * Math.max(0, availableWidth - width),
      top: topBoundary + Math.random() * Math.max(0, availableHeight - height),
      width,
      height,
      kind: spec.kind,
      variant: spec.variant,
      artifactIndex: Math.floor(Math.random() * museumArtifacts.length),
      color: brickColors[Math.floor(Math.random() * brickColors.length)],
      content: spec.kind === "error"
        ? errorBlockLabels[Math.floor(Math.random() * errorBlockLabels.length)]
        : spec.kind === "code"
          ? codeBlockSnippets[Math.floor(Math.random() * codeBlockSnippets.length)]
          : "",
      alive: true,
      spawned: index < SCREEN_BRICK_SPAWN_GROUP_SIZE,
    };
  });
}

export function createGame(): Game {
  return {
    ballX: WIDTH / 2,
    ballY: HEIGHT - 72,
    ballVX: 0,
    ballVY: 0,
    paddleX: WIDTH / 2,
    bricks: createBricks(),
    phase: "ready",
    bricksRevealAt: 0,
    wallHits: 0,
    wallCracks: [],
    outsideBall: null,
    outsidePaddleX: WIDTH / 2,
    screenBricks: [],
    screenBricksRemaining: 0,
    screenBricksSpawnedAt: 0,
  };
}

export function getCrackPath({ edge, offset, branch }: WallCrack): string {
  const fork = branch % 2 === 0;
  if (edge === "left") {
    return `M 0 ${offset} l 9 -6 l 7 10 l 11 -3${fork ? ` M 9 ${offset - 6} l -2 -9` : ""}`;
  }
  if (edge === "right") {
    return `M ${WIDTH} ${offset} l -9 -6 l -7 10 l -11 -3${fork ? ` M ${WIDTH - 9} ${offset - 6} l 2 -9` : ""}`;
  }
  if (edge === "top") {
    return `M ${offset} 0 l -6 9 l 10 7 l -3 11${fork ? ` M ${offset - 6} 9 l -9 -2` : ""}`;
  }
  return `M ${offset} ${HEIGHT} l -6 -9 l 10 -7 l -3 -11${fork ? ` M ${offset - 6} ${HEIGHT - 9} l -9 2` : ""}`;
}

export function drawGame(context: CanvasRenderingContext2D, game: Game, sprites: HTMLImageElement[], time: number) {
  context.drawImage(getGameBackground(), 0, 0);

  const revealElapsed = time - game.bricksRevealAt;
  game.bricks.forEach((brick, index) => {
    if (!brick.alive) return;
    const tileDelay = index * BRICK_STAGGER_MS;
    const progress = Math.max(0, Math.min(1, (revealElapsed - tileDelay) / BRICK_SCALE_DURATION_MS));
    if (revealElapsed >= 0 && progress === 0 && revealElapsed < tileDelay) return;
    const easedProgress = 1 - (1 - progress) ** 3;
    const scale = 1 + (1 - easedProgress) * 1.15;
    const width = snapPixel(BRICK_WIDTH * scale);
    const height = snapPixel(BRICK_HEIGHT * scale);
    const x = snapPixel(brick.x + BRICK_WIDTH / 2 - width / 2);
    const y = snapPixel(brick.y + BRICK_HEIGHT / 2 - height / 2);

    context.fillStyle = brick.color;
    context.fillRect(x, y, width, height);
    context.fillStyle = "rgba(255, 255, 255, 0.45)";
    context.fillRect(x, y, width, snapPixel(2 * scale));
    context.fillRect(x, y, snapPixel(2 * scale), height);
    context.fillStyle = "rgba(0, 0, 0, 0.24)";
    context.fillRect(x, y + height - snapPixel(2 * scale), width, snapPixel(2 * scale));

    const sprite = sprites[brick.artifactIndex];
    if (sprite?.complete && sprite.naturalWidth > 0) {
      const spriteSize = snapPixel(BRICK_SPRITE_SIZE * scale);
      context.drawImage(
        sprite,
        snapPixel(x + (width - spriteSize) / 2),
        snapPixel(y + (height - spriteSize) / 2),
        spriteSize,
        spriteSize,
      );
    }
  });

  if (!game.outsideBall) {
    context.fillStyle = "#9bd8d0";
    context.fillRect(snapPixel(game.paddleX - PADDLE_HALF_WIDTH), HEIGHT - 34, PADDLE_WIDTH, 12);
    context.fillStyle = "#d8fff6";
    context.fillRect(snapPixel(game.paddleX - PADDLE_HALF_WIDTH + 8), HEIGHT - 32, PADDLE_WIDTH - 16, 2);
    context.fillStyle = "#ffffff";
    context.fillRect(snapPixel(game.ballX - 6), snapPixel(game.ballY - 6), 12, 12);
  }

  if (game.phase === "preparing" || game.phase === "ready") {
    context.fillStyle = game.phase === "preparing" ? "rgba(4, 9, 18, 0.35)" : "rgba(4, 9, 18, 0.72)";
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.textAlign = "center";
    context.fillStyle = "#f3f5f8";
    context.font = "bold 22px 'Courier New', monospace";
    context.fillText(
      game.phase === "preparing" ? "LES ARTEFACTS SE PLACENT" : "PLATEAU PRET !",
      WIDTH / 2,
      HEIGHT / 2 - 12,
    );
    context.fillStyle = "#a4afc0";
    context.font = "bold 14px 'Courier New', monospace";
    context.fillText(
      game.phase === "preparing" ? "LES IMAGES SE TRANSFORMENT..." : "CLIQUEZ POUR LANCER LA BALLE",
      WIDTH / 2,
      HEIGHT / 2 + 24,
    );
  }
}
