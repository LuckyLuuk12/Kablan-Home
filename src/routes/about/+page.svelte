<script lang="ts">
  import InlineAd from "$lib/components/InlineAd.svelte";
  import Navbar from "$lib/components/Navbar.svelte";

  const principles = [
    "Configurability that enables real workflows",
    "Useful outcomes first, with wide compatibility",
    "Well-structured systems that stay maintainable",
    "Optimization where it clearly improves user experience",
  ];

  const focusAreas = [
    {
      title: "Web",
      text: "Practical web products designed to solve one workflow well.",
      icon: "fa-solid fa-globe",
    },
    {
      title: "Minecraft",
      text: "Launchers, plugins, protocol-adjacent tools, and community utilities.",
      icon: "fa-solid fa-cube",
    },
    {
      title: "Tooling",
      text: "Developer-facing helpers and productivity tools with strong defaults.",
      icon: "fa-solid fa-screwdriver-wrench",
    },
  ];
</script>

<svelte:head>
  <title>About — Luuk (Kablan)</title>
  <meta
    name="description"
    content="Luuk Kablan builds practical tooling across web, developer workflows, and Minecraft ecosystems with a focus on configurability and clean architecture."
  />
</svelte:head>

<Navbar />

<main class="page-wrapper">
  <section class="section-band intro-band is-flat" data-reveal>
    <div class="page-container intro-layout">
      <div class="intro-copy">
        <p class="eyebrow">About</p>
        <h1>Hi, I’m Luuk.</h1>
        <p class="lead">
          I build practical, high-value tooling for the web, developer
          workflows, and gaming communities.
        </p>

        <div class="intro-actions">
          <a
            class="social-btn github"
            href="https://luuk.kablan.nl/github"
            target="_blank"
            rel="noopener"
          >
            <i class="fa-brands fa-github"></i>
            GitHub
          </a>
          <a
            class="social-btn linkedin"
            href="https://luuk.kablan.nl/linkedin"
            target="_blank"
            rel="noopener"
          >
            <i class="fa-brands fa-linkedin"></i>
            LinkedIn
          </a>
          <a
            class="social-btn discord"
            href="https://luuk.kablan.nl/discord"
            target="_blank"
            rel="noopener"
          >
            <i class="fa-brands fa-discord"></i>
            Discord
          </a>
        </div>
      </div>

      <aside class="intro-panel glass-panel">
        <h2>How I work</h2>
        <ul>
          {#each principles as item}
            <li>
              <i class="fa-solid fa-check"></i>
              <span>{item}</span>
            </li>
          {/each}
        </ul>
      </aside>
    </div>
  </section>

  <section class="section-band narrative-band" data-reveal>
    <div class="page-container narrative-layout">
      <div class="narrative-text">
        <p class="eyebrow">Direction</p>
        <h2>Small scope, high clarity</h2>
        <p>
          This site is intentionally not a traditional portfolio wall. It is a
          discoverability hub: a practical map to the tools I build, what they
          solve, and how they fit together. The goal is simple: help people
          quickly find something genuinely useful.
        </p>
      </div>

      <div class="focus-grid">
        {#each focusAreas as area}
          <article class="focus-card">
            <div class="focus-icon"><i class={area.icon}></i></div>
            <h3>{area.title}</h3>
            <p>{area.text}</p>
          </article>
        {/each}
      </div>
    </div>
  </section>

  <InlineAd />

  <section class="section-band contact-band wide-panel" data-reveal>
    <div class="page-container contact-layout">
      <div>
        <p class="eyebrow">Contact</p>
        <h2>Open to collaboration and requests</h2>
        <p>
          I’m available for custom plugin development, targeted tooling, and
          technical collaboration. If you have a concrete idea, reach out
          through one of the channels below.
        </p>
      </div>

      <div class="contact-links">
        <a
          href="https://luuk.kablan.nl/discord"
          target="_blank"
          rel="noopener"
          class="contact-link"
        >
          <i class="fa-brands fa-discord"></i>
          <span>Discord Community</span>
        </a>
        <a
          href="https://luuk.kablan.nl/github"
          target="_blank"
          rel="noopener"
          class="contact-link"
        >
          <i class="fa-brands fa-github"></i>
          <span>GitHub</span>
        </a>
        <a
          href="https://luuk.kablan.nl/linkedin"
          target="_blank"
          rel="noopener"
          class="contact-link"
        >
          <i class="fa-brands fa-linkedin"></i>
          <span>LinkedIn</span>
        </a>
        <a
          href="https://luuk.kablan.nl/kofi"
          target="_blank"
          rel="noopener"
          class="contact-link"
        >
          <i class="fa-solid fa-mug-hot"></i>
          <span>Support on Ko-fi</span>
        </a>
      </div>
    </div>
  </section>
</main>

<style>
  .page-wrapper {
    min-height: 100vh;
  }

  .intro-band {
    padding-top: 4.5rem;
    padding-bottom: 3.2rem;
  }

  .eyebrow {
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.13em;
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--text-soft);
  }

  .intro-layout {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(300px, 0.8fr);
    gap: 1.4rem;
    align-items: start;
  }

  .intro-copy h1 {
    margin: 0.45rem 0 0;
    color: var(--text-main);
    font-size: clamp(2.1rem, 6.2vw, 4rem);
    letter-spacing: -0.02em;
    line-height: 1.04;
  }

  .lead {
    margin: 1rem 0 0;
    color: var(--text-muted);
    max-width: 62ch;
    font-size: clamp(1.02rem, 1.7vw, 1.18rem);
    line-height: 1.7;
  }

  .intro-actions {
    margin-top: 1.5rem;
    display: flex;
    flex-wrap: wrap;
    gap: 0.72rem;
  }

  .social-btn {
    border: 1px solid var(--line-soft);
    background: rgba(88, 101, 242, 0.06);
    color: var(--text-main);
    text-decoration: none;
    border-radius: 10px;
    padding: 0.62rem 0.95rem;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;
    transition:
      background 0.2s ease,
      border-color 0.2s ease,
      transform 0.2s ease;
  }

  .social-btn:hover {
    border-color: var(--line-strong);
    background: rgba(88, 101, 242, 0.12);
    transform: translateY(-1px);
  }

  .intro-panel {
    padding: 1.25rem;
  }

  .intro-panel h2 {
    margin: 0;
    color: var(--text-main);
    font-size: 1.2rem;
    letter-spacing: -0.01em;
  }

  .intro-panel ul {
    margin: 0.95rem 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.62rem;
  }

  .intro-panel li {
    display: flex;
    align-items: flex-start;
    gap: 0.62rem;
    color: var(--text-muted);
    line-height: 1.55;
  }

  .intro-panel li i {
    margin-top: 0.2rem;
    color: var(--brand-400);
  }

  .narrative-band {
    padding-top: 2.2rem;
    padding-bottom: 2rem;
  }

  .narrative-layout {
    display: grid;
    gap: 1.3rem;
  }

  .narrative-text h2 {
    margin: 0.45rem 0 0;
    color: var(--text-main);
    font-size: clamp(1.7rem, 4.1vw, 2.8rem);
    line-height: 1.08;
    letter-spacing: -0.02em;
  }

  .narrative-text p {
    margin: 0.85rem 0 0;
    color: var(--text-muted);
    max-width: 74ch;
    line-height: 1.72;
  }

  .focus-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.9rem;
  }

  .focus-card {
    border: 1px solid var(--line-soft);
    background: var(--surface-glass);
    border-radius: 12px;
    padding: 1rem;
  }

  .focus-icon {
    width: 2.2rem;
    height: 2.2rem;
    border-radius: 0.6rem;
    display: grid;
    place-items: center;
    color: #fff;
    background: linear-gradient(135deg, var(--brand-500), var(--accent-500));
    font-size: 0.95rem;
    margin-bottom: 0.65rem;
  }

  .focus-card h3 {
    margin: 0;
    color: var(--text-main);
    font-size: 1.02rem;
  }

  .focus-card p {
    margin: 0.45rem 0 0;
    color: var(--text-muted);
    font-size: 0.92rem;
    line-height: 1.55;
  }

  .contact-band {
    padding-top: 2.2rem;
    padding-bottom: 3rem;
  }

  .contact-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(270px, 0.9fr);
    gap: 1.2rem;
    align-items: center;
    padding: 1.8rem 0;
  }

  .contact-layout h2 {
    margin: 0.45rem 0 0;
    color: var(--text-main);
    font-size: clamp(1.45rem, 3.5vw, 2.2rem);
    line-height: 1.12;
    letter-spacing: -0.02em;
  }

  .contact-layout p {
    margin: 0.8rem 0 0;
    color: var(--text-muted);
    line-height: 1.66;
    max-width: 64ch;
  }

  .contact-links {
    display: grid;
    gap: 0.62rem;
  }

  .contact-link {
    border: 1px solid var(--line-soft);
    background: rgba(88, 101, 242, 0.06);
    border-radius: 10px;
    padding: 0.68rem 0.82rem;
    text-decoration: none;
    color: var(--text-main);
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    transition:
      background 0.2s ease,
      border-color 0.2s ease;
  }

  .contact-link i {
    color: var(--brand-400);
  }

  .contact-link:hover {
    border-color: var(--line-strong);
    background: rgba(88, 101, 242, 0.12);
  }

  @media (max-width: 900px) {
    .intro-layout,
    .focus-grid,
    .contact-layout {
      grid-template-columns: 1fr;
    }

    .intro-band {
      padding-top: 3.2rem;
      padding-bottom: 2.5rem;
    }

    .contact-layout {
      padding: 1.4rem 0;
    }
  }

  @media (max-width: 600px) {
    .intro-actions {
      flex-direction: column;
      align-items: stretch;
    }

    .social-btn {
      justify-content: center;
    }
  }
</style>
