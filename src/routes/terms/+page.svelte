<script lang="ts">
  import Seo from "$lib/components/Seo.svelte";
</script>

<Seo
  title="Terms of Service | Luuk Kablan"
  description="Terms of Service for kablan.nl, the personal website and project index of Luuk Kablan. Information about website usage, intellectual property, disclaimers and policy updates."
  path="/terms"
  image="/og-image.png"
/>

<main class="page-wrapper">
  <section class="section-band intro-band is-flat" data-reveal>
    <div class="page-container intro-layout">
      <div>
        <p class="eyebrow">Terms</p>
        <h1>Simple terms for using this site.</h1>
        <p class="lead">
          These terms define reasonable use of the site, ownership boundaries,
          and disclaimers. They are intentionally concise and practical.
        </p>
      </div>

      <aside class="intro-panel glass-panel">
        <h2>At a glance</h2>
        <ul>
          <li>
            <i class="fa-solid fa-check"></i><span>
              Use the site respectfully
            </span>
          </li>
          <li>
            <i class="fa-solid fa-check"></i><span>
              Original content remains owned by Luuk (Kablan)
            </span>
          </li>
          <li>
            <i class="fa-solid fa-check"></i><span>
              Service is provided as-is
            </span>
          </li>
        </ul>
      </aside>
    </div>
  </section>

  <section class="section-band" data-reveal>
    <div class="page-container terms-grid frost-panel text-panel">
      <article class="term-entry">
        <h2>1. Use of Site</h2>
        <p>
          Content is provided for informational and reference use. You may
          browse pages, follow links, and use publicly shared resources
          responsibly.
        </p>
        <p>
          Disruptive behavior, unauthorized access attempts, or abuse of
          provided services is not allowed.
        </p>
      </article>

      <article class="term-entry">
        <h2>2. Intellectual Property</h2>
        <p>
          Original code, content, and design are owned by Luuk (Kablan) unless
          otherwise stated. Some projects are open-source and governed by their
          specific repository licenses.
        </p>
        <p>
          Do not redistribute or claim ownership of proprietary material without
          permission.
        </p>
      </article>

      <article class="term-entry">
        <h2>3. Disclaimer</h2>
        <p>
          The site and linked resources are provided without warranties.
          Availability, correctness, and suitability are not guaranteed.
        </p>
        <p>
          Use of information, tools, or linked resources is at your own risk.
        </p>
      </article>

      <article class="term-entry">
        <h2>4. Updates</h2>
        <p>
          Terms may be updated over time. Continued use after updates indicates
          acceptance of the revised terms.
        </p>
        <p>
          Major changes may be surfaced through this site or linked
          communication channels.
        </p>
      </article>
    </div>
  </section>

  <section class="section-band contact-band wide-panel" data-reveal>
    <div class="page-container contact-layout frost-panel text-panel">
      <div>
        <p class="eyebrow">Contact</p>
        <h2>Need clarification?</h2>
        <p>
          For terms-related questions, reach out through the links below or
          visit the
          <a href="/about">About page</a>.
        </p>
      </div>

      <div class="contact-links">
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
      </div>
    </div>
  </section>
</main>

<style>
  .page-wrapper {
    min-height: 100vh;
  }

  .intro-band {
    padding-top: 4.25rem;
    padding-bottom: 2.8rem;
  }

  .eyebrow {
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--text-soft);
  }

  .intro-layout {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(280px, 0.85fr);
    gap: 1.2rem;
  }

  .intro-layout h1 {
    margin: 0.45rem 0 0;
    color: var(--text-main);
    font-size: clamp(2rem, 5.7vw, 3.7rem);
    letter-spacing: -0.02em;
    line-height: 1.05;
  }

  .lead {
    margin: 0.95rem 0 0;
    max-width: 64ch;
    color: var(--text-muted);
    line-height: 1.72;
    font-size: 1.04rem;
  }

  .intro-panel {
    padding: 1.2rem;
  }

  .intro-panel h2 {
    margin: 0;
    color: var(--text-main);
    font-size: 1.15rem;
  }

  .intro-panel ul {
    margin: 0.85rem 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 0.58rem;
  }

  .intro-panel li {
    display: flex;
    gap: 0.58rem;
    color: var(--text-muted);
    line-height: 1.52;
  }

  .intro-panel i {
    margin-top: 0.2rem;
    color: var(--brand-400);
  }

  .terms-grid {
    display: grid;
    gap: 0.9rem;
  }

  .term-entry {
    border-left: 3px solid color-mix(in srgb, var(--brand-500) 58%, transparent);
    padding: 0.15rem 0 0.15rem 0.95rem;
  }

  .term-entry h2 {
    margin: 0;
    color: var(--text-main);
    font-size: clamp(1.08rem, 2.8vw, 1.38rem);
    letter-spacing: -0.01em;
  }

  .term-entry p {
    margin: 0.55rem 0 0;
    color: var(--text-muted);
    line-height: 1.68;
    max-width: 84ch;
  }

  .contact-band {
    padding-top: 2rem;
    padding-bottom: 2.7rem;
  }

  .text-panel {
    padding: clamp(1.4rem, 3vw, 2.4rem) !important;
  }

  .contact-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(260px, 0.8fr);
    gap: 1rem;
    align-items: center;
    padding: 1.6rem 0;
  }

  .contact-layout h2 {
    margin: 0.42rem 0 0;
    color: var(--text-main);
    font-size: clamp(1.35rem, 3.4vw, 2rem);
    line-height: 1.12;
  }

  .contact-layout p {
    margin: 0.7rem 0 0;
    color: var(--text-muted);
    line-height: 1.65;
  }

  .contact-layout a:not(.contact-link) {
    color: var(--brand-300);
  }

  .contact-layout a:not(.contact-link):hover {
    color: var(--accent-500);
  }

  .contact-links {
    display: grid;
    gap: 0.6rem;
  }

  .contact-link {
    border: 1px solid var(--line-soft);
    background: rgba(88, 101, 242, 0.06);
    border-radius: 10px;
    padding: 0.66rem 0.82rem;
    text-decoration: none;
    color: var(--text-main);
    display: inline-flex;
    align-items: center;
    gap: 0.58rem;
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
    .contact-layout {
      grid-template-columns: 1fr;
    }

    .intro-band {
      padding-top: 3.2rem;
      padding-bottom: 2.2rem;
    }
  }
</style>
