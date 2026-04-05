<script lang="ts">
  import {
    setThemePreference,
    themePreference,
    type ThemePreference,
  } from "$lib/stores/theme";
  import { onMount } from "svelte";

  let preference: ThemePreference = "system";
  let systemTheme: "light" | "dark" = "dark";

  onMount(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemTheme = () => {
      systemTheme = mediaQuery.matches ? "dark" : "light";
    };
    updateSystemTheme();
    mediaQuery.addEventListener("change", updateSystemTheme);

    const unsubPreference = themePreference.subscribe((value) => {
      preference = value;
    });

    return () => {
      mediaQuery.removeEventListener("change", updateSystemTheme);
      unsubPreference();
    };
  });

  function cycleTheme() {
    if (preference === "system") {
      setThemePreference(systemTheme === "dark" ? "light" : "dark");
      return;
    }

    if (preference === "light") {
      setThemePreference("dark");
      return;
    }

    setThemePreference("system");
  }

  $: themeIcon =
    preference === "system"
      ? "fa-circle-half-stroke"
      : preference === "light"
        ? "fa-sun"
        : "fa-moon";

  $: themeLabel =
    preference === "system"
      ? `System (${systemTheme})`
      : preference === "light"
        ? "Light"
        : "Dark";
</script>

<footer class="site-footer">
  <div class="footer-container">
    <div class="footer-top">
      <div class="footer-brand">
        <p class="footer-title">Kablan.nl</p>
        <p class="footer-description">
          A compact discoverability hub for practical tooling, projects, and
          technical writing.
        </p>
      </div>

      <button
        type="button"
        class="theme-cycle-toggle"
        on:click={cycleTheme}
        aria-label="Cycle theme mode"
        title="Cycle theme mode"
      >
        <i class={`fa-solid ${themeIcon}`}></i>
        {themeLabel}
      </button>
    </div>

    <div class="footer-divider" aria-hidden="true"></div>

    <div class="footer-grid">
      <div class="footer-column">
        <h2>Projects</h2>
        <nav class="footer-links" aria-label="Project links">
          <a href="https://kable.kablan.nl" target="_blank" rel="noreferrer"
            >Kable Launcher</a
          >
          <a
            href="https://github.com/SacBase/vscode/"
            target="_blank"
            rel="noreferrer">SaC VS Code Extension</a
          >
          <a
            href="https://github.com/LuckyLuuk12/kable"
            target="_blank"
            rel="noreferrer">Kable on GitHub</a
          >
          <a href="https://luuk.kablan.nl" target="_blank" rel="noreferrer"
            >Portfolio</a
          >
          <a href="https://luuks-lab.kablan.nl" target="_blank" rel="noreferrer"
            >Blog</a
          >
        </nav>
      </div>

      <div class="footer-column">
        <h2>Service</h2>
        <nav class="footer-links" aria-label="Site links">
          <a href="/">Home</a>
          <a href="/projects">Projects</a>
          <a href="/about">About</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
        </nav>
      </div>

      <div class="footer-column">
        <h2>Contact</h2>
        <nav class="footer-links" aria-label="Contact links">
          <a
            href="https://luuk.kablan.nl/github"
            target="_blank"
            rel="noreferrer">GitHub</a
          >
          <a
            href="https://luuk.kablan.nl/linkedin"
            target="_blank"
            rel="noreferrer">LinkedIn</a
          >
          <a
            href="https://luuk.kablan.nl/discord"
            target="_blank"
            rel="noreferrer">Discord</a
          >
          <a href="https://luuk.kablan.nl/kofi" target="_blank" rel="noreferrer"
            >Ko-fi</a
          >
        </nav>
      </div>
    </div>
  </div>
</footer>

<style>
  .site-footer {
    border-top: 1px solid var(--line-soft);
    background: linear-gradient(
      180deg,
      color-mix(in srgb, var(--bg-root) 72%, var(--surface-elevated)) 0%,
      color-mix(in srgb, var(--bg-root) 88%, var(--surface-elevated)) 100%
    );
  }

  .footer-container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 2rem 1rem 2.1rem;
    display: grid;
    gap: 1.15rem;
    align-items: center;
  }

  .footer-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 1rem;
  }

  .footer-brand {
    display: grid;
    gap: 0.35rem;
  }

  .footer-title {
    margin: 0;
    color: var(--text-main);
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: 0.01em;
  }

  .footer-description {
    margin: 0;
    color: var(--text-muted);
    max-width: 60ch;
    font-size: 0.95rem;
  }

  .theme-cycle-toggle {
    border: 1px solid var(--line-soft);
    background: transparent;
    color: var(--text-main);
    border-radius: 0.5rem;
    padding: 0.3rem 0.75rem;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    cursor: pointer;
    transition:
      border-color 0.2s ease,
      transform 0.2s ease,
      background 0.2s ease;
  }

  .theme-cycle-toggle:hover {
    border-color: var(--line-strong);
    background: rgba(88, 101, 242, 0.08);
  }

  .theme-cycle-toggle:active {
    transform: translateY(1px);
  }

  .footer-divider {
    width: 100%;
    height: 1px;
    background: var(--line-soft);
  }

  .footer-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1.1rem 1.5rem;
  }

  .footer-column {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
  }

  .footer-column h2 {
    margin: 0;
    color: var(--text-main);
    font-size: 0.78rem;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    font-weight: 700;
  }

  .footer-links {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
  }

  .footer-links a {
    color: var(--text-muted);
    text-decoration: none;
    font-size: 0.94rem;
    width: fit-content;
    transition:
      color 0.2s ease,
      border-color 0.2s ease;
  }

  .footer-links a:hover {
    color: var(--text-main);
  }

  @media (max-width: 768px) {
    .footer-container {
      padding-top: 1.5rem;
      padding-bottom: 1.8rem;
    }

    .footer-grid {
      grid-template-columns: 1fr;
      gap: 1rem;
    }

    .footer-top {
      flex-direction: column;
      align-items: stretch;
    }

    .theme-cycle-toggle {
      width: 100%;
      justify-content: center;
    }
  }

  @media (max-width: 480px) {
    .footer-container {
      padding-left: 0.85rem;
      padding-right: 0.85rem;
    }

    .footer-description {
      max-width: none;
    }
  }
</style>
