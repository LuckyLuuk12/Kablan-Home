<!-- @component
no description yet
-->
<script lang="ts">
  import { adsenseStatus, probeAdsenseAvailability } from "$lib/stores/adsense";
  import { consent } from "$lib/stores/consent";
  import { onMount } from "svelte";
  import { derived } from "svelte/store";

  // Reduced number of ad units per sidebar (was 4, now 2)
  const adCount = 2;

  // Show ads only when consent is granted and AdSense is reachable.
  const showAds = derived(
    [consent, adsenseStatus],
    ([$consent, $adsenseStatus]) =>
      $consent === "granted" && $adsenseStatus === "available",
  );

  onMount(() => {
    probeAdsenseAvailability();
  });
</script>

<!-- Left Sidebar -->
<aside class="sidebar sidebar-left">
  <div class="sidebar-content">
    {#each Array(adCount) as _, i}
      <div class="ad-unit">
        {#if $showAds}
          <script
            async
            src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8329850616808451"
            crossorigin="anonymous"
          ></script>
          <!-- KableVertical -->
          <ins
            class="adsbygoogle"
            style="display:block"
            data-ad-client="ca-pub-8329850616808451"
            data-ad-slot="3777214661"
            data-ad-format="auto"
            data-full-width-responsive="true"
          ></ins>
          <script>
            (adsbygoogle = window.adsbygoogle || []).push({});
          </script>
        {/if}
      </div>
    {/each}
  </div>
</aside>

<!-- Right Sidebar -->
<aside class="sidebar sidebar-right">
  <div class="sidebar-content">
    {#each Array(adCount) as _, i}
      <div class="ad-unit">
        {#if $showAds}
          <script
            async
            src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8329850616808451"
            crossorigin="anonymous"
          ></script>
          <!-- KableVertical -->
          <ins
            class="adsbygoogle"
            style="display:block"
            data-ad-client="ca-pub-8329850616808451"
            data-ad-slot="3777214661"
            data-ad-format="auto"
            data-full-width-responsive="true"
          ></ins>
          <script>
            (adsbygoogle = window.adsbygoogle || []).push({});
          </script>
        {/if}
      </div>
    {/each}
  </div>
</aside>

<style>
  .sidebar {
    position: absolute; /* Changed from fixed to absolute */
    top: 0; /* Start below navbar */
    bottom: 0; /* Stretch to bottom of page */
    height: auto; /* Let it grow with content */
    width: 250px;
    z-index: 500; /* Below navbar (1000) but above content */
    pointer-events: none; /* Allow clicking through empty space */
  }

  .sidebar-left {
    left: 0;
  }

  .sidebar-right {
    right: 0;
  }

  .sidebar-content {
    display: flex;
    flex-direction: column;
    gap: 2.2rem;
    padding: 1.2rem 0.7rem;
    padding-bottom: 3rem; /* Extra padding at bottom */
    pointer-events: auto; /* Re-enable clicks on actual content */
    height: 100%; /* Fill the sidebar height */
  }

  .ad-unit {
    /* Removed background, border, and backdrop-filter for transparency */
    /* Only ads will be visible, empty containers are invisible */
    min-height: 250px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  /* AdSense specific styles */
  :global(.adsbygoogle) {
    display: block;
    width: 100%;
    min-height: 250px;
  }

  /* Hide sidebars on smaller screens */
  @media (max-width: 1400px) {
    .sidebar {
      display: none;
    }
  }

  /* Responsive width adjustments */
  @media (min-width: 1600px) {
    .sidebar {
      width: 300px;
    }
  }

  @media (min-width: 1401px) and (max-width: 1599px) {
    .sidebar {
      width: 250px;
    }
  }
</style>
