<script lang="ts">
  import { afterNavigate } from "$app/navigation";
  import { page } from "$app/stores";
  import type { ScenePreset, YggdrasilScene } from "$lib/yggdrasil/scene";
  import { getVisitSeed } from "$lib/yggdrasil/seed";
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";

  let canvas: HTMLCanvasElement;
  let failed = false;
  let ready = false;
  let slow = false;
  let scene: YggdrasilScene | undefined;
  /** Re-reads the page (height, scroll position) and pushes it to the scene; set once mounted. */
  let resync: () => void = () => undefined;

  // The scene outlives page changes, so re-measure the new page once it has rendered.
  // Without this, the tree kept the previous page's scroll state until the next scroll.
  afterNavigate(() => {
    requestAnimationFrame(() => resync());
  });

  /** Each page is a place in the same world. */
  function presetFor(path: string): ScenePreset {
    if (path === "/") return "home";
    if (path === "/projects" || path.startsWith("/projects/")) return "canopy";
    if (path === "/about" || path.startsWith("/about/")) return "roots";
    return "distant";
  }

  $: preset = presetFor($page.url.pathname);
  $: scene?.setPreset(preset);

  function detectQuality(): "high" | "low" {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    const cores = navigator.hardwareConcurrency ?? 8;
    const memory =
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    return coarse || small || cores <= 4 || memory <= 4 ? "low" : "high";
  }

  onMount(() => {
    let disposed = false;
    let maxScroll = 1;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const seed = getVisitSeed();
    // Dev-only escape hatch to preview animations on machines with reduced motion enabled.
    const forceMotion =
      import.meta.env.DEV &&
      new URLSearchParams(window.location.search).has("motion");
    const prefersReduced = () => motionQuery.matches && !forceMotion;
    // Never leave the loader up forever: after a while, give up on it quietly.
    const slowTimer = window.setTimeout(() => (slow = true), 12000);

    // Growth completes when the [data-scene-end] section (home's closing screen) reaches
    // the top, so the full tree and its birds are seen without the footer in the way.
    const measure = () => {
      const pageEnd =
        document.documentElement.scrollHeight - window.innerHeight;
      const end = document.querySelector<HTMLElement>("[data-scene-end]");
      const endTop = end
        ? end.getBoundingClientRect().top + window.scrollY
        : pageEnd;
      maxScroll = Math.max(1, Math.min(pageEnd, endTop));
    };
    // Content sections declare which side they sit on (data-scene-focus); the
    // tree drifts away from whichever section dominates the viewport.
    const focusOf = () => {
      let total = 0;
      for (const element of document.querySelectorAll<HTMLElement>(
        "[data-scene-focus]",
      )) {
        const rect = element.getBoundingClientRect();
        const visible = Math.max(
          0,
          Math.min(rect.bottom, window.innerHeight * 0.85) -
            Math.max(rect.top, window.innerHeight * 0.15),
        );
        total +=
          (visible / (window.innerHeight * 0.7)) *
          Number(element.dataset.sceneFocus);
      }
      return total;
    };
    const onScroll = () => {
      // Only the home page drives growth from scrolling; other pages use a fixed scene.
      if (presetFor(window.location.pathname) === "home")
        scene?.setProgress(Math.min(1, window.scrollY / maxScroll));
      scene?.setFocus(focusOf());
    };
    resync = () => {
      measure();
      onScroll();
    };
    const onVisibility = () => scene?.setVisible(!document.hidden);
    const onFocus = () => scene?.setWindowFocused(true);
    const onBlur = () => scene?.setWindowFocused(false);
    const onMotion = () => scene?.setReducedMotion(prefersReduced());
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      scene?.setPointer(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1,
      );
    };
    const resizeObserver = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      scene?.resize(rect.width, rect.height);
      measure();
      onScroll();
    });
    const pageObserver = new ResizeObserver(() => {
      measure();
      onScroll();
    });

    import("$lib/yggdrasil/scene")
      .then(({ createYggdrasilScene }) => {
        if (disposed) return;
        try {
          scene = createYggdrasilScene(canvas, {
            seed,
            quality: detectQuality(),
            reducedMotion: prefersReduced(),
            preset,
            onReady: () => (ready = true),
            onContextLost: () => (failed = true),
          });
        } catch (error) {
          console.error("Unable to initialise the Yggdrasil scene.", error);
          failed = true;
          return;
        }
        const rect = canvas.getBoundingClientRect();
        scene.resize(rect.width, rect.height);
        measure();
        onScroll();
        resizeObserver.observe(canvas);
        pageObserver.observe(document.body);
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("pointermove", onPointer, { passive: true });
        document.addEventListener("visibilitychange", onVisibility);
        window.addEventListener("focus", onFocus);
        window.addEventListener("blur", onBlur);
        motionQuery.addEventListener("change", onMotion);
        if (import.meta.env.DEV)
          (window as unknown as { __ygg?: unknown }).__ygg = { scene, seed };
      })
      .catch((error) => {
        console.error("Unable to load the Yggdrasil scene.", error);
        failed = true;
      });

    return () => {
      disposed = true;
      window.clearTimeout(slowTimer);
      resizeObserver.disconnect();
      pageObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onBlur);
      motionQuery.removeEventListener("change", onMotion);
      scene?.dispose();
      scene = undefined;
    };
  });
