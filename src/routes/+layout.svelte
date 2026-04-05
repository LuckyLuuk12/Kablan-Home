<script lang="ts">
  import CookieConsent from "$lib/components/CookieConsent.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import { probeAdsenseAvailability } from "$lib/stores/adsense";
  import { initializeTheme } from "$lib/stores/theme";
  import "$lib/styles/global.css";
  import "@fortawesome/fontawesome-free/css/all.css";
  import { onMount } from "svelte";

  let themeReady = false;
  let scrollProgress = 0;

  onMount(() => {
    probeAdsenseAvailability();

    const cleanupTheme = initializeTheme();

    requestAnimationFrame(() => {
      themeReady = true;
    });

    const updateScrollProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollProgress =
        max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
    };

    updateScrollProgress();
    window.addEventListener("scroll", updateScrollProgress, { passive: true });
    window.addEventListener("resize", updateScrollProgress);

    return () => {
      cleanupTheme();
      window.removeEventListener("scroll", updateScrollProgress);
      window.removeEventListener("resize", updateScrollProgress);
    };
  });
</script>

{#if !themeReady}
  <div class="theme-loading-overlay" aria-hidden="true">
    <div class="theme-spinner"></div>
  </div>
{/if}

<div
  class="scroll-progress"
  style={`--scroll-progress: ${scrollProgress}%`}
></div>

<slot />
<Footer />
<CookieConsent />

<style>
  .theme-loading-overlay {
    position: fixed;
    inset: 0;
    z-index: 10000;
    background: #05070f;
    display: grid;
    place-items: center;
    transition: opacity 0.25s ease;
  }

  .theme-spinner {
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 999px;
    border: 2px solid rgba(130, 150, 255, 0.35);
    border-top-color: #91a4ff;
    animation: spin 0.8s linear infinite;
  }

  .scroll-progress {
    position: fixed;
    top: 0;
    left: 0;
    width: var(--scroll-progress, 0%);
    height: 2px;
    z-index: 1100;
    background: linear-gradient(90deg, var(--brand-500), var(--accent-500));
    transition: width 0.12s ease-out;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
