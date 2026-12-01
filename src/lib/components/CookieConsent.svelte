<!-- @component
no description yet
-->
<script lang="ts">
  import { adsenseStatus, probeAdsenseAvailability } from "$lib/stores/adsense";
  import { consent } from "$lib/stores/consent";
  import { onMount } from "svelte";

  onMount(() => {
    probeAdsenseAvailability();
  });

  function accept() {
    consent.set("granted");
  }
  function refuse() {
    consent.set("denied");
  }

  $: showCookieBanner =
    $consent === "unknown" && $adsenseStatus === "available";
</script>

{#if showCookieBanner}
  <div
    class="cookie-banner"
    role="dialog"
    aria-live="polite"
    aria-label="Cookie consent"
  >
    <div class="cookie-inner">
      <div class="cookie-content">
        <div class="cookie-icon">
          <i class="fa-solid fa-cookie-bite"></i>
        </div>
        <div class="cookie-text">
          <strong>Cookie Notice</strong>
          <p>
            This site uses Google AdSense which may place cookies for
            advertising. See our <a href="/privacy">privacy policy</a> for details.
          </p>
        </div>
      </div>
      <div class="cookie-actions">
        <button
          class="btn-refuse"
          on:click={refuse}
          aria-label="Refuse cookies"
        >
          <i class="fa-solid fa-xmark"></i>
          <span>Refuse</span>
        </button>
        <button
          class="btn-accept"
          on:click={accept}
          aria-label="Accept cookies"
        >
          <i class="fa-solid fa-check"></i>
          <span>Accept</span>
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .cookie-banner {
    position: fixed;
    left: 1rem;
    right: 1rem;
    bottom: 1rem;
    z-index: 2000;
    width: min(560px, calc(100% - 2rem));
    margin-inline: auto;
  }
  .cookie-inner {
    display: flex;
    align-items: center;
    gap: 1.2rem;
    padding: 1rem 1.1rem;
    background: var(--surface-raised);
    border: 1px solid var(--line-strong);
    box-shadow: var(--shadow-soft);
  }
  .cookie-content { display: flex; align-items: flex-start; gap: .8rem; flex: 1; }
  .cookie-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 34px;
    height: 34px;
    color: white;
    background: var(--brand-500);
  }
  .cookie-text strong { display: block; color: var(--text-main); font-size: .85rem; }
  .cookie-text p { margin: .2rem 0 0; color: var(--text-muted); font-size: .75rem; line-height: 1.55; }
  .cookie-text a { color: var(--brand-500); text-underline-offset: 3px; }
  .cookie-actions { display: flex; gap: .4rem; }
  .btn-refuse, .btn-accept {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: .4rem;
    padding: .6rem .7rem;
    border: 1px solid var(--line-soft);
    background: transparent;
    color: var(--text-muted);
    font-size: .75rem;
    font-weight: 800;
    cursor: pointer;
  }
  .btn-accept { background: var(--brand-500); border-color: var(--brand-500); color: white; }
  .btn-refuse:hover { border-color: var(--line-strong); color: var(--text-main); }
  .btn-accept:hover { filter: brightness(1.1); }
  @media(max-width: 600px) {
    .cookie-inner { align-items: stretch; flex-direction: column; gap: .8rem; }
    .cookie-actions { display: grid; grid-template-columns: 1fr 1fr; }
  }
</style>
