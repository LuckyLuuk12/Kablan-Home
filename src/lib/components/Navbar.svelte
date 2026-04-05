<!-- @component
no description yet
-->
<script lang="ts">
  import { page } from "$app/stores";

  let mobileMenuOpen = false;
  let expandedGroups: Record<string, boolean> = {};

  const navGroups = [
    {
      name: "About",
      path: "/about",
      children: [],
    },
    {
      name: "Projects",
      path: "/projects",
      children: [],
    },
    {
      name: "More",
      path: "#",
      children: [
        { name: "Privacy Policy", path: "/privacy" },
        { name: "Terms of Service", path: "/terms" },
      ],
    },
  ];

  function toggleGroup(groupName: string) {
    expandedGroups[groupName] = !expandedGroups[groupName];
  }

  $: currentPath = $page.url.pathname;

  function isActiveLink(path: string) {
    return (
      path !== "#" &&
      (currentPath === path || currentPath.startsWith(`${path}/`))
    );
  }
</script>

<nav class="navbar">
  <div class="navbar-container">
    <a href="/" class="navbar-brand">
      <img src="/favicon.png" alt="Kablan.nl logo" width="28" height="28" />
      <span class="brand-text">ablan.nl</span>
    </a>

    <button
      class="mobile-menu-toggle"
      on:click={() => (mobileMenuOpen = !mobileMenuOpen)}
      aria-label="Toggle mobile menu"
    >
      <i class="fa-solid {mobileMenuOpen ? 'fa-times' : 'fa-bars'}"></i>
    </button>

    <div class="navbar-menu" class:open={mobileMenuOpen}>
      {#each navGroups as group}
        <div class="nav-group">
          <a
            href={group.path}
            class="nav-link"
            class:active={isActiveLink(group.path)}
            on:click={() =>
              group.children.length > 0 && toggleGroup(group.name)}
          >
            {group.name}
            {#if group.children.length > 0}
              <i
                class="fa-solid fa-chevron-down"
                class:expanded={expandedGroups[group.name]}
              ></i>
            {/if}
          </a>

          {#if group.children.length > 0 && expandedGroups[group.name]}
            <div class="nav-dropdown">
              {#each group.children as child}
                <a href={child.path} class="nav-dropdown-link">
                  {child.name}
                </a>
              {/each}
            </div>
          {/if}
        </div>
      {/each}
    </div>
  </div>
</nav>

<style>
  .navbar {
    position: sticky;
    top: 0;
    z-index: 1000;
    padding: 0;
    background: transparent;
  }

  .navbar-container {
    width: 100%;
    margin: 0;
    padding: 0.95rem 1rem 0.85rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 64px;
    border-bottom: 1px solid
      color-mix(in srgb, var(--line-soft) 72%, transparent);
    border-radius: 0;
    background: color-mix(in srgb, var(--bg-root) 55%, transparent);
    box-shadow: none;
    backdrop-filter: saturate(140%) blur(6px);
  }

  .navbar-brand {
    font-size: 1.3rem;
    font-weight: 700;
    text-decoration: none;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: -0.5rem;
    color: var(--text-main);
    /* We use the favicon for the letter K of Kablan which is a bit italic and the / and \ part of the K are bigger so another font is used */
    font-style: italic;
    font-size: 1.5rem;
    font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
  }

  .brand-text {
    background: linear-gradient(120deg, var(--brand-400), var(--accent-500));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .mobile-menu-toggle {
    display: none;
    background: transparent;
    border: none;
    color: var(--text-main);
    font-size: 1.2rem;
    cursor: pointer;
    padding: 0.5rem;
  }

  .navbar-menu {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }

  .nav-group {
    position: relative;
  }

  .nav-link {
    color: var(--text-muted);
    text-decoration: none;
    font-weight: 600;
    font-size: 0.96rem;
    padding: 0.5rem 0.78rem;
    border-radius: 10px;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    gap: 0.45rem;
    cursor: pointer;
  }

  .nav-link:hover {
    background: rgba(88, 101, 242, 0.1);
    color: var(--text-main);
  }

  .nav-link.active {
    background: rgba(88, 101, 242, 0.14);
    color: var(--text-main);
    box-shadow: inset 0 0 0 1px var(--line-soft);
  }

  .nav-link i.fa-chevron-down {
    font-size: 0.75rem;
    transition: transform 0.3s ease;
  }

  .nav-link i.fa-chevron-down.expanded {
    transform: rotate(180deg);
  }

  .nav-dropdown {
    position: absolute;
    top: 100%;
    left: 0;
    margin-top: 0.35rem;
    background: var(--surface-elevated);
    border: 1px solid var(--line-soft);
    border-radius: 12px;
    padding: 0.5rem;
    min-width: 200px;
    max-width: min(280px, calc(100vw - 1.25rem));
    box-shadow: var(--shadow-soft);
    animation: fadeIn 0.2s ease;
  }

  .nav-group:last-child .nav-dropdown {
    left: auto;
    right: 0;
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(-10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .nav-dropdown-link {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.65rem 0.85rem;
    color: var(--text-muted);
    text-decoration: none;
    border-radius: 8px;
    transition: all 0.2s ease;
    font-size: 0.92rem;
  }

  .nav-dropdown-link:hover {
    background: rgba(88, 101, 242, 0.12);
    color: var(--text-main);
  }

  @media (max-width: 768px) {
    .navbar {
      padding: 0;
    }

    .mobile-menu-toggle {
      display: block;
    }

    .navbar-menu {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      background: color-mix(in srgb, var(--bg-root) 78%, transparent);
      backdrop-filter: saturate(140%) blur(8px);
      flex-direction: column;
      gap: 0;
      padding: 0.6rem 1rem;
      border-bottom: 1px solid var(--line-soft);
      border-radius: 0;
      max-height: 0;
      overflow: hidden;
      transition: max-height 0.25s ease;
      box-shadow: none;
    }

    .navbar-menu.open {
      max-height: 420px;
    }

    .nav-group {
      width: 100%;
    }

    .nav-link {
      width: 100%;
      padding: 0.78rem 0.8rem;
      border-radius: 10px;
      justify-content: space-between;
    }

    .nav-dropdown {
      position: static;
      margin-top: 0.4rem;
      margin-bottom: 0.4rem;
      border-left: 2px solid var(--line-strong);
      border-radius: 0;
      background: rgba(88, 101, 242, 0.07);
    }

    .nav-dropdown-link {
      padding-left: 1rem;
    }
  }
</style>
