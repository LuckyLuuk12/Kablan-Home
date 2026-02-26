<script lang="ts">
  import "@kablan/clean-ui/css/index.css";
  import "$lib/styles/global.css";
  import "@fortawesome/fontawesome-free/css/all.css";
  import CookieConsent from "$lib/components/CookieConsent.svelte";
</script>

<slot />
<CookieConsent />

<style>
  /* Global styles can be added here if needed */
  :global(main) {
    gap: 0 !important;
  }
  :global(section) {
    /* white blurry-glass effect as background for sections */
    background: rgba(255, 255, 255, 0.005) !important;
    backdrop-filter: blur(10px) !important;
    align-items: unset !important;
  }

  /* Footer fixes */
  :global(.footer-container) {
    width: 100%;
    box-sizing: border-box;
    padding: 0 1rem;
  }

  :global(.footer-links) {
    flex-wrap: wrap !important;
    justify-content: center;
  }

  /* when .navbar-menu element has no .open class as well, set height to 0 and visibility to hidden iff screen is less than 768px */
  @media (max-width: 767px) {
    :global(.navbar-menu:not(.open)) {
      height: 0 !important;
      visibility: hidden !important;
    }

    :global(.footer) {
      padding: 2rem 1rem !important;
      font-size: 0.875rem;
    }

    :global(.footer-container) {
      padding: 0 0.5rem;
    }

    :global(.footer-links) {
      gap: 1rem !important;
    }
  }

  @media (max-width: 480px) {
    :global(.footer) {
      padding: 1.5rem 0.75rem !important;
      font-size: 0.9125rem;
    }

    :global(.footer-links) {
      gap: 0.75rem !important;
    }

    :global(.footer-links a) {
      font-size: 0.975rem;
    }
  }
</style>
