<script lang="ts">
  const socials = [
    { href: '/github', label: 'Luuk on GitHub', icon: 'fa-brands fa-github' },
    { href: '/linkedin', label: 'Luuk on LinkedIn', icon: 'fa-brands fa-linkedin-in' },
    { href: '/discord', label: 'Luuk on Discord', icon: 'fa-brands fa-discord' },
    { href: '/modrinth', label: 'Luuk on Modrinth', icon: 'fa-solid fa-cube' }
  ];
</script>

<footer class="site-footer">
  <div class="footer-inner">
    <div class="footer-main">
      <a class="footer-wordmark" href="/"><img src="/brand-mark.svg" alt="Kablan logo" />KABLAN<span>.NL</span></a>
      <p>A personal index of software, experiments and useful things.</p>
      <div class="footer-socials">
        {#each socials as social}
          <a href={social.href} target="_blank" rel="noreferrer" aria-label={social.label} title={social.label}><i class={social.icon} aria-hidden="true"></i></a>
        {/each}
      </div>
    </div>
    <div class="footer-links">
      <div><span class="footer-label">Explore</span><a href="/projects">Project index</a><a href="/about">About Luuk</a></div>
      <div><span class="footer-label">Elsewhere</span><a href="/github">Source code on GitHub <i class="fa-solid fa-arrow-up-right-from-square"></i></a><a href="/discord">Discord community <i class="fa-solid fa-arrow-up-right-from-square"></i></a><a href="https://luuks-lab.kablan.nl" target="_blank" rel="noreferrer">Luuk’s Lab <i class="fa-solid fa-arrow-up-right-from-square"></i></a></div>
      <div><span class="footer-label">Information</span><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/donate" target="_blank" rel="noreferrer">Support <i class="fa-solid fa-arrow-up-right-from-square"></i></a></div>
    </div>
    <div class="footer-bottom"><span>© {new Date().getFullYear()} Luuk Kablan</span><span>Designed and built with intent.</span><a href="#top">Back to top <i class="fa-solid fa-arrow-up"></i></a></div>
  </div>
</footer>

<style>
  .site-footer { margin-top: 5rem; border-top: 1px solid rgba(255,255,255,.07); background: rgba(10, 14, 20, 0.72); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); }
  .footer-inner { width: min(1180px, calc(100% - 48px)); margin: auto; padding: 3rem 0 1.25rem; }
  .footer-main { display: grid; grid-template-columns: 1fr minmax(200px, 1fr) auto; align-items: center; gap: 2rem; padding-bottom: 2.4rem; }
  .footer-wordmark { display:flex;align-items:center;gap:.65rem;font-weight: 800; letter-spacing: .08em; text-decoration: none; font-size: 1.1rem; } .footer-wordmark img{width:30px;height:30px}
  .footer-wordmark span { color: var(--text-soft); font-weight: 500; }
  .footer-main p { max-width: 34ch; color: var(--text-muted); font-size: .86rem; }
  .footer-socials { display: flex; gap: .5rem; }
  .footer-socials a { width: 36px; height: 36px; display: grid; place-items: center; border: 1px solid var(--line-soft); border-radius: 50%; color: var(--text-muted); font-size: .9rem; text-decoration: none; transition: color .2s, border-color .2s; }
  .footer-socials a:hover { color: var(--brand-500); border-color: var(--brand-500); }
  .footer-links { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem; padding: 1.6rem 0 2.2rem; border-top: 1px solid var(--line-soft); }
  .footer-links > div { display: flex; flex-direction: column; align-items: flex-start; gap: .55rem; }
  .footer-label { margin-bottom: .35rem; color: var(--text-soft); font: .68rem var(--font-mono); letter-spacing: .09em; text-transform: uppercase; }
  .footer-links a { color: var(--text-muted); text-decoration: none; font-size: .82rem; }
  .footer-links a:hover { color: var(--brand-500); }
  .footer-links a i { font-size: .72rem; margin-left: .3rem; }
  .footer-bottom { display: flex; justify-content: space-between; flex-wrap: wrap; gap: .8rem; padding-top: 1rem; border-top: 1px solid var(--line-soft); color: var(--text-soft); font: .68rem var(--font-mono); }
  .footer-bottom a { color: var(--text-muted); text-decoration: none; }
  @media(max-width: 700px) { .footer-main { grid-template-columns: 1fr; gap: .5rem; align-items: start; } .footer-socials { margin-top: .7rem; } .footer-links { gap: 1rem; } }
  @media(max-width: 480px) { .footer-inner { width: calc(100% - 32px); } .footer-links { grid-template-columns: repeat(2, 1fr); } .footer-bottom { flex-direction: column; } }
</style>
