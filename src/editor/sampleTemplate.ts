/** Clean, neutral portfolio / studio landing page template without gradients or AI marketing fluff. */

export const sampleHtml = `
<body>
  <header class="site-header">
    <nav class="nav-container">
      <div class="nav-brand">Studio Craft</div>
      <div class="nav-links">
        <a href="#about" class="nav-link">About</a>
        <a href="#services" class="nav-link">Services</a>
        <a href="#work" class="nav-link">Selected Work</a>
        <a href="#contact" class="nav-cta">Get in Touch</a>
      </div>
    </nav>
  </header>

  <main>
    <section class="hero-section">
      <div class="hero-container">
        <span class="hero-tag">Design & Engineering Studio</span>
        <h1 class="hero-title">Designing deliberate digital products & brand systems</h1>
        <p class="hero-description">We partner with founders and product teams to conceptualise, design, and build thoughtful web experiences with precision and longevity.</p>
        <div class="hero-actions">
          <a href="#work" class="btn-primary">View Selected Work</a>
          <a href="#services" class="btn-secondary">Our Capabilities</a>
        </div>
      </div>
    </section>

    <section id="services" class="services-section">
      <div class="section-container">
        <div class="section-header">
          <h2 class="section-title">Core Disciplines</h2>
          <p class="section-subtitle">Focused craftsmanship across strategy, interface design, and modern front-end architecture.</p>
        </div>
        
        <div class="services-grid">
          <div class="service-card">
            <span class="service-index">01</span>
            <h3 class="service-title">Product Design</h3>
            <p class="service-text">User research, interaction architecture, responsive interface systems, and design tokens built for real software products.</p>
          </div>
          
          <div class="service-card">
            <span class="service-index">02</span>
            <h3 class="service-title">Design Systems</h3>
            <p class="service-text">Cohesive UI component libraries, documentation, and accessible patterns that keep engineering and product aligned.</p>
          </div>
          
          <div class="service-card">
            <span class="service-index">03</span>
            <h3 class="service-title">Web Development</h3>
            <p class="service-text">Fast, accessible, and performant web implementations using contemporary standards, clean markup, and semantic CSS.</p>
          </div>
        </div>
      </div>
    </section>

    <section id="work" class="work-section">
      <div class="section-container">
        <div class="section-header">
          <h2 class="section-title">Featured Projects</h2>
          <p class="section-subtitle">A glimpse into recent design and technical collaborations.</p>
        </div>

        <div class="work-grid">
          <article class="work-card">
            <div class="work-placeholder">
              <span class="work-tag">Interface Design</span>
            </div>
            <h3 class="work-title">Linear Flow Application</h3>
            <p class="work-meta">Desktop & web workspace for asynchronous engineering workflows.</p>
          </article>

          <article class="work-card">
            <div class="work-placeholder">
              <span class="work-tag">Brand & Web</span>
            </div>
            <h3 class="work-title">Kinetics Data Platform</h3>
            <p class="work-meta">Marketing site and product documentation for a developer platform.</p>
          </article>
        </div>
      </div>
    </section>

    <section id="contact" class="contact-section">
      <div class="contact-box">
        <h2 class="contact-title">Have a project in mind?</h2>
        <p class="contact-text">We are currently accepting new projects and advisory engagements for the upcoming quarter.</p>
        <a href="mailto:hello@studiocraft.example" class="btn-primary">Start a Conversation</a>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="footer-container">
      <div class="footer-brand">
        <div class="footer-logo">Studio Craft</div>
        <p class="footer-note">Independent design & technology practice.</p>
      </div>
      <div class="footer-nav">
        <a href="#about" class="footer-link">About</a>
        <a href="#services" class="footer-link">Services</a>
        <a href="#work" class="footer-link">Work</a>
        <a href="#contact" class="footer-link">Contact</a>
      </div>
    </div>
    <div class="footer-bottom">
      <p>© 2026 Studio Craft. All rights reserved.</p>
    </div>
  </footer>
</body>
`;

