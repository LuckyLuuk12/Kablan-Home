<script lang="ts">
  import Seo from "$lib/components/Seo.svelte";
</script>

<Seo
  title="Privacy Policy | Luuk Kablan"
  description="Read the Privacy Policy for kablan.nl to learn how Luuk Kablan handles personal information, cookies, advertising, third-party services and data requests."
  path="/privacy"
  image="/og-image.png"
/>

<main class="page-wrapper">
  <section class="section-band intro-band is-flat" data-reveal>
    <div class="page-container intro-layout">
      <div>
        <p class="eyebrow">Privacy</p>
        <h1>Your privacy, clearly explained.</h1>
        <p class="lead">
          This page outlines what data may be processed when you use this site,
          why it is processed, and what choices you have.
        </p>
      </div>

      <aside class="intro-panel glass-panel">
        <h2>At a glance</h2>
        <ul>
          <li>
            <i class="fa-solid fa-check"></i><span>
              Minimal personal data handling
            </span>
          </li>
          <li>
            <i class="fa-solid fa-check"></i><span>
              Cookie consent controls ad loading
            </span>
          </li>
          <li>
            <i class="fa-solid fa-check"></i><span>
              Third-party links have their own policies
            </span>
          </li>
        </ul>
      </aside>
    </div>
  </section>

  <section class="section-band" data-reveal>
    <div class="page-container policy-grid frost-panel text-panel">
      <article class="policy-entry">
        <h2>1. Information Collected</h2>
        <p>
          Basic technical information such as IP address, browser type, and
          visited pages may be collected through normal server logging and
          third-party services used on this site.
        </p>
        <p>
          This information is used for site operation, aggregate analytics, and
          reliability improvements.
        </p>
      </article>

      <article class="policy-entry">
        <h2>2. Cookies and Advertising</h2>
        <p>
          Google AdSense may be used to serve ads. AdSense can place cookies and
          process usage data to personalize or measure advertising.
        </p>
        <p>
          You can accept or refuse advertising cookies through the consent
          banner. If refused, ad scripts are not loaded.
        </p>
        <p>
          The homepage sets one functional cookie, <code>
            kablan_tree_seed
          </code>, holding a random number that decides the shape of the tree in
          the background. It contains no personal data, is never sent to third
          parties and expires after 24 hours, after which you get a new tree.
        </p>
      </article>

      <article class="policy-entry">
        <h2>3. Third-Party Services</h2>
        <p>
          This site links to third-party services (for example GitHub, LinkedIn,
          Ko-fi, and related project sites). Those services operate under their
          own privacy policies.
        </p>
        <p>I am not responsible for external service data practices.</p>
      </article>

      <article class="policy-entry">
        <h2>4. Data Requests</h2>
        <p>
          If you have a request related to data access, correction, or deletion,
          use the contact options on the <a href="/about">About page</a>.
        </p>
        <p>
          Requests are handled promptly in line with applicable regulations.
        </p>
      </article>
    </div>
  </section>

  <section class="section-band contact-band wide-panel" data-reveal>
    <div class="page-container contact-layout frost-panel text-panel">
      <div>
        <p class="eyebrow">Contact</p>
        <h2>Questions about privacy?</h2>
        <p>Reach out through one of these channels:</p>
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

  .policy-grid {
    display: grid;
    gap: 0.9rem;
  }

  .policy-entry {
    border-left: 3px solid color-mix(in srgb, var(--brand-500) 58%, transparent);
    padding: 0.15rem 0 0.15rem 0.95rem;
  }

  .policy-entry h2 {
    margin: 0;
    color: var(--text-main);
    font-size: clamp(1.08rem, 2.8vw, 1.38rem);
    letter-spacing: -0.01em;
  }

  .policy-entry p {
    margin: 0.55rem 0 0;
    color: var(--text-muted);
    line-height: 1.68;
    max-width: 84ch;
  }

  .policy-entry a {
    color: var(--brand-300);
  }

  .policy-entry a:hover {
    color: var(--accent-500);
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
