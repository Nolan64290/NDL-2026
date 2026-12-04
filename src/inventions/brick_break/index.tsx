"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import NextImage from "next/image";
import { createPortal } from "react-dom";
import "./theme.css";
import styles from "./styles.module.css";
import {
  BRICK_IMAGE_SOURCES,
  BRICK_HEIGHT,
  BRICK_REVEAL_DURATION,
  BRICK_WIDTH,
  HEIGHT,
  OUTSIDE_BALL_RADIUS,
  OUTSIDE_PADDLE_HEIGHT,
  PADDLE_HALF_WIDTH,
  PIXEL_SCALE,
  SCREEN_BRICK_SPAWN_DELAY_MS,
  WALL_BREACH_HITS,
  WIDTH,
  createGame,
  createScreenBricks,
  drawGame,
  getSweptAabbCollision,
  getArtifactSprite,
  getCrackPath,
} from "./game-engine";
import type {
  BreakableSiteElement,
  Game,
  Phase,
  ScreenBrick,
  SweptCollision,
  WallCrack,
  WallEdge,
} from "./game-engine";

const siteContentSelector =
  "h1, h2, h3, h4, h5, h6, p, a, button, img, canvas, video, iframe, input, textarea, select, [role='button'], [role='img']";
const bottomWallMessages = [
  "Tu visais la balle, au moins ?",
  "La bordure a tout vu.",
  "C'était ta meilleure trajectoire ?",
  "La raquette, c'est décoratif ?",
];
const wallCrackMessages = [
  "Il me fissure mon cadre !",
  "Ça, c'était pas prévu !",
  "Ya le chèque de caution !!!",
  "Ça va PETER, PETER !",
];
const brickHitMessages = [
  "Un bloc. WOW",
  "La chance, ça compte comme du skill ?",
  "Précision toute relative.",
  "Tu peux faire mieux. Peut-être.",
];
const siteBreakMessages = [
  "Pitié, arrête de casser le site.",
  "Le musée te supplie d'arrêter.",
  "Ça suffit, non ?",
  "On peut discuter au lieu de tout casser ?",
];
const screenBrickHitMessages = [
  "Arrête, ils sont déjà bugués !",
  "Tu t'acharnes sur les bugs ?",
  "Laisse-en un en vie, pitié.",
  "Ça ne réparera pas le site !",
];

function isVisibleElement(element: HTMLElement, bounds = element.getBoundingClientRect()): boolean {
  const style = window.getComputedStyle(element);
  return bounds.right > 0 && bounds.bottom > 0 &&
    bounds.left < document.documentElement.clientWidth &&
    bounds.top < document.documentElement.clientHeight &&
    bounds.width > 0 &&
    bounds.height > 0 &&
    style.display !== "none" &&
    style.visibility !== "hidden" &&
    Number(style.opacity) > 0;
}

function containsDirectText(element: HTMLElement): boolean {
  return Array.from(element.childNodes).some(
    (node) => node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim()),
  );
}

function getScreenBrickTextFontSize(brick: Extract<ScreenBrick, { content: string }>): number {
  const availableWidth = Math.max(1, brick.width - 14);
  const availableHeight = Math.max(1, brick.height - 6);
  const characterCount = Math.max(1, brick.content.length);
  return Math.max(1, Math.min(availableHeight, availableWidth / (characterCount * 0.6)));
}