</script>

<div class="tree-scene" aria-hidden="true" data-preset={preset}>
  <canvas bind:this={canvas} class:ready class:hidden={failed}></canvas>
  {#if failed}
    <div class="tree-fallback"></div>
  {/if}
  <div class="shade shade-home"></div>
  <div class="shade shade-canopy"></div>
  <div class="shade shade-roots"></div>
  <div class="shade shade-distant"></div>
</div>

{#if !ready && !failed && !slow}
  <div class="scene-loader" role="status" out:fade={{ duration: 500 }}>
    <i class="fa-solid fa-seedling" aria-hidden="true"></i>
    <span>Growing the world…</span>
  </div>
{/if}

<style>
  /* Plain dark background until the scene has fully loaded: no blurry placeholder. */
  .tree-scene {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100vh;
    height: 100lvh;
    z-index: 0;
    overflow: hidden;
    pointer-events: none;
    background: #0d1117;
  }
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    opacity: 0;
    transition:
      opacity 1.4s ease,
      filter 1.2s ease,
      transform 1.2s ease;
  }
  canvas.ready {
    opacity: 1;
  }
  canvas.hidden {
    display: none;
  }
  /* Text pages: the world stays, but far away and out of focus. */
  [data-preset="distant"] canvas {
    filter: blur(6px) saturate(0.9);
    transform: scale(1.04);
  }

  .shade {
    position: absolute;
    inset: 0;
    opacity: 0;
    transition: opacity 1.2s ease;
  }
  [data-preset="home"] .shade-home,
  [data-preset="canopy"] .shade-canopy,
  [data-preset="roots"] .shade-roots,
  [data-preset="distant"] .shade-distant {
    opacity: 1;
  }
  /* Keeps the copy on the left readable without boxing it in. */
  .shade-home {
    background: linear-gradient(
        90deg,
        rgba(10, 14, 20, 0.5) 0%,
        rgba(10, 14, 20, 0.22) 30%,
        transparent 52%
      ),
      linear-gradient(0deg, rgba(8, 11, 15, 0.35), transparent 22%);
  }
  /* Inside the crown: dimmer, with a soft vignette like shade under leaves. */
  .shade-canopy {
    background: radial-gradient(
        ellipse 75% 70% at 55% 55%,
        rgba(6, 10, 12, 0.25),
        rgba(6, 10, 12, 0.72) 100%
      ),
      rgba(6, 10, 12, 0.25);
  }
  /* At the roots: content spans the full width, so dim evenly (a touch more on the left). */
  .shade-roots {
    background: linear-gradient(
        90deg,
        rgba(8, 11, 15, 0.62) 0%,
        rgba(8, 11, 15, 0.38) 60%,
        rgba(8, 11, 15, 0.3) 100%
      ),
      linear-gradient(0deg, rgba(8, 11, 15, 0.45), transparent 30%);
  }
  .shade-distant {
    background: rgba(9, 12, 17, 0.55);
  }

  .tree-fallback {
    position: absolute;
    inset: 0;
    background: url("/yggdrasil-fallback.png") center center / cover no-repeat;
    opacity: 1;
  }

  .scene-loader {
    position: fixed;
    right: 24px;
    bottom: 24px;
    z-index: 5;
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.55rem 0.95rem;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 999px;
    background: rgba(16, 22, 30, 0.7);
    color: #b9c4c6;
    font-size: 0.78rem;
    pointer-events: none;
  }
  .scene-loader i {
    color: #83cb92;
    animation: sprout 1.6s ease-in-out infinite;
  }
  @keyframes sprout {
    0%,
    100% {
      transform: scale(0.85);
      opacity: 0.6;
    }
    50% {
      transform: scale(1.1);
      opacity: 1;
    }
  }

  @media (max-width: 700px) {
    .shade-home {
      background: linear-gradient(
          180deg,
          rgba(10, 14, 20, 0.55) 0%,
          rgba(10, 14, 20, 0.2) 45%,
          transparent 62%
        ),
        linear-gradient(0deg, rgba(8, 11, 15, 0.3), transparent 20%);
    }
    .shade-roots {
      background: rgba(8, 11, 15, 0.55);
    }
    .scene-loader {
      right: 50%;
      transform: translateX(50%);
      bottom: 16px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .scene-loader i {
      animation: none;
    }
  }
</style>