export const sampleCss = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #18181B;
    background: #FFFFFF;
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
  }

  /* ── Navigation ── */
  .site-header {
    border-bottom: 1px solid #E4E4E7;
    background: #FFFFFF;
  }
  .nav-container {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 18px 40px;
    max-width: 1200px;
    margin: 0 auto;
  }
  .nav-brand {
    font-size: 18px;
    font-weight: 700;
    color: #18181B;
    letter-spacing: -0.02em;
  }
  .nav-links {
    display: flex;
    align-items: center;
    gap: 32px;
  }
  .nav-link {
    text-decoration: none;
    color: #71717A;
    font-size: 14px;
    font-weight: 500;
    transition: color 0.15s ease;
  }
  .nav-link:hover {
    color: #18181B;
  }
  .nav-cta {
    text-decoration: none;
    background: #18181B;
    color: #FFFFFF;
    padding: 9px 18px;
    border-radius: 6px;
    font-size: 13px;
    font-weight: 600;
    transition: background-color 0.15s ease;
  }
  .nav-cta:hover {
    background: #27272A;
  }

  /* ── Hero ── */
  .hero-section {
    padding: 96px 24px 80px;
    background: #FFFFFF;
    border-bottom: 1px solid #F4F4F5;
  }
  .hero-container {
    max-width: 820px;
    margin: 0 auto;
    text-align: center;
  }
  .hero-tag {
    display: inline-block;
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #6D28D9;
    background: #FAF5FF;
    border: 1px solid #EDE9FE;
    padding: 4px 12px;
    border-radius: 20px;
    margin-bottom: 24px;
  }
  .hero-title {
    font-size: 46px;
    font-weight: 700;
    line-height: 1.18;
    color: #18181B;
    letter-spacing: -0.03em;
    margin-bottom: 24px;
  }
  .hero-description {
    font-size: 18px;
    color: #71717A;
    max-width: 640px;
    margin: 0 auto 36px;
    line-height: 1.65;
  }
  .hero-actions {
    display: flex;
    gap: 12px;
    justify-content: center;
    flex-wrap: wrap;
  }
  .btn-primary {
    display: inline-block;
    text-decoration: none;
    background: #18181B;
    color: #FFFFFF;
    padding: 12px 24px;
    border-radius: 6px;
    font-weight: 600;
    font-size: 14px;
    border: 1px solid #18181B;
    transition: background 0.15s ease;
  }
  .btn-primary:hover {
    background: #27272A;
  }
  .btn-secondary {
    display: inline-block;
    text-decoration: none;
    background: #FFFFFF;
    color: #18181B;
    padding: 12px 24px;
    border-radius: 6px;
    font-weight: 600;
    font-size: 14px;
    border: 1px solid #E4E4E7;
    transition: background 0.15s ease, border-color 0.15s ease;
  }
  .btn-secondary:hover {
    background: #F4F4F5;
    border-color: #D4D4D8;
  }

  /* ── Services / Disciplines ── */
  .services-section {
    padding: 88px 24px;
    background: #FAFAFA;
    border-bottom: 1px solid #E4E4E7;
  }
  .section-container {
    max-width: 1120px;
    margin: 0 auto;
  }
  .section-header {
    margin-bottom: 48px;
    text-align: left;
  }
  .section-title {
    font-size: 28px;
    font-weight: 700;
    color: #18181B;
    letter-spacing: -0.02em;
    margin-bottom: 8px;
  }
  .section-subtitle {
    font-size: 15px;
    color: #71717A;
    max-width: 600px;
  }
  .services-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 24px;
  }
  .service-card {
    background: #FFFFFF;
    padding: 32px;
    border: 1px solid #E4E4E7;
    border-radius: 8px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
  }
  .service-index {
    display: inline-block;
    font-size: 12px;
    font-weight: 700;
    color: #6D28D9;
    letter-spacing: 0.05em;
    margin-bottom: 16px;
  }
  .service-title {
    font-size: 18px;
    font-weight: 600;
    color: #18181B;
    margin-bottom: 10px;
  }
  .service-text {
    font-size: 14px;
    color: #71717A;
    line-height: 1.6;
  }

  /* ── Selected Work ── */
  .work-section {
    padding: 88px 24px;
    background: #FFFFFF;
  }
  .work-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(420px, 1fr));
    gap: 32px;
  }
  .work-card {
    text-decoration: none;
    color: inherit;
  }
  .work-placeholder {
    height: 240px;
    background: #F4F4F5;
    border: 1px solid #E4E4E7;
    border-radius: 8px;
    margin-bottom: 16px;
    display: flex;
    align-items: flex-start;
    padding: 16px;
  }
  .work-tag {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    background: #FFFFFF;
    color: #71717A;
    border: 1px solid #E4E4E7;
    padding: 4px 8px;
    border-radius: 4px;
  }
  .work-title {
    font-size: 18px;
    font-weight: 600;
    color: #18181B;
    margin-bottom: 4px;
  }
  .work-meta {
    font-size: 13px;
    color: #71717A;
  }

  /* ── Contact ── */
  .contact-section {
    padding: 80px 24px;
    background: #FAFAFA;
    border-top: 1px solid #E4E4E7;
  }
  .contact-box {
    max-width: 680px;
    margin: 0 auto;
    text-align: center;
    padding: 48px 32px;
    background: #FFFFFF;
    border: 1px solid #E4E4E7;
    border-radius: 12px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
  }
  .contact-title {
    font-size: 26px;
    font-weight: 700;
    color: #18181B;
    letter-spacing: -0.02em;
    margin-bottom: 10px;
  }
  .contact-text {
    font-size: 15px;
    color: #71717A;
    margin-bottom: 28px;
    max-width: 480px;
    margin-left: auto;
    margin-right: auto;
  }

  /* ── Footer ── */
  .site-footer {
    background: #FFFFFF;
    border-top: 1px solid #E4E4E7;
    padding: 48px 24px 32px;
  }
  .footer-container {
    max-width: 1120px;
    margin: 0 auto;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 32px;
    flex-wrap: wrap;
  }
  .footer-logo {
    font-size: 16px;
    font-weight: 700;
    color: #18181B;
    margin-bottom: 4px;
  }
  .footer-note {
    font-size: 13px;
    color: #71717A;
  }
  .footer-nav {
    display: flex;
    gap: 24px;
  }
  .footer-link {
    text-decoration: none;
    color: #71717A;
    font-size: 13px;
    transition: color 0.15s ease;
  }
  .footer-link:hover {
    color: #18181B;
  }
  .footer-bottom {
    max-width: 1120px;
    margin: 32px auto 0;
    padding-top: 24px;
    border-top: 1px solid #F4F4F5;
    font-size: 12px;
    color: #A1A1AA;
    text-align: center;
  }
`;