export default function BrickBreakInvention() {
  const experienceRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const outsideBallRef = useRef<HTMLDivElement>(null);
  const outsidePaddleRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game>(createGame());
  const keysRef = useRef({ left: false, right: false });
  const initialRevealStartedRef = useRef(false);
  const siteBreakTargetsRef = useRef<BreakableSiteElement[]>([]);
  const siteShakeTargetsRef = useRef<HTMLElement[]>([]);
  const brokenSiteElementsRef = useRef(new Set<HTMLElement>());
  const [phase, setPhase] = useState<Phase>("preparing");
  const [wallCracks, setWallCracks] = useState<WallCrack[]>([]);
  const [wallHits, setWallHits] = useState(0);
  const [breachEdge, setBreachEdge] = useState<WallEdge | null>(null);
  const [outsideBallActive, setOutsideBallActive] = useState(false);
  const [screenBricks, setScreenBricks] = useState<ScreenBrick[]>([]);
  const [screenBricksSpawning, setScreenBricksSpawning] = useState(false);
  const [boardExploded, setBoardExploded] = useState(false);
  const [boardRemoved, setBoardRemoved] = useState(false);
  const [victory, setVictory] = useState(false);
  const [gameMessage, setGameMessage] = useState<string | null>(null);
  const messageTimeoutRef = useRef<number | null>(null);

  const clearGameMessage = useCallback(() => {
    if (messageTimeoutRef.current !== null) {
      window.clearTimeout(messageTimeoutRef.current);
      messageTimeoutRef.current = null;
    }
    setGameMessage(null);
  }, []);

  const showGameMessage = useCallback((messages: readonly string[]) => {
    if (messageTimeoutRef.current !== null) {
      window.clearTimeout(messageTimeoutRef.current);
    }
    setGameMessage(messages[Math.floor(Math.random() * messages.length)]);
    const timeoutId = window.setTimeout(() => {
      if (messageTimeoutRef.current !== timeoutId) return;
      setGameMessage(null);
      messageTimeoutRef.current = null;
    }, 2000);
    messageTimeoutRef.current = timeoutId;
  }, []);

  useEffect(() => () => {
    if (messageTimeoutRef.current !== null) window.clearTimeout(messageTimeoutRef.current);
  }, []);

  const restoreSiteElements = useCallback(() => {
    siteBreakTargetsRef.current.forEach(({ element }) => {
      element.classList.remove(styles.siteElementBroken);
    });
    siteShakeTargetsRef.current.forEach((element) => {
      element.classList.remove(styles.siteElementsShaking);
    });
    brokenSiteElementsRef.current.clear();
    siteBreakTargetsRef.current = [];
    siteShakeTargetsRef.current = [];
  }, []);

  useEffect(() => {
    if (!screenBricksSpawning) return;

    const targets = siteShakeTargetsRef.current;
    targets.forEach((element) => element.classList.add(styles.siteElementsShaking));
    return () => {
      targets.forEach((element) => element.classList.remove(styles.siteElementsShaking));
    };
  }, [screenBricksSpawning]);

  const breakSiteElement = useCallback((target: BreakableSiteElement) => {
    if (
      !target.element.isConnected ||
      brokenSiteElementsRef.current.has(target.element) ||
      target.blockedBy.some((element) =>
        !brokenSiteElementsRef.current.has(element) && isVisibleElement(element))
    ) return;
    const hasRemainingSiteElements = siteBreakTargetsRef.current.some(({ element }) =>
      element !== target.element &&
      element.isConnected &&
      !brokenSiteElementsRef.current.has(element) &&
      isVisibleElement(element));
    target.element.classList.add(styles.siteElementBroken);
    brokenSiteElementsRef.current.add(target.element);
    if (hasRemainingSiteElements) showGameMessage(siteBreakMessages);
  }, [showGameMessage]);

  useEffect(() => {
    const root = experienceRef.current;
    const pageElements = Array.from(
      document.querySelectorAll<HTMLElement>("body > header, body > main > *, body > footer"),
    ).filter((element) => element !== root && !root?.contains(element) && !element.contains(root));
    const arcadeFrame = root?.closest<HTMLElement>(".panel") ??
      root?.querySelector<HTMLElement>("[data-arcade-presentation]");
    const targetRoots = [
      ...pageElements,
      ...(arcadeFrame ? [arcadeFrame] : []),
    ];
    siteShakeTargetsRef.current = Array.from(new Set(targetRoots));
    siteBreakTargetsRef.current = targetRoots.flatMap((container) => {
      const contents = container.matches("header")
        ? []
        : Array.from(container.querySelectorAll<HTMLElement>("*")).filter(
            (element) =>
              isVisibleElement(element) &&
              (element.matches(siteContentSelector) || containsDirectText(element)),
          );
      // Plain layout wrappers have no visible surface once their contents break.
      const candidates = container.matches("header, footer") ? [container, ...contents] : contents;
      return candidates.map((element) => ({
        element,
        blockedBy: candidates.filter(
          (candidate) => candidate !== element && element.contains(candidate),
        ),
      }));
    });
    return () => restoreSiteElements();
  }, [restoreSiteElements]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    if (!initialRevealStartedRef.current) {
      gameRef.current.phase = "preparing";
      gameRef.current.bricksRevealAt = performance.now();
      initialRevealStartedRef.current = true;
    }
    context.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
    context.imageSmoothingEnabled = false;

    let frameId = 0;
    let previousTime = 0;
    let phaseAtLastRender: Phase = "ready";
    const sprites = BRICK_IMAGE_SOURCES.map((src) => getArtifactSprite(src));

    const handleKeyDown = (event: KeyboardEvent) => {
      if (["ArrowLeft", "ArrowRight", "a", "A", "d", "D"].includes(event.key)) event.preventDefault();
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") keysRef.current.left = true;
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") keysRef.current.right = true;
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") keysRef.current.left = false;
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") keysRef.current.right = false;
    };
    const movePaddle = (event: PointerEvent) => {
      const game = gameRef.current;
      if (game.outsideBall) {
        const viewportWidth = document.documentElement.clientWidth;
        game.outsidePaddleX = Math.max(
          PADDLE_HALF_WIDTH,
          Math.min(viewportWidth - PADDLE_HALF_WIDTH, event.clientX),
        );
        return;
      }

      const bounds = canvas.getBoundingClientRect();
      game.paddleX = Math.max(
        PADDLE_HALF_WIDTH,
        Math.min(WIDTH - PADDLE_HALF_WIDTH, (event.clientX - bounds.left) * (WIDTH / bounds.width)),
      );
      if (game.phase === "preparing" || game.phase === "ready") game.ballX = game.paddleX;
    };

    const releaseBall = (edge: WallEdge, game: Game) => {
      const bounds = canvas.getBoundingClientRect();
      const scaleX = bounds.width / WIDTH;
      const scaleY = bounds.height / HEIGHT;
      const vx = game.ballVX * scaleX;
      const vy = game.ballVY * scaleY;
      game.outsideBall = {
        x: bounds.left + game.ballX * scaleX,
        y: bounds.top + game.ballY * scaleY,
        vx: edge === "left"
          ? -Math.max(180, Math.abs(vx))
          : edge === "right"
            ? Math.max(180, Math.abs(vx))
            : Math.abs(vx) < 100 ? 160 : vx,
        vy: edge === "top"
          ? -Math.max(180, Math.abs(vy))
          : edge === "bottom"
            ? Math.max(180, Math.abs(vy))
            : Math.abs(vy) < 100 ? 140 : vy,
      };
      game.bricks.forEach((brick) => {
        brick.alive = false;
      });
      const viewport = document.documentElement;
      game.outsidePaddleX = viewport.clientWidth / 2;
      game.screenBricks = createScreenBricks(viewport.clientWidth, viewport.clientHeight);
      game.screenBricksRemaining = game.screenBricks.length;
      game.screenBricksSpawnedAt = performance.now();
      setScreenBricksSpawning(true);
      setScreenBricks(game.screenBricks);
      setBoardExploded(true);
      setBreachEdge(edge);
      setOutsideBallActive(true);
    };

    const updateOutsideBall = (game: Game, delta: number) => {
      const ball = game.outsideBall;
      if (!ball) return;
      const radius = OUTSIDE_BALL_RADIUS;
      const elapsedSpawnTime = performance.now() - game.screenBricksSpawnedAt;
      const visibleBrickCount = Math.min(
        game.screenBricks.length,
        Math.floor(elapsedSpawnTime / SCREEN_BRICK_SPAWN_DELAY_MS) + 1,
      );
      let spawnedBricksChanged = false;
      game.screenBricks.forEach((brick, index) => {
        if (index < visibleBrickCount && !brick.spawned) {
          brick.spawned = true;
          spawnedBricksChanged = true;
        }
      });
      if (spawnedBricksChanged) {
        setScreenBricks([...game.screenBricks]);
        if (visibleBrickCount === game.screenBricks.length) setScreenBricksSpawning(false);
      }

      let collisionStartX = ball.x;
      let collisionStartY = ball.y;
      ball.x += ball.vx * delta;
      ball.y += ball.vy * delta;
      if (keysRef.current.left) game.outsidePaddleX -= 440 * delta;
      if (keysRef.current.right) game.outsidePaddleX += 440 * delta;
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = document.documentElement.clientHeight;
      game.outsidePaddleX = Math.max(
        PADDLE_HALF_WIDTH,
        Math.min(viewportWidth - PADDLE_HALF_WIDTH, game.outsidePaddleX),
      );

      const maxX = Math.max(radius, viewportWidth - radius);
      const maxY = Math.max(radius, viewportHeight - radius);
      if (ball.x < radius) {
        ball.x = radius;
        ball.vx = Math.abs(ball.vx);
      } else if (ball.x > maxX) {
        ball.x = maxX;
        ball.vx = -Math.abs(ball.vx);
      }
      if (ball.y < radius) {
        ball.y = radius;
        ball.vy = Math.abs(ball.vy);
      } else if (ball.y > maxY) {
        ball.y = maxY;
        ball.vy = -Math.abs(ball.vy);
      }

      const paddleTop = viewportHeight - 34;
      if (
        ball.vy > 0 &&
        ball.y + radius >= paddleTop &&
        ball.y - radius <= paddleTop + OUTSIDE_PADDLE_HEIGHT &&
        ball.x >= game.outsidePaddleX - PADDLE_HALF_WIDTH &&
        ball.x <= game.outsidePaddleX + PADDLE_HALF_WIDTH
      ) {
        const impact = (ball.x - game.outsidePaddleX) / PADDLE_HALF_WIDTH;
        const speed = Math.min(540, Math.hypot(ball.vx, ball.vy) * 1.025);
        const angle = impact * (Math.PI / 3);
        ball.vx = speed * Math.sin(angle);
        ball.vy = -speed * Math.cos(angle);
        ball.y = paddleTop - radius;
        collisionStartX = ball.x;
        collisionStartY = ball.y;
      }

      let hitScreenBrick: ScreenBrick | undefined;
      let screenBrickCollision: SweptCollision | undefined;
      for (let index = game.screenBricks.length - 1; index >= 0; index -= 1) {
        const brick = game.screenBricks[index];
        if (!brick || !brick.alive || !brick.spawned) continue;
        const collision = getSweptAabbCollision(
          collisionStartX,
          collisionStartY,
          ball.x,
          ball.y,
          radius,
          brick.left,
          brick.top,
          brick.left + brick.width,
          brick.top + brick.height,
        );
        if (!collision) continue;
        hitScreenBrick = brick;
        screenBrickCollision = collision;
        break;
      }

      if (hitScreenBrick && screenBrickCollision) {
        hitScreenBrick.alive = false;
        ball.x = screenBrickCollision.x;
        ball.y = screenBrickCollision.y;
        if (
          screenBrickCollision.axis === "x" &&
          ball.vx * screenBrickCollision.normal < 0
        ) {
          ball.vx *= -1;
        } else if (
          screenBrickCollision.axis === "y" &&
          ball.vy * screenBrickCollision.normal < 0
        ) {
          ball.vy *= -1;
        }
        setScreenBricks([...game.screenBricks]);
        const isLastScreenBrick = game.screenBricksRemaining === 1;
        game.screenBricksRemaining -= 1;
        if (!isLastScreenBrick && Math.random() < 0.2) {
          showGameMessage(screenBrickHitMessages);
        }
      }

      if (!hitScreenBrick) {
        let hitTarget: BreakableSiteElement | undefined;
        let hitTargetCollision: SweptCollision | undefined;
        for (const target of siteBreakTargetsRef.current) {
          const { element, blockedBy } = target;
          if (!element.isConnected || brokenSiteElementsRef.current.has(element)) continue;
          const bounds = element.getBoundingClientRect();
          if (!isVisibleElement(element, bounds)) continue;
          const collision = getSweptAabbCollision(
            collisionStartX,
            collisionStartY,
            ball.x,
            ball.y,
            radius,
            bounds.left,
            bounds.top,
            bounds.right,
            bounds.bottom,
          );
          if (!collision) continue;
          if (blockedBy.some((child) =>
            !brokenSiteElementsRef.current.has(child) && isVisibleElement(child)
          )) continue;
          hitTarget = target;
          hitTargetCollision = collision;
          break;
        }

        if (hitTarget && hitTargetCollision) {
          breakSiteElement(hitTarget);
          ball.x = hitTargetCollision.x;
          ball.y = hitTargetCollision.y;
          if (
            hitTargetCollision.axis === "x" &&
            ball.vx * hitTargetCollision.normal < 0
          ) {
            ball.vx *= -1;
          } else if (
            hitTargetCollision.axis === "y" &&
            ball.vy * hitTargetCollision.normal < 0
          ) {
            ball.vy *= -1;
          }
        }
      }

      if (outsideBallRef.current) {
        outsideBallRef.current.style.transform = `translate3d(${ball.x - radius}px, ${ball.y - radius}px, 0)`;
      }
      if (outsidePaddleRef.current) {
        outsidePaddleRef.current.style.transform =
          `translate3d(${game.outsidePaddleX - PADDLE_HALF_WIDTH}px, 0, 0)`;
      }
    };

    const hitWall = (edge: WallEdge, game: Game) => {
      if (edge === "bottom") showGameMessage(bottomWallMessages);
      if (game.bricks.some((brick) => brick.alive)) {
        if (edge === "left") game.ballVX = Math.abs(game.ballVX);
        else if (edge === "right") game.ballVX = -Math.abs(game.ballVX);
        else if (edge === "top") game.ballVY = Math.abs(game.ballVY);
        else game.ballVY = -Math.abs(game.ballVY);
        return;
      }

      game.wallHits += 1;
      const offset = edge === "left" || edge === "right" ? game.ballY : game.ballX;
      const maxOffset = edge === "left" || edge === "right" ? HEIGHT : WIDTH;
      game.wallCracks.push({
        edge,
        offset: Math.max(18, Math.min(maxOffset - 18, offset)),
        branch: game.wallHits,
      });
      showGameMessage(wallCrackMessages);
      setWallCracks([...game.wallCracks]);
      setWallHits(game.wallHits);

      if (game.wallHits >= WALL_BREACH_HITS) {
        releaseBall(edge, game);
        return;
      }

      if (edge === "left") game.ballVX = Math.abs(game.ballVX);
      else if (edge === "right") game.ballVX = -Math.abs(game.ballVX);
      else if (edge === "top") game.ballVY = Math.abs(game.ballVY);
      else game.ballVY = -Math.abs(game.ballVY);
    };

    const render = (time: number) => {
      const game = gameRef.current;
      const delta = previousTime ? Math.min((time - previousTime) / 1000, 0.032) : 0;
      previousTime = time;

      if (game.phase === "preparing" && time - game.bricksRevealAt >= BRICK_REVEAL_DURATION) {
        game.phase = "ready";
      }

      if (game.phase === "playing") {
        if (game.outsideBall) {
          updateOutsideBall(game, delta);
          // An explosion or layout change can remove the final target after the last hit.
          if (game.screenBricksRemaining === 0 && siteBreakTargetsRef.current.every(({ element }) =>
            brokenSiteElementsRef.current.has(element) || !element.isConnected || !isVisibleElement(element)
          )) {
            clearGameMessage();
            setVictory(true);
            return;
          }
        } else {
          if (keysRef.current.left) {
            game.paddleX = Math.max(PADDLE_HALF_WIDTH, game.paddleX - 440 * delta);
          }
          if (keysRef.current.right) {
            game.paddleX = Math.min(WIDTH - PADDLE_HALF_WIDTH, game.paddleX + 440 * delta);
          }

          let collisionStartX = game.ballX;
          let collisionStartY = game.ballY;
          game.ballX += game.ballVX * delta;
          game.ballY += game.ballVY * delta;

          if (game.ballX < 8) {
            game.ballX = 8;
            hitWall("left", game);
          } else if (game.ballX > WIDTH - 8) {
            game.ballX = WIDTH - 8;
            hitWall("right", game);
          }
          if (!game.outsideBall && game.ballY < 8) {
            game.ballY = 8;
            hitWall("top", game);
          }

          if (
            !game.outsideBall &&
            game.ballVY > 0 &&
            game.ballY + 8 >= HEIGHT - 34 &&
            game.ballY - 8 <= HEIGHT - 22 &&
            game.ballX >= game.paddleX - PADDLE_HALF_WIDTH &&
            game.ballX <= game.paddleX + PADDLE_HALF_WIDTH
          ) {
            const impact = (game.ballX - game.paddleX) / PADDLE_HALF_WIDTH;
            const speed = Math.min(540, Math.hypot(game.ballVX, game.ballVY) * 1.025);
            const angle = impact * (Math.PI / 3);
            game.ballVX = speed * Math.sin(angle);
            game.ballVY = -speed * Math.cos(angle);
            game.ballY = HEIGHT - 43;
            collisionStartX = game.ballX;
            collisionStartY = game.ballY;
          }

          if (!game.outsideBall && game.ballY > HEIGHT - 8) {
            game.ballY = HEIGHT - 8;
            hitWall("bottom", game);
          }

          let hitBrick: (typeof game.bricks)[number] | undefined;
          let hitBrickCollision: SweptCollision | undefined;
          if (!game.outsideBall) {
            for (const brick of game.bricks) {
              if (!brick.alive) continue;
              const collision = getSweptAabbCollision(
                collisionStartX,
                collisionStartY,
                game.ballX,
                game.ballY,
                8,
                brick.x,
                brick.y,
                brick.x + BRICK_WIDTH,
                brick.y + BRICK_HEIGHT,
              );
              if (!collision) continue;
              hitBrick = brick;
              hitBrickCollision = collision;
              break;
            }
          }
          if (hitBrick && hitBrickCollision) {
            hitBrick.alive = false;
            game.ballX = hitBrickCollision.x;
            game.ballY = hitBrickCollision.y;
            if (
              hitBrickCollision.axis === "x" &&
              game.ballVX * hitBrickCollision.normal < 0
            ) {
              game.ballVX *= -1;
            } else if (
              hitBrickCollision.axis === "y" &&
              game.ballVY * hitBrickCollision.normal < 0
            ) {
              game.ballVY *= -1;
            }
            const hasRemainingBricks = game.bricks.some((brick) => brick.alive);
            if (hasRemainingBricks && Math.random() < 0.2) {
              showGameMessage(brickHitMessages);
            }
            if (!hasRemainingBricks) {
              game.phase = "cleared";
              clearGameMessage();
            }
          }
        }
      }

      if (!game.outsideBall) drawGame(context, game, sprites, time);
      if (game.phase !== phaseAtLastRender) {
        phaseAtLastRender = game.phase;
        setPhase(game.phase);
      }
      frameId = window.requestAnimationFrame(render);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("pointermove", movePaddle);
    frameId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("pointermove", movePaddle);
    };
  }, [breakSiteElement, clearGameMessage, showGameMessage]);

  const resetGame = () => {
    clearGameMessage();
    setVictory(false);
    setWallCracks([]);
    setWallHits(0);
    setBreachEdge(null);
    setOutsideBallActive(false);
    setScreenBricks([]);
    setScreenBricksSpawning(false);
    setBoardExploded(false);
    setBoardRemoved(false);
    const game = createGame();
    game.phase = "preparing";
    game.bricksRevealAt = performance.now();
    gameRef.current = game;
    setPhase("preparing");
  };

  const launchBall = () => {
    const game = gameRef.current;
    if (game.phase !== "ready") return;
    game.phase = "playing";
    game.ballVX = 190;
    game.ballVY = -330;
    setPhase("playing");
  };

  const continueAfterClear = () => {
    const game = gameRef.current;
    if (game.phase !== "cleared") return;
    game.phase = "playing";
    setPhase("playing");
  };

  return (
    <section
      ref={experienceRef}
      className={styles.experience}
      aria-label="Jeu Brick Breaker"
      data-brick-break-root
    >
      <div data-arcade-presentation>
        <div
          className={styles.boardFrame}
          data-wall-damage={Math.min(wallHits, WALL_BREACH_HITS)}
          data-game-phase={phase}
          data-breach-edge={breachEdge ?? undefined}
          data-board-exploded={boardExploded ? "true" : undefined}
          data-board-removed={boardRemoved ? "true" : undefined}
          role={phase === "ready" ? "button" : undefined}
          tabIndex={phase === "ready" ? 0 : undefined}
          aria-label={phase === "ready" ? "Cliquer pour lancer la balle" : undefined}
          onClick={() => {
            if (phase === "ready") launchBall();
          }}
          onKeyDown={(event) => {
            if (phase === "ready" && (event.key === "Enter" || event.key === " ")) {
              event.preventDefault();
              launchBall();
            }
          }}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setBoardRemoved(true);
          }}
        >
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            width={WIDTH * PIXEL_SCALE}
            height={HEIGHT * PIXEL_SCALE}
            role="img"
            aria-label="Plateau Brick Breaker. Le cadre est invincible tant que des briques restent; après leur destruction, les impacts peuvent ouvrir une brèche vers la page."
          />
          <svg
            className={styles.wallCracks}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {wallCracks.map((crack, index) => (
              <path key={`${crack.edge}-${crack.branch}-${index}`} d={getCrackPath(crack)} />
            ))}
          </svg>
          {phase === "cleared" && (
            <div className={styles.boardVictory}>
              <p className={styles.boardVictoryText} role="status" aria-live="polite">
                Bien joué Einstein. Tu as vaincu des rectangles immobiles.
              </p>
              <div className={styles.boardVictoryActions}>
                <button className={styles.boardResetButton} type="button" onClick={resetGame}>
                  Messire Casse-Briques, puis-je vous demander de recommencer ?
                </button>
                <button className={styles.boardContinueButton} type="button" onClick={continueAfterClear}>
                  choisir la violence (il mérite)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {gameMessage && typeof document !== "undefined" &&
        createPortal(
          <div className={styles.gameMessage} role="status" aria-live="polite" aria-atomic="true">
            {gameMessage}
          </div>,
          document.body,
        )}
      {outsideBallActive && typeof document !== "undefined" &&
        createPortal(
          <div className={styles.outsideBallLayer} aria-hidden="true">
            {screenBricks.filter((brick) => brick.alive && brick.spawned).map((brick) => (
              <div
                key={brick.id}
                className={styles.screenBrick}
                data-kind={brick.kind}
                data-modifiers={brick.kind === "artifact" ? brick.modifiers.join(" ") : undefined}
                style={{
                  left: brick.left,
                  top: brick.top,
                  width: brick.width,
                  height: brick.height,
                }}
              >
                {brick.kind === "artifact" ? (
                  <NextImage
                    className={styles.screenBrickImage}
                    src={BRICK_IMAGE_SOURCES[brick.artifactIndex]}
                    alt=""
                    width={32}
                    height={32}
                    draggable={false}
                  />
                ) : brick.kind === "error" ? (
                  <span
                    className={styles.screenBrickLabel}
                    style={{ fontSize: getScreenBrickTextFontSize(brick) }}
                  >
                    {brick.content}
                  </span>
                ) : (
                  <code
                    className={styles.screenBrickCode}
                    style={{ fontSize: getScreenBrickTextFontSize(brick) }}
                  >
                    {brick.content}
                  </code>
                )}
              </div>
            ))}
            <div
              ref={outsideBallRef}
              className={styles.siteBreakBall}
              style={{
                transform: `translate3d(${(gameRef.current.outsideBall?.x ?? OUTSIDE_BALL_RADIUS) - OUTSIDE_BALL_RADIUS}px, ${(gameRef.current.outsideBall?.y ?? OUTSIDE_BALL_RADIUS) - OUTSIDE_BALL_RADIUS}px, 0)`,
              }}
            >
              <NextImage
                className={styles.siteBreakBallImage}
                src="/logo-pauliakov.webp"
                alt=""
                width={OUTSIDE_BALL_RADIUS * 2}
                height={OUTSIDE_BALL_RADIUS * 2}
                unoptimized
                draggable={false}
              />
            </div>
            <div
              ref={outsidePaddleRef}
              className={styles.outsidePaddle}
              style={{
                transform: `translate3d(${gameRef.current.outsidePaddleX - PADDLE_HALF_WIDTH}px, 0, 0)`,
              }}
            >
              Musée Pau&apos;liakov
            </div>
          </div>,
          document.body,
        )}
      {victory && typeof document !== "undefined" &&
        createPortal(
          <div className={styles.victoryMessage}>
            <p className={styles.victoryText} role="status" aria-live="polite">
              OK OK t&apos;as gagné arrête de casser des trucs
            </p>
            <button
              className={styles.victoryButton}
              type="button"
              onClick={() => window.location.reload()}
            >
              ma balle est la balle qui brise les cieux
            </button>
          </div>,
          document.body,
        )}
    </section>
  );
}
