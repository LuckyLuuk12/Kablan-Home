<script lang="ts">
  import CookieConsent from "$lib/components/CookieConsent.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import Navbar from "$lib/components/Navbar.svelte";
  import Yggdrasil from "$lib/components/Yggdrasil.svelte";
  import { probeAdsenseAvailability } from "$lib/stores/adsense";
  import "$lib/styles/global.css";
  import "@fortawesome/fontawesome-free/css/all.css";
  import { onMount } from "svelte";

  let scrollProgress = 0;

  onMount(() => {
    probeAdsenseAvailability();
    const updateScrollProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollProgress = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
    };
    updateScrollProgress();
    window.addEventListener("scroll", updateScrollProgress, { passive: true });
    window.addEventListener("resize", updateScrollProgress);
    return () => {
      window.removeEventListener("scroll", updateScrollProgress);
      window.removeEventListener("resize", updateScrollProgress);
    };
  });
</script>

<div class="scroll-progress" style={`--scroll-progress: ${scrollProgress}%`}></div>
<!-- One persistent world behind every page; the camera flies between places on navigation. -->
<Yggdrasil />
<Navbar />
<div class="page-layer">
  <slot />
  <Footer />
</div>
<CookieConsent />

<style>
  .page-layer { position: relative; z-index: 1; }
  .scroll-progress { position: fixed; top: 0; left: 0; z-index: 1100; width: var(--scroll-progress, 0%); height: 2px; background: var(--brand-500); pointer-events: none; }
</style>
