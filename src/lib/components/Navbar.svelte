<script lang="ts">
  import { page } from '$app/stores';
  import { afterNavigate } from '$app/navigation';
  import { tick } from 'svelte';
  import { fade, scale } from 'svelte/transition';

  /** Scrolled this far, the bar tucks away and the floating menu button takes over. */
  const COLLAPSE_AT = 120;

  let moreOpen = false;
  let drawerOpen = false;
  let scrollY = 0;
  let fab: HTMLButtonElement;
  let drawer: HTMLElement;
  $: currentPath = $page.url.pathname;
  $: isHome = currentPath === '/';
  $: collapsed = scrollY > COLLAPSE_AT;

  // The navbar lives in the layout, so close its menus whenever the page changes.
  afterNavigate(() => {
    moreOpen = false;
    drawerOpen = false;
  });

  function isActive(path: string) {
    return path === '/' ? currentPath === '/' : currentPath === path || currentPath.startsWith(`${path}/`);
  }

  async function openDrawer() {
    drawerOpen = true;
    moreOpen = false;
    await tick();
    drawer?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
  }

  function closeDrawer(returnFocus = true) {
    drawerOpen = false;
    if (returnFocus) tick().then(() => fab?.focus({ preventScroll: true }));
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    moreOpen = false;
    if (drawerOpen) closeDrawer();
  }

  const links = [
    { href: '/', label: 'Home', icon: 'fa-solid fa-house' },
    { href: '/projects', label: 'Projects', icon: 'fa-solid fa-diagram-project' },
    { href: '/about', label: 'About', icon: 'fa-solid fa-user' },
    { href: '/about#contact', label: 'Contact', icon: 'fa-solid fa-envelope' }
  ];
  const secondary = [
    { href: '/privacy', label: 'Privacy policy', external: false },
    { href: '/terms', label: 'Terms of service', external: false },
    { href: '/donate', label: 'Support the work', external: true }
  ];
  const socials = [
    { href: '/github', label: 'GitHub profile', icon: 'fa-brands fa-github' },
    { href: '/linkedin', label: 'LinkedIn profile', icon: 'fa-brands fa-linkedin-in' }
  ];
  const drawerSocials = [...socials, { href: '/discord', label: 'Discord server', icon: 'fa-brands fa-discord' }];
</script>

<svelte:window bind:scrollY on:keydown={onKeydown} />

<header class="site-header" class:home-header={isHome} class:tucked={collapsed && !isHome}>
  <div class="header-inner">
    <a class="wordmark" href="/" aria-label="Kablan home">
      <img class="mark-image" src="/brand-mark.svg" alt="Kablan logo" />
      <span>Kablan</span>
    </a>

    <nav class="main-nav" aria-label="Main navigation">
      {#each links as link}
        <a href={link.href} class:active={link.href !== '/about#contact' && isActive(link.href)}>{link.label}</a>
      {/each}
      <div class="more-wrap">
        <button type="button" class:active={moreOpen || isActive('/privacy') || isActive('/terms')} on:click={() => (moreOpen = !moreOpen)} aria-expanded={moreOpen}>
          More <i class="fa-solid fa-chevron-down"></i>
        </button>
        {#if moreOpen}
          <div class="more-menu">
            <a href="/privacy">Privacy policy</a>
            <a href="/terms">Terms of service</a>
            <a href="/donate" target="_blank" rel="noreferrer">Support the work <i class="fa-solid fa-mug-hot"></i></a>
          </div>
        {/if}
      </div>
    </nav>

    <div class="header-actions">
      {#each socials as social}
        <a class="icon-button" href={social.href} target="_blank" rel="noreferrer" aria-label={social.label} title={social.label}>
          <i class={social.icon} aria-hidden="true"></i>
        </a>
      {/each}
      <!-- Phones: the bar's own menu button opens the same floating menu. -->
      <button class="icon-button menu-toggle" class:hidden={drawerOpen} type="button" aria-label="Open menu" aria-controls="site-menu" aria-expanded={drawerOpen} on:click={openDrawer}>
        <i class="fa-solid fa-bars" aria-hidden="true"></i>
      </button>
    </div>
  </div>
</header>

<!-- Always reachable: fixed in the corner once the bar has scrolled away. -->
<button
  bind:this={fab}
  class="nav-fab"
  class:visible={collapsed || drawerOpen}
  type="button"
  aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
  aria-controls="site-menu"
  aria-expanded={drawerOpen}
  tabindex={collapsed || drawerOpen ? 0 : -1}
  on:click={() => (drawerOpen ? closeDrawer() : openDrawer())}
>
  <span class="fab-icon" class:open={drawerOpen} aria-hidden="true"><span></span><span></span><span></span></span>
</button>

{#if drawerOpen}
  <div class="drawer-backdrop" transition:fade={{ duration: 180 }} on:click={() => closeDrawer(false)} role="presentation"></div>
  <nav id="site-menu" class="drawer" bind:this={drawer} aria-label="Site menu" transition:scale={{ start: 0.94, duration: 200, opacity: 0 }}>
    <a class="drawer-brand" href="/"><img src="/brand-mark.svg" alt="Kablan logo" /><span>Kablan</span></a>
    <div class="drawer-links">
      {#each links as link}
        <a href={link.href} class:active={link.href !== '/about#contact' && isActive(link.href)}>
          <i class={link.icon} aria-hidden="true"></i><span>{link.label}</span><i class="fa-solid fa-arrow-right go" aria-hidden="true"></i>
        </a>
      {/each}
    </div>
    <div class="drawer-secondary">
      {#each secondary as item}
        <a href={item.href} class:active={isActive(item.href)} target={item.external ? '_blank' : undefined} rel={item.external ? 'noreferrer' : undefined}>
          {item.label}{#if item.external}<i class="fa-solid fa-mug-hot" aria-hidden="true"></i>{/if}
        </a>
      {/each}
    </div>
    <div class="drawer-socials">
      {#each drawerSocials as social}
        <a class="icon-button" href={social.href} target="_blank" rel="noreferrer" aria-label={social.label} title={social.label}><i class={social.icon} aria-hidden="true"></i></a>
      {/each}
    </div>
  </nav>
{/if}

<style>
  .site-header { position: sticky; top: 0; z-index: 1000; background: rgba(11, 15, 21, 0.55); border-bottom: 1px solid rgba(255,255,255,.06); backdrop-filter: blur(14px) saturate(1.1); -webkit-backdrop-filter: blur(14px) saturate(1.1); transition: transform .35s ease; }
  .site-header.home-header { position: absolute; inset: 0 0 auto; background: transparent; border: 0; backdrop-filter: none; -webkit-backdrop-filter: none; }
  /* Inner pages: the sticky bar slides away once the floating button takes over. */
  .site-header.tucked { transform: translateY(-100%); }
  .site-header:not(.home-header) .wordmark { color: var(--text-main); }
  .header-inner { width: min(1380px, calc(100% - 64px)); min-height: 76px; margin: auto; display: flex; align-items: center; justify-content: space-between; gap: 2rem; }
  .wordmark { display: inline-flex; align-items: center; gap: .8rem; color: #f4f5f4; text-decoration: none; font-size: 1.35rem; font-weight: 550; letter-spacing: -.035em; }
  .mark-image { width: 43px; height: 43px; display: block; }
  .main-nav { display: flex; align-items: center; gap: 1.8rem; }
  .main-nav>a,.more-wrap>button { position: relative; display: inline-flex; align-items: center; gap: .5rem; min-height: 40px; padding: .45rem 0; border: 0; background: transparent; color: rgba(242,245,245,.9); text-decoration: none; font-size: .84rem; font-weight: 500; cursor: pointer; transition: color .16s; }
  .main-nav>a::after { position: absolute; right: 0; bottom: 0; left: 0; height: 2px; content: ''; background: #83cb92; transform: scaleX(0); transform-origin: left; transition: transform .18s; }
  .main-nav>a:hover,.more-wrap>button:hover,.main-nav>a.active { color: #fff; }
  .main-nav>a.active::after,.main-nav>a:hover::after { transform: scaleX(1); }
  .more-wrap { position: relative; }
  .more-wrap>button i { font-size: .7rem; }
  .more-menu { position: absolute; top: calc(100% + 8px); right: 0; min-width: 210px; padding: .4rem; border: 1px solid rgba(255,255,255,.1); border-radius: 14px; background: rgba(15, 21, 29, 0.92); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); box-shadow: 0 16px 38px rgba(0,0,0,.3); }
  .more-menu a { display: flex; justify-content: space-between; align-items: center; padding: .7rem .75rem; border-radius: 9px; color: #d7dfe1; text-decoration: none; font-size: .83rem; }
  .more-menu a:hover { background: rgba(255,255,255,.07); color: #fff; }
  .more-menu a i { font-size: .8rem; color: var(--brand-500); }
  .header-actions { display: flex; align-items: center; gap: .5rem; }
  .icon-button { width: 36px; height: 36px; display: grid; place-items: center; border: 1px solid rgba(255,255,255,.16); border-radius: 50%; background: rgba(255,255,255,.08); color: #eef2ef; font-size: .92rem; text-decoration: none; cursor: pointer; backdrop-filter: blur(8px); transition: background .2s, color .2s, border-color .2s, opacity .2s; }
  .icon-button:hover { background: rgba(255,255,255,.15); border-color: rgba(255,255,255,.3); color: #fff; }
  .menu-toggle { display: none; }
  .menu-toggle.hidden { opacity: 0; pointer-events: none; }

  /* Floating menu button, top-right (thumb-friendly on phones). */
  .nav-fab { position: fixed; top: 16px; right: 16px; z-index: 1200; width: 48px; height: 48px; display: grid; place-items: center; padding: 0; border: 1px solid rgba(255,255,255,.18); border-radius: 50%; background: rgba(255,255,255,.09); color: #f1f4f2; cursor: pointer; backdrop-filter: blur(10px) saturate(1.1); -webkit-backdrop-filter: blur(10px) saturate(1.1); box-shadow: 0 6px 18px rgba(0,0,0,.14); opacity: 0; transform: translateY(-12px) scale(.9); pointer-events: none; transition: opacity .3s ease, transform .3s ease, background .2s, border-color .2s; }
  .nav-fab.visible { opacity: 1; transform: none; pointer-events: auto; }
  .nav-fab:hover { background: rgba(255,255,255,.16); border-color: rgba(255,255,255,.32); }
  .fab-icon { position: relative; width: 18px; height: 14px; }
  .fab-icon span { position: absolute; left: 0; width: 100%; height: 2px; border-radius: 2px; background: currentColor; transition: transform .25s ease, opacity .2s ease, top .25s ease; }
  .fab-icon span:nth-child(1) { top: 0; }
  .fab-icon span:nth-child(2) { top: 6px; }
  .fab-icon span:nth-child(3) { top: 12px; }
  .fab-icon.open span:nth-child(1) { top: 6px; transform: rotate(45deg); }
  .fab-icon.open span:nth-child(2) { opacity: 0; }
  .fab-icon.open span:nth-child(3) { top: 6px; transform: rotate(-45deg); }

  .drawer-backdrop { position: fixed; inset: 0; z-index: 1150; background: rgba(5, 8, 12, 0.35); }
  .drawer { position: fixed; top: 74px; right: 16px; z-index: 1190; width: min(320px, calc(100vw - 32px)); max-height: calc(100svh - 96px); overflow-y: auto; padding: 1rem; border: 1px solid rgba(255,255,255,.1); border-radius: 20px; background: rgba(13, 18, 25, 0.86); backdrop-filter: blur(18px) saturate(1.2); -webkit-backdrop-filter: blur(18px) saturate(1.2); box-shadow: 0 24px 60px rgba(0,0,0,.45); transform-origin: top right; }
  .drawer-brand { display: flex; align-items: center; gap: .6rem; padding: .2rem .3rem .9rem; border-bottom: 1px solid rgba(255,255,255,.08); color: #f4f5f4; text-decoration: none; font-weight: 600; letter-spacing: -.02em; }
  .drawer-brand img { width: 30px; height: 30px; }
  .drawer-links { display: grid; gap: .2rem; padding: .7rem 0; }
  .drawer-links a { display: flex; align-items: center; gap: .85rem; padding: .75rem .7rem; border-radius: 12px; color: #e3e9e6; text-decoration: none; font-size: .95rem; font-weight: 550; transition: background .2s, color .2s; }
  .drawer-links a > i:first-child { width: 18px; color: #83cb92; font-size: .9rem; text-align: center; }
  .drawer-links a span { flex: 1; }
  .drawer-links .go { color: rgba(255,255,255,.35); font-size: .8rem; transition: transform .2s, color .2s; }
  .drawer-links a:hover, .drawer-links a.active { background: rgba(131,203,146,.1); color: #fff; }
  .drawer-links a:hover .go { transform: translateX(3px); color: #83cb92; }
  .drawer-links a.active .go { color: #83cb92; }
  .drawer-secondary { display: grid; padding: .6rem 0; border-top: 1px solid rgba(255,255,255,.08); }
  .drawer-secondary a { display: flex; justify-content: space-between; align-items: center; padding: .5rem .7rem; border-radius: 10px; color: #a9b4b6; text-decoration: none; font-size: .82rem; }
  .drawer-secondary a:hover, .drawer-secondary a.active { color: #fff; background: rgba(255,255,255,.05); }
  .drawer-secondary a i { color: var(--brand-500); font-size: .78rem; }
  .drawer-socials { display: flex; gap: .5rem; padding: .8rem .3rem .2rem; border-top: 1px solid rgba(255,255,255,.08); }

  @media (max-width: 760px) {
    .header-inner { width: calc(100% - 32px); min-height: 66px; gap: .7rem; }
    .wordmark { margin-right: auto; font-size: 1.15rem; }
    .mark-image { width: 38px; height: 38px; }
    .main-nav { display: none; }
    .menu-toggle { display: grid; }
    .icon-button { width: 34px; height: 34px; font-size: .85rem; }
    .header-actions { gap: .35rem; }
    .nav-fab { top: 12px; right: 12px; width: 46px; height: 46px; }
    .drawer { top: 66px; right: 12px; width: min(340px, calc(100vw - 24px)); }
  }
  @media (prefers-reduced-motion: reduce) {
    .site-header, .nav-fab, .fab-icon span { transition: none; }
  }
</style>
