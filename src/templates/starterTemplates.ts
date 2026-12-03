import type { VFScreen } from '../types/componentModel.ts';
import { sampleHtml, sampleCss } from '../editor/sampleTemplate.ts';
import { WEB_INSPIRED_TEMPLATES } from './webInspiredTemplates.ts';

export interface WebsiteTemplate {
  id: string;
  title: string;
  category:
    | 'Portfolio'
    | 'Business'
    | 'Landing Page'
    | 'Agency'
    | 'Blog'
    | 'Product Page'
    | 'Education'
    | 'E-commerce'
    | 'Social';
  description: string;
  badge: string;
  previewColor: string;
  html: string;
  css: string;
  inspiredBy?: string;
  inspiredLabel?: string;
  isPriority?: boolean;
  accentRole?: 'cyan' | 'purple' | 'green' | 'coral' | 'amber';
  sectionHighlights?: string[];
}

export { WEB_INSPIRED_TEMPLATES };

export interface MobileTemplate {
  id: string;
  title: string;
  category: 'Education' | 'Productivity' | 'E-commerce' | 'Finance' | 'Health and Fitness' | 'Travel' | 'Social';
  description: string;
  badge: string;
  previewColor: string;
  screens: VFScreen[];
}

/** Original, rich website templates ready to load into GrapesJS */
export const WEBSITE_TEMPLATES: WebsiteTemplate[] = [
  {
    id: 'web-portfolio-minimal',
    title: 'Minimalist Studio & Portfolio',
    category: 'Portfolio',
    description: 'Clean typography-driven portfolio for designers, architects, and engineering agencies.',
    badge: 'Popular',
    previewColor: 'from-purple-600 to-indigo-700',
    html: sampleHtml,
    css: sampleCss,
  },
  {
    id: 'web-saas-landing',
    title: 'Modern SaaS Product Launch',
    category: 'Landing Page',
    description: 'Conversion-focused landing page with hero, metric highlights, feature grid, and newsletter CTA.',
    badge: 'New',
    previewColor: 'from-violet-600 to-purple-800',
    html: `
<body>
  <header style="padding: 20px 40px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #E4E4E7; background: #FFFFFF;">
    <div style="font-weight: 800; font-size: 18px; color: #6D28D9; letter-spacing: -0.5px;">NovaFlow</div>
    <nav style="display: flex; gap: 24px; align-items: center;">
      <a href="#features" style="text-decoration: none; color: #52525B; font-size: 14px; font-weight: 500;">Features</a>
      <a href="#metrics" style="text-decoration: none; color: #52525B; font-size: 14px; font-weight: 500;">Metrics</a>
      <a href="#pricing" style="text-decoration: none; color: #52525B; font-size: 14px; font-weight: 500;">Pricing</a>
      <a href="#start" style="text-decoration: none; background: #6D28D9; color: #FFFFFF; padding: 8px 18px; border-radius: 8px; font-size: 13px; font-weight: 600;">Get Started</a>
    </nav>
  </header>
  <main style="max-width: 1140px; margin: 0 auto; padding: 60px 24px;">
    <section style="text-align: center; padding: 40px 0 60px;">
      <span style="display: inline-block; padding: 6px 14px; background: #FAF5FF; color: #6D28D9; border-radius: 999px; font-size: 12px; font-weight: 600; margin-bottom: 16px; border: 1px solid #EDE9FE;">Next-Gen Analytics Platform</span>
      <h1 style="font-size: 52px; font-weight: 800; color: #09090B; line-height: 1.15; letter-spacing: -1.5px; margin: 0 0 20px;">Transform your data into actionable product velocity</h1>
      <p style="font-size: 18px; color: #71717A; max-width: 640px; margin: 0 auto 32px; line-height: 1.6;">Build, analyze, and optimize customer journeys with real-time telemetry, automated funnels, and predictive retention insights.</p>
      <div style="display: flex; gap: 12px; justify-content: center;">
        <a href="#start" style="text-decoration: none; background: #6D28D9; color: #FFFFFF; padding: 14px 28px; border-radius: 10px; font-size: 14px; font-weight: 600; box-shadow: 0 4px 14px rgba(109,40,217,0.3);">Start Free Trial</a>
        <a href="#demo" style="text-decoration: none; background: #FFFFFF; color: #18181B; border: 1px solid #E4E4E7; padding: 14px 28px; border-radius: 10px; font-size: 14px; font-weight: 600;">Book a Demo</a>
      </div>
    </section>
    <section id="features" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px; padding: 40px 0;">
      <div style="background: #FFFFFF; border: 1px solid #E4E4E7; border-radius: 14px; padding: 32px;">
        <div style="width: 44px; height: 44px; background: #FAF5FF; color: #6D28D9; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-weight: 700; margin-bottom: 16px;">⚡</div>
        <h3 style="font-size: 18px; font-weight: 700; color: #18181B; margin: 0 0 8px;">Sub-millisecond Queries</h3>
        <p style="font-size: 14px; color: #71717A; line-height: 1.5; margin: 0;">Instant aggregations across billions of events without complex database indexes or warehouse latency.</p>
      </div>
      <div style="background: #FFFFFF; border: 1px solid #E4E4E7; border-radius: 14px; padding: 32px;">
        <div style="width: 44px; height: 44px; background: #FAF5FF; color: #6D28D9; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-weight: 700; margin-bottom: 16px;">🎯</div>
        <h3 style="font-size: 18px; font-weight: 700; color: #18181B; margin: 0 0 8px;">Automated Cohort Funnels</h3>
        <p style="font-size: 14px; color: #71717A; line-height: 1.5; margin: 0;">Uncover friction points and customer drop-offs with continuous cohort tracking and step analysis.</p>
      </div>
      <div style="background: #FFFFFF; border: 1px solid #E4E4E7; border-radius: 14px; padding: 32px;">
        <div style="width: 44px; height: 44px; background: #FAF5FF; color: #6D28D9; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-weight: 700; margin-bottom: 16px;">🛡️</div>
        <h3 style="font-size: 18px; font-weight: 700; color: #18181B; margin: 0 0 8px;">Zero Data Leakage</h3>
        <p style="font-size: 14px; color: #71717A; line-height: 1.5; margin: 0;">SOC2 Type II certified with end-to-end client tokenization and GDPR compliance built in.</p>
      </div>
    </section>
  </main>
</body>`,
    css: `* { box-sizing: border-box; } body { margin: 0; font-family: 'Inter', system-ui, sans-serif; background-color: #FAFAFC; color: #18181B; }`,
  },
  {
    id: 'web-agency-creative',
    title: 'Apex Creative Agency',
    category: 'Agency',
    description: 'Bold visual showcase for digital production studios, brand consultants, and media firms.',
    badge: 'Featured',
    previewColor: 'from-fuchsia-600 to-purple-700',
    html: `
<body>
  <header style="padding: 24px 48px; display: flex; justify-content: space-between; align-items: center; background: #18181B; color: #FFFFFF;">
    <div style="font-size: 20px; font-weight: 800; letter-spacing: -1px;">APEX.STUDIO</div>
    <div style="display: flex; gap: 20px; font-size: 13px; font-weight: 500;">
      <span>Case Studies</span>
      <span>About</span>
      <span>Capabilities</span>
      <span style="color: #A78BFA;">Contact</span>
    </div>
  </header>
  <section style="background: #18181B; color: #FFFFFF; padding: 80px 48px; text-align: left;">
    <h1 style="font-size: 64px; font-weight: 800; line-height: 1.05; letter-spacing: -2px; max-width: 800px; margin: 0 0 24px;">We shape digital products that define categories.</h1>
    <p style="font-size: 18px; color: #A1A1AA; max-width: 580px; line-height: 1.6; margin: 0 0 36px;">Strategy, creative direction, and full-stack execution for forward-thinking brands.</p>
    <button style="background: #7C3AED; color: #FFFFFF; border: none; padding: 14px 32px; border-radius: 999px; font-size: 14px; font-weight: 600; cursor: pointer;">Explore Showreel</button>
  </section>
</body>`,
    css: `* { box-sizing: border-box; } body { margin: 0; font-family: 'Inter', system-ui, sans-serif; background: #18181B; color: #FFFFFF; }`,
  },
  {
    id: 'web-business-consulting',
    title: 'Vanguard Strategic Advisory',
    category: 'Business',
    description: 'Corporate advisory and enterprise consulting firm template with practice areas, leadership proof, and booking CTA.',
    badge: 'Executive',
    previewColor: 'from-slate-700 to-indigo-900',
    html: `
<body>
  <header style="border-bottom: 1px solid #E2E8F0; background: #FFFFFF; padding: 20px 48px; display: flex; justify-content: space-between; align-items: center;">
    <div style="font-weight: 800; font-size: 20px; color: #0F172A; letter-spacing: -0.5px;">VANGUARD <span style="color: #4F46E5; font-size: 14px; font-weight: 600;">PARTNERS</span></div>
    <nav style="display: flex; gap: 28px; align-items: center; font-size: 14px; font-weight: 500;">
      <a href="#practices" style="color: #475569; text-decoration: none;">Practice Areas</a>
      <a href="#stats" style="color: #475569; text-decoration: none;">Track Record</a>
      <a href="#insights" style="color: #475569; text-decoration: none;">Insights</a>
      <a href="#contact" style="background: #0F172A; color: #FFFFFF; padding: 9px 20px; border-radius: 6px; text-decoration: none; font-weight: 600;">Schedule Briefing</a>
    </nav>
  </header>
  <main>
    <section style="max-width: 1200px; margin: 0 auto; padding: 80px 24px; text-align: center;">
      <span style="text-transform: uppercase; letter-spacing: 0.1em; font-size: 12px; font-weight: 700; color: #4F46E5; background: #EEF2FF; padding: 6px 16px; border-radius: 999px;">Enterprise Strategic Advisory</span>
      <h1 style="font-size: 52px; font-weight: 800; color: #0F172A; letter-spacing: -1.5px; line-height: 1.15; max-width: 860px; margin: 24px auto;">Guiding transformative decisions for market leaders</h1>
      <p style="font-size: 19px; color: #64748B; max-width: 660px; margin: 0 auto 36px; line-height: 1.6;">We counsel boards, chief executives, and institutional investors through high-stakes acquisitions, organizational redesign, and digital expansion.</p>
      <div style="display: flex; gap: 14px; justify-content: center;">
        <a href="#contact" style="background: #4F46E5; color: #FFFFFF; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px;">Book Strategic Review</a>
        <a href="#practices" style="background: #FFFFFF; color: #0F172A; border: 1px solid #CBD5E1; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px;">Explore Capabilities</a>
      </div>
    </section>

    <section id="stats" style="background: #0F172A; color: #FFFFFF; padding: 60px 24px;">
      <div style="max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 32px; text-align: center;">
        <div>
          <div style="font-size: 42px; font-weight: 800; color: #818CF8;">$6.4B</div>
          <p style="color: #94A3B8; font-size: 14px; margin-top: 6px;">Transaction Value Advised</p>
        </div>
        <div>
          <div style="font-size: 42px; font-weight: 800; color: #818CF8;">340+</div>
          <p style="color: #94A3B8; font-size: 14px; margin-top: 6px;">Enterprise Engagements</p>
        </div>
        <div>
          <div style="font-size: 42px; font-weight: 800; color: #818CF8;">96%</div>
          <p style="color: #94A3B8; font-size: 14px; margin-top: 6px;">Client Mandate Retention</p>
        </div>
        <div>
          <div style="font-size: 42px; font-weight: 800; color: #818CF8;">18</div>
          <p style="color: #94A3B8; font-size: 14px; margin-top: 6px;">Global Jurisdictions</p>
        </div>
      </div>
    </section>

    <section id="practices" style="max-width: 1200px; margin: 0 auto; padding: 80px 24px;">
      <h2 style="font-size: 32px; font-weight: 800; color: #0F172A; text-align: center; margin-bottom: 48px;">Core Practice Disciplines</h2>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 28px;">
        <div style="border: 1px solid #E2E8F0; border-radius: 12px; padding: 32px; background: #FFFFFF;">
          <h3 style="font-size: 20px; font-weight: 700; color: #0F172A; margin: 0 0 12px;">Corporate Strategy</h3>
          <p style="font-size: 15px; color: #64748B; line-height: 1.6; margin: 0;">Market entry dynamics, business model disruption, and portfolio resource reallocation for long-term equity growth.</p>
        </div>
        <div style="border: 1px solid #E2E8F0; border-radius: 12px; padding: 32px; background: #FFFFFF;">
          <h3 style="font-size: 20px; font-weight: 700; color: #0F172A; margin: 0 0 12px;">M&A & Capital Markets</h3>
          <p style="font-size: 15px; color: #64748B; line-height: 1.6; margin: 0;">Buy-side and sell-side diligence, joint venture structuring, and post-merger operational synergy realization.</p>
        </div>
        <div style="border: 1px solid #E2E8F0; border-radius: 12px; padding: 32px; background: #FFFFFF;">
          <h3 style="font-size: 20px; font-weight: 700; color: #0F172A; margin: 0 0 12px;">Operational Transformation</h3>
          <p style="font-size: 15px; color: #64748B; line-height: 1.6; margin: 0;">Supply chain resilience, enterprise technology modernization, and overhead optimization.</p>
        </div>
      </div>
    </section>
  </main>
</body>`,
    css: `* { box-sizing: border-box; } body { margin: 0; font-family: 'Inter', system-ui, sans-serif; background: #F8FAFC; color: #0F172A; }`,
  },
  {
    id: 'web-editorial-blog',
    title: 'The Horizon Journal',
    category: 'Blog',
    description: 'Clean editorial magazine template for design publications, independent writers, and technical thought leadership.',
    badge: 'Editorial',
    previewColor: 'from-amber-600 to-stone-800',
    html: `
<body>
  <div style="border-bottom: 1px solid #E5E5E5; padding: 10px 32px; text-align: center; font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373;">
    Volume IV • Issue 28 • Perspectives on Digital Design & Computing
  </div>
  <header style="padding: 40px 32px 30px; text-align: center; border-bottom: 2px solid #171717;">
    <h1 style="font-size: 48px; font-weight: 900; letter-spacing: -2px; margin: 0; color: #171717; font-family: 'Playfair Display', Georgia, serif;">THE HORIZON JOURNAL</h1>
    <p style="font-size: 14px; text-transform: uppercase; letter-spacing: 0.15em; color: #525252; margin-top: 10px;">Critical Essays on Interfaces, Aesthetics, and Systems</p>
  </header>
  <main style="max-width: 1140px; margin: 0 auto; padding: 48px 24px;">
    <article style="margin-bottom: 60px; padding-bottom: 48px; border-bottom: 1px solid #E5E5E5;">
      <span style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #C2410C;">Featured Essay</span>
      <h2 style="font-size: 38px; font-weight: 800; color: #171717; line-height: 1.2; letter-spacing: -1px; margin: 12px 0 16px;">The Architecture of Quiet Interfaces in an Era of Infinite Velocity</h2>
      <p style="font-size: 17px; line-height: 1.7; color: #525252; max-width: 840px;">Why the next decade of user interface design will celebrate restraint, low cognitive friction, and intentional typographic hierarchy over gamified engagement metrics.</p>
      <div style="font-size: 13px; color: #737373; margin-top: 16px;">By Marcus Vance • 12 min read • October 2026</div>
    </article>

    <section style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 36px;">
      <article>
        <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #737373;">Typography</span>
        <h3 style="font-size: 21px; font-weight: 700; color: #171717; margin: 8px 0 10px; line-height: 1.3;">Variable Typefaces as Structural Web Elements</h3>
        <p style="font-size: 14px; color: #525252; line-height: 1.6;">How dynamic optical sizing and weight axes reduce payload while preserving reading comfort across device densities.</p>
      </article>
      <article>
        <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #737373;">Systems</span>
        <h3 style="font-size: 21px; font-weight: 700; color: #171717; margin: 8px 0 10px; line-height: 1.3;">The Longevity Crisis in Modern Web Frameworks</h3>
        <p style="font-size: 14px; color: #525252; line-height: 1.6;">Investigating why digital publications from 15 years ago still render faithfully, while yesterday's reactive pipelines break without continuous maintenance.</p>
      </article>
      <article>
        <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #737373;">Philosophy</span>
        <h3 style="font-size: 21px; font-weight: 700; color: #171717; margin: 8px 0 10px; line-height: 1.3;">Spatial Canvas as the Natural Heir to Paper</h3>
        <p style="font-size: 14px; color: #525252; line-height: 1.6;">Mapping how infinite zoom, non-linear document staging, and direct manipulation alter creative cognitive endurance.</p>
      </article>
    </section>
  </main>
</body>`,
    css: `* { box-sizing: border-box; } body { margin: 0; font-family: 'Inter', system-ui, sans-serif; background: #FAFAFA; color: #171717; }`,
  },
  {
    id: 'web-product-audio',
    title: 'Lumina Studio Headphones',
    category: 'Product Page',
    description: 'High-converting product landing page for hardware devices, consumer electronics, and modern retail launches.',
    badge: 'Hardware',
    previewColor: 'from-zinc-800 to-neutral-950',
    html: `
<body>
  <header style="background: #09090B; color: #FFFFFF; padding: 20px 48px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #27272A;">
    <div style="font-weight: 800; font-size: 18px; letter-spacing: -0.5px;">LUMINA <span style="font-weight: 400; color: #A1A1AA;">ACOUSTICS</span></div>
    <div style="display: flex; gap: 24px; align-items: center; font-size: 13px;">
      <span style="color: #A1A1AA;">Acoustics</span>
      <span style="color: #A1A1AA;">Battery</span>
      <span style="color: #A1A1AA;">Reviews</span>
      <a href="#order" style="background: #FFFFFF; color: #09090B; padding: 8px 18px; border-radius: 999px; text-decoration: none; font-weight: 700;">Pre-Order $349</a>
    </div>
  </header>
  <main>
    <section style="background: #09090B; color: #FFFFFF; padding: 90px 24px 80px; text-align: center;">
      <span style="color: #A855F7; font-size: 12px; font-weight: 700; letter-spacing: 0.15em; text-transform: uppercase;">Reference Grade Wireless Audio</span>
      <h1 style="font-size: 58px; font-weight: 900; letter-spacing: -2px; margin: 20px 0 16px; line-height: 1.1;">Pure Sound. Zero Distortion.</h1>
      <p style="font-size: 18px; color: #A1A1AA; max-width: 620px; margin: 0 auto 36px; line-height: 1.6;">Engineered with custom 40mm Beryllium diaphragms and lossless low-latency audio transmission for master-quality monitoring anywhere.</p>
      <div style="display: flex; gap: 14px; justify-content: center; margin-bottom: 50px;">
        <a href="#order" style="background: #9333EA; color: #FFFFFF; padding: 14px 32px; border-radius: 999px; font-weight: 700; text-decoration: none; font-size: 15px;">Order Lumina Pro</a>
        <a href="#specs" style="background: transparent; color: #FFFFFF; border: 1px solid #3F3F46; padding: 14px 32px; border-radius: 999px; font-weight: 600; text-decoration: none; font-size: 15px;">Technical Specs</a>
      </div>
    </section>

    <section id="specs" style="background: #18181B; color: #FFFFFF; padding: 60px 24px;">
      <div style="max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px;">
        <div style="background: #27272A; border-radius: 16px; padding: 28px;">
          <div style="color: #C084FC; font-size: 28px; font-weight: 800; margin-bottom: 6px;">40mm</div>
          <h3 style="font-size: 17px; font-weight: 700; margin: 0 0 8px;">Beryllium Diaphragms</h3>
          <p style="font-size: 13px; color: #A1A1AA; line-height: 1.5; margin: 0;">Uncompromising transient response from 5Hz to 48kHz without harmonic smearing.</p>
        </div>
        <div style="background: #27272A; border-radius: 16px; padding: 28px;">
          <div style="color: #C084FC; font-size: 28px; font-weight: 800; margin-bottom: 6px;">45 Hrs</div>
          <h3 style="font-size: 17px; font-weight: 700; margin: 0 0 8px;">Active Playtime</h3>
          <p style="font-size: 13px; color: #A1A1AA; line-height: 1.5; margin: 0;">Rapid USB-C charge provides 6 hours of playback in just 10 minutes of charging.</p>
        </div>
        <div style="background: #27272A; border-radius: 16px; padding: 28px;">
          <div style="color: #C084FC; font-size: 28px; font-weight: 800; margin-bottom: 6px;">-38 dB</div>
          <h3 style="font-size: 17px; font-weight: 700; margin: 0 0 8px;">Hybrid Active Cancellation</h3>
          <p style="font-size: 13px; color: #A1A1AA; line-height: 1.5; margin: 0;">Quad-microphone beamforming array isolates and eliminates ambient room and transit noise.</p>
        </div>
      </div>
    </section>
  </main>
</body>`,
    css: `* { box-sizing: border-box; } body { margin: 0; font-family: 'Inter', system-ui, sans-serif; background: #09090B; color: #FFFFFF; }`,
  },
  {
    id: 'web-3d-agency-holographic',
    title: 'Aura 3D Creative Studio',
    category: 'Agency',
    description: 'Canva & Dotlinecode inspired digital agency: crisp white canvas, bold editorial typography, floating iridescent crystal, 3D tilt cards, and cursor tracking.',
    badge: '3D Interactive',
    previewColor: 'from-fuchsia-600 via-purple-600 to-cyan-500',
    html: `
<body>
  <!-- Header Navigation -->
  <header style="padding: 24px 48px; display: flex; justify-content: space-between; align-items: center; background: #FFFFFF; border-bottom: 1px solid #F4F4F5; position: sticky; top: 0; z-index: 100;">
    <div style="font-size: 20px; font-weight: 900; letter-spacing: -1px; color: #09090B; display: flex; align-items: center; gap: 8px;">
      <span>AURA.STUDIO</span>
      <span style="font-size: 10px; font-weight: 700; background: #FAF5FF; color: #7C3AED; padding: 2px 8px; border-radius: 999px; border: 1px solid #EDE9FE;">3D</span>
    </div>
    <nav style="display: flex; gap: 32px; align-items: center; font-size: 14px; font-weight: 600;">
      <a href="#work" style="color: #52525B; text-decoration: none; transition: color 0.2s;">Selected Work</a>
      <a href="#capabilities" style="color: #52525B; text-decoration: none; transition: color 0.2s;">Capabilities</a>
      <a href="#about" style="color: #52525B; text-decoration: none; transition: color 0.2s;">Philosophy</a>
      <a href="#contact" style="background: #09090B; color: #FFFFFF; padding: 10px 24px; border-radius: 999px; text-decoration: none; font-size: 13px; font-weight: 700;">Start Project</a>
    </nav>
  </header>

  <main>
    <!-- Hero Section with Floating Iridescent 3D Crystal Gem -->
    <section style="background: #FFFFFF; color: #18181B; padding: 90px 48px 80px; position: relative; overflow: hidden; border-bottom: 1px solid #F4F4F5;">
      <div style="max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 48px; align-items: center;">
        <div>
          <span style="display: inline-block; padding: 6px 16px; background: #FAF5FF; color: #7C3AED; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 24px; text-transform: uppercase; border: 1px solid #EDE9FE;">Spatial Design & Web3 Media</span>
          <h1 style="font-size: 60px; font-weight: 900; line-height: 1.05; letter-spacing: -2px; margin: 0 0 24px; color: #09090B;">We sculpt digital dimensions that defy the flat web.</h1>
          <p style="font-size: 19px; color: #52525B; line-height: 1.6; margin: 0 0 36px; max-width: 520px;">Blending real-time 3D shaders, cursor physics, and crisp typography for forward-thinking brands who refuse to be forgotten.</p>
          <div style="display: flex; gap: 14px;">
            <a href="#work" style="background: #09090B; color: #FFFFFF; padding: 14px 34px; border-radius: 999px; font-weight: 700; font-size: 14px; text-decoration: none; box-shadow: 0 4px 14px rgba(0,0,0,0.15);">Explore Showreel</a>
            <a href="#contact" style="background: #FFFFFF; color: #09090B; border: 1px solid #E4E4E7; padding: 14px 30px; border-radius: 999px; font-weight: 600; font-size: 14px; text-decoration: none;">Book Studio Call</a>
          </div>
        </div>

        <div class="vf-3d-scene" data-vf-3d="gem" data-vf-motion="mouse-follow" data-vf-sensitivity="30" style="min-height: 420px;">
          <div class="vf-3d-viewport vf-motion-float">
            <div class="vf-gem-3d vf-motion-iridescent" style="transform: scale(1.4);">
              <div class="vf-gem-shape">
                <div class="vf-gem-facet-overlay"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3D Interactive Feature Cards Section -->
    <section id="capabilities" style="padding: 90px 48px; background: #FAFAFC; border-bottom: 1px solid #F4F4F5;">
      <div style="max-width: 1200px; margin: 0 auto;">
        <div style="text-align: center; max-width: 640px; margin: 0 auto 56px;">
          <span style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #7C3AED;">Spatial Capabilities</span>
          <h2 style="font-size: 40px; font-weight: 900; letter-spacing: -1.5px; margin: 12px 0 16px; color: #09090B;">Crafted for touch and gaze</h2>
          <p style="font-size: 16px; color: #71717A; line-height: 1.6;">Interact directly with each component below to experience real-time 3D depth, specular glares, and dynamic perspective.</p>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 28px;">
          <div class="vf-3d-tilt-card" data-vf-3d="card">
            <div class="vf-tilt-glare"></div>
            <div class="vf-tilt-inner">
              <span style="display: inline-block; padding: 4px 12px; background: #FAF5FF; color: #7C3AED; border-radius: 999px; font-size: 11px; font-weight: 700; margin-bottom: 14px;">01 • SHADERS</span>
              <h3 style="font-size: 22px; font-weight: 800; color: #09090B; margin: 0 0 12px;">Real-Time Iridescence</h3>
              <p style="font-size: 14px; color: #71717A; line-height: 1.6; margin: 0 0 20px;">Lightweight mathematical procedural shaders that calculate chromatic refraction and surface light dispersion at a solid 60 FPS.</p>
              <span style="font-size: 13px; font-weight: 700; color: #7C3AED;">Hover & Tilt Card →</span>
            </div>
          </div>

          <div class="vf-3d-tilt-card" data-vf-3d="card">
            <div class="vf-tilt-glare"></div>
            <div class="vf-tilt-inner">
              <span style="display: inline-block; padding: 4px 12px; background: #ECFEFF; color: #0891B2; border-radius: 999px; font-size: 11px; font-weight: 700; margin-bottom: 14px;">02 • PHYSICS</span>
              <h3 style="font-size: 22px; font-weight: 800; color: #09090B; margin: 0 0 12px;">Kinematic Parallax</h3>
              <p style="font-size: 14px; color: #71717A; line-height: 1.6; margin: 0 0 20px;">Smooth spring-damped lerp interpolation translates cursor coordinates into organic spatial depth without jarring snaps.</p>
              <span style="font-size: 13px; font-weight: 700; color: #0891B2;">Hover & Tilt Card →</span>
            </div>
          </div>

          <div class="vf-3d-tilt-card" data-vf-3d="card">
            <div class="vf-tilt-glare"></div>
            <div class="vf-tilt-inner">
              <span style="display: inline-block; padding: 4px 12px; background: #FDF4FF; color: #C026D3; border-radius: 999px; font-size: 11px; font-weight: 700; margin-bottom: 14px;">03 • STORYTELLING</span>
              <h3 style="font-size: 22px; font-weight: 800; color: #09090B; margin: 0 0 12px;">Rotational Storytelling</h3>
              <p style="font-size: 14px; color: #71717A; line-height: 1.6; margin: 0 0 20px;">Scroll-linked dimensional rotation where models pivot organically as users traverse down your narrative journey.</p>
              <span style="font-size: 13px; font-weight: 700; color: #C026D3;">Hover & Tilt Card →</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Central Rotating Holographic Cube & Metric Proof -->
    <section style="padding: 90px 48px; background: #FFFFFF; border-bottom: 1px solid #F4F4F5;">
      <div style="max-width: 1100px; margin: 0 auto; text-align: center;">
        <span style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #7C3AED;">Spatial Showcase</span>
        <h2 style="font-size: 38px; font-weight: 900; letter-spacing: -1px; margin: 12px 0 32px; color: #09090B;">Engineered with CSS 3D Geometry</h2>
        
        <div class="vf-3d-scene" data-vf-3d="cube" data-vf-motion="mouse-follow" data-vf-sensitivity="20" style="padding: 30px 0;">
          <div class="vf-3d-viewport vf-motion-float">
            <div class="vf-cube-3d vf-motion-spin">
              <div class="vf-cube-face vf-cube-front">AURA</div>
              <div class="vf-cube-face vf-cube-back">FUTURE</div>
              <div class="vf-cube-face vf-cube-right">SPATIAL</div>
              <div class="vf-cube-face vf-cube-left">DESIGN</div>
              <div class="vf-cube-face vf-cube-top">3D</div>
              <div class="vf-cube-face vf-cube-bottom">FORGE</div>
            </div>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 32px; margin-top: 50px; border-top: 1px solid #F4F4F5; padding-top: 50px;">
          <div>
            <div style="font-size: 46px; font-weight: 900; color: #7C3AED; letter-spacing: -1px;">140+</div>
            <p style="color: #71717A; font-size: 14px; margin: 8px 0 0; font-weight: 500;">Immersive 3D Launches</p>
          </div>
          <div>
            <div style="font-size: 46px; font-weight: 900; color: #0891B2; letter-spacing: -1px;">60 FPS</div>
            <p style="color: #71717A; font-size: 14px; margin: 8px 0 0; font-weight: 500;">Silky GPU Runtime</p>
          </div>
          <div>
            <div style="font-size: 46px; font-weight: 900; color: #C026D3; letter-spacing: -1px;">99.4%</div>
            <p style="color: #71717A; font-size: 14px; margin: 8px 0 0; font-weight: 500;">Client Satisfaction Rating</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Selected Works Grid -->
    <section id="work" style="padding: 90px 48px; background: #FAFAFC;">
      <div style="max-width: 1200px; margin: 0 auto;">
        <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 48px;">
          <div>
            <span style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #7C3AED;">Recent Commissions</span>
            <h2 style="font-size: 38px; font-weight: 900; letter-spacing: -1px; margin: 8px 0 0; color: #09090B;">Featured Spatial Case Studies</h2>
          </div>
          <a href="#contact" style="color: #7C3AED; font-size: 14px; font-weight: 700; text-decoration: none;">View Archive →</a>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 32px;">
          <div style="background: #FFFFFF; border: 1px solid #E4E4E7; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.04);">
            <div style="height: 240px; background: linear-gradient(135deg, #FAF5FF 0%, #EDE9FE 100%); display: flex; align-items: center; justify-content: center; font-size: 48px;">
              💎
            </div>
            <div style="padding: 24px;">
              <span style="font-size: 11px; font-weight: 700; color: #7C3AED; text-transform: uppercase;">Hardware • Switzerland</span>
              <h3 style="font-size: 20px; font-weight: 800; color: #09090B; margin: 8px 0 8px;">Kroma Spatial Audio</h3>
              <p style="font-size: 14px; color: #71717A; line-height: 1.5; margin: 0;">3D product configurator and interactive acoustics explorer for high-end reference audio.</p>
            </div>
          </div>

          <div style="background: #FFFFFF; border: 1px solid #E4E4E7; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.04);">
            <div style="height: 240px; background: linear-gradient(135deg, #ECFEFF 0%, #CFFAFE 100%); display: flex; align-items: center; justify-content: center; font-size: 48px;">
              ⚡
            </div>
            <div style="padding: 24px;">
              <span style="font-size: 11px; font-weight: 700; color: #0891B2; text-transform: uppercase;">Fintech • Singapore</span>
              <h3 style="font-size: 20px; font-weight: 800; color: #09090B; margin: 8px 0 8px;">Aether Protocol</h3>
              <p style="font-size: 14px; color: #71717A; line-height: 1.5; margin: 0;">Multi-dimensional network visualization for global settlement corridors and liquidity routing.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <!-- Footer -->
  <footer id="contact" style="background: #09090B; color: #FFFFFF; padding: 80px 48px 40px; text-align: center;">
    <div style="max-width: 680px; margin: 0 auto;">
      <h2 style="font-size: 42px; font-weight: 900; letter-spacing: -1.5px; margin: 0 0 16px;">Ready to create something dimensionally extraordinary?</h2>
      <p style="font-size: 16px; color: #A1A1AA; line-height: 1.6; margin: 0 0 36px;">Schedule a direct consultation with our creative director and spatial engineering team.</p>
      <a href="mailto:hello@aura3d.studio" style="display: inline-block; background: #FFFFFF; color: #09090B; padding: 14px 36px; border-radius: 999px; font-weight: 700; font-size: 15px; text-decoration: none;">hello@aura3d.studio</a>
      <div style="margin-top: 60px; font-size: 12px; color: #71717A; border-top: 1px solid #27272A; padding-top: 30px;">
        © 2026 AURA 3D STUDIO. All rights reserved. Built with VisualForge 3D Engine.
      </div>
    </div>
  </footer>
</body>`,
    css: `* { box-sizing: border-box; } body { margin: 0; font-family: 'Inter', system-ui, sans-serif; background: #FFFFFF; color: #18181B; }`,
  },
  {
    id: 'web-3d-web3-chaingpt',
    title: 'Nexus AI & Web3 Protocol',
    category: 'Landing Page',
    description: 'Dark cinematic platform inspired by ChainGPT: luminous holographic 3D centerpiece, glowing neon particle aura, and layered glassmorphism.',
    badge: '3D Web3',
    previewColor: 'from-violet-900 via-purple-800 to-cyan-600',
    html: `
<body>
  <!-- Header Navigation -->
  <header style="padding: 20px 48px; display: flex; justify-content: space-between; align-items: center; background: rgba(9, 9, 13, 0.85); backdrop-filter: blur(12px); border-bottom: 1px solid rgba(255, 255, 255, 0.08); position: sticky; top: 0; z-index: 100;">
    <div style="font-size: 20px; font-weight: 900; letter-spacing: -0.5px; color: #FFFFFF; display: flex; align-items: center; gap: 10px;">
      <span style="color: #06B6D4;">NEXUS</span><span>//AI</span>
      <span style="font-size: 10px; font-weight: 700; background: rgba(6, 182, 212, 0.15); color: #22D3EE; padding: 2px 8px; border-radius: 999px; border: 1px solid rgba(6, 182, 212, 0.3);">● MAINNET LIVE</span>
    </div>
    <nav style="display: flex; gap: 28px; align-items: center; font-size: 13px; font-weight: 600;">
      <a href="#protocol" style="color: #94A3B8; text-decoration: none; transition: color 0.2s;">Protocol</a>
      <a href="#telemetry" style="color: #94A3B8; text-decoration: none; transition: color 0.2s;">Telemetry</a>
      <a href="#nodes" style="color: #94A3B8; text-decoration: none; transition: color 0.2s;">Neural Nodes</a>
      <a href="#app" style="background: linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%); color: #FFFFFF; padding: 9px 22px; border-radius: 8px; text-decoration: none; font-weight: 700; box-shadow: 0 0 15px rgba(6, 182, 212, 0.4);">Launch DApp</a>
    </nav>
  </header>

  <main style="background: #09090D; color: #FFFFFF; position: relative;">
    <!-- Hero Section with Central 3D Cyber Torus Knot -->
    <section style="padding: 100px 48px 90px; position: relative; overflow: hidden; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
      <div style="position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 850px; height: 380px; background: radial-gradient(ellipse at center, rgba(124, 58, 237, 0.22) 0%, rgba(6, 182, 212, 0.08) 50%, transparent 70%); pointer-events: none;"></div>

      <div style="max-width: 1240px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 48px; align-items: center; position: relative; z-index: 2;">
        <div>
          <span style="display: inline-block; padding: 6px 16px; background: rgba(6, 182, 212, 0.1); color: #22D3EE; border: 1px solid rgba(6, 182, 212, 0.3); border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 24px;">Decentralized Neural Computing</span>
          <h1 style="font-size: 58px; font-weight: 900; line-height: 1.08; letter-spacing: -2px; margin: 0 0 24px; color: #FFFFFF;">Autonomous AI Infrastructure for Web3 Protocols</h1>
          <p style="font-size: 18px; color: #94A3B8; line-height: 1.6; margin: 0 0 36px; max-width: 520px;">Unleash high-throughput model inferencing, trustless agent swarms, and on-chain verification powered by cryptographic consensus.</p>
          <div style="display: flex; gap: 14px;">
            <a href="#app" style="background: linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%); color: #FFFFFF; padding: 14px 32px; border-radius: 10px; font-weight: 700; font-size: 14px; text-decoration: none; box-shadow: 0 0 25px rgba(6, 182, 212, 0.45);">Launch Terminal</a>
            <a href="#docs" style="background: rgba(255, 255, 255, 0.05); color: #F1F5F9; border: 1px solid rgba(255, 255, 255, 0.15); padding: 14px 28px; border-radius: 10px; font-weight: 600; font-size: 14px; text-decoration: none;">Read Whitepaper</a>
          </div>
        </div>

        <div class="vf-3d-scene" data-vf-3d="torus">
          <canvas class="vf-3d-canvas" data-vf-mesh="torus" data-vf-color="#7C3AED" data-vf-accent="#06B6D4" width="460" height="400"></canvas>
        </div>
      </div>
    </section>

    <!-- Telemetry Stats -->
    <section id="telemetry" style="padding: 60px 48px; background: rgba(18, 18, 24, 0.6); border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
      <div style="max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 32px; text-align: center;">
        <div>
          <div style="font-size: 44px; font-weight: 900; color: #22D3EE; font-family: monospace;">4.8M+</div>
          <p style="color: #94A3B8; font-size: 13px; margin-top: 8px; text-transform: uppercase; letter-spacing: 0.05em;">Inferences Executed</p>
        </div>
        <div>
          <div style="font-size: 44px; font-weight: 900; color: #A78BFA; font-family: monospace;">&lt; 65ms</div>
          <p style="color: #94A3B8; font-size: 13px; margin-top: 8px; text-transform: uppercase; letter-spacing: 0.05em;">Network Latency</p>
        </div>
        <div>
          <div style="font-size: 44px; font-weight: 900; color: #22D3EE; font-family: monospace;">$240M+</div>
          <p style="color: #94A3B8; font-size: 13px; margin-top: 8px; text-transform: uppercase; letter-spacing: 0.05em;">Total Value Secured</p>
        </div>
        <div>
          <div style="font-size: 44px; font-weight: 900; color: #A78BFA; font-family: monospace;">18,400+</div>
          <p style="color: #94A3B8; font-size: 13px; margin-top: 8px; text-transform: uppercase; letter-spacing: 0.05em;">Active Neural Nodes</p>
        </div>
      </div>
    </section>

    <!-- Dark 3D Tilt Cards Feature Section -->
    <section id="protocol" style="padding: 90px 48px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
      <div style="max-width: 1200px; margin: 0 auto;">
        <div style="text-align: center; max-width: 600px; margin: 0 auto 56px;">
          <span style="font-size: 11px; font-weight: 700; color: #22D3EE; text-transform: uppercase; letter-spacing: 0.1em;">Neural Architecture</span>
          <h2 style="font-size: 38px; font-weight: 900; letter-spacing: -1.5px; margin: 12px 0 16px;">Engineered for Decentralized Scale</h2>
          <p style="font-size: 15px; color: #94A3B8; line-height: 1.6;">Hover any card to experience responsive 3D tilt perspective and cyber glow illumination.</p>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 28px;">
          <div class="vf-3d-tilt-card vf-dark-card" data-vf-3d="card">
            <div class="vf-tilt-glare"></div>
            <div class="vf-tilt-inner">
              <span style="display: inline-block; padding: 4px 10px; background: rgba(124, 58, 237, 0.2); color: #C4B5FD; border-radius: 6px; font-size: 11px; font-weight: 700; margin-bottom: 14px;">PROTOCOL 01</span>
              <h3 style="font-size: 20px; font-weight: 800; margin: 0 0 10px;">Zero-Knowledge Inferencing</h3>
              <p style="font-size: 14px; color: #94A3B8; line-height: 1.6; margin: 0 0 16px;">Verify that AI model outputs were genuinely computed without revealing sensitive weights or prompt parameters.</p>
              <span style="font-size: 12px; font-weight: 700; color: #22D3EE;">Inspect Circuit →</span>
            </div>
          </div>

          <div class="vf-3d-tilt-card vf-dark-card" data-vf-3d="card">
            <div class="vf-tilt-glare"></div>
            <div class="vf-tilt-inner">
              <span style="display: inline-block; padding: 4px 10px; background: rgba(6, 182, 212, 0.2); color: #67E8F9; border-radius: 6px; font-size: 11px; font-weight: 700; margin-bottom: 14px;">PROTOCOL 02</span>
              <h3 style="font-size: 20px; font-weight: 800; margin: 0 0 10px;">Autonomous Agent Swarms</h3>
              <p style="font-size: 14px; color: #94A3B8; line-height: 1.6; margin: 0 0 16px;">Deploy coordinated AI swarms that execute smart contract arbitrage, security auditing, and liquidity management 24/7.</p>
              <span style="font-size: 12px; font-weight: 700; color: #22D3EE;">Deploy Swarm →</span>
            </div>
          </div>

          <div class="vf-3d-tilt-card vf-dark-card" data-vf-3d="card">
            <div class="vf-tilt-glare"></div>
            <div class="vf-tilt-inner">
              <span style="display: inline-block; padding: 4px 10px; background: rgba(124, 58, 237, 0.2); color: #C4B5FD; border-radius: 6px; font-size: 11px; font-weight: 700; margin-bottom: 14px;">PROTOCOL 03</span>
              <h3 style="font-size: 20px; font-weight: 800; margin: 0 0 10px;">Decentralized GPU Mesh</h3>
              <p style="font-size: 14px; color: #94A3B8; line-height: 1.6; margin: 0 0 16px;">Aggregate consumer and enterprise compute clusters into a unified low-latency tensor processing fabric.</p>
              <span style="font-size: 12px; font-weight: 700; color: #22D3EE;">Join Mesh →</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Floating 3D Celestial Glass Sphere Section -->
    <section id="nodes" style="padding: 90px 48px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
      <div style="max-width: 1100px; margin: 0 auto; text-align: center;">
        <span style="font-size: 11px; font-weight: 700; color: #22D3EE; text-transform: uppercase; letter-spacing: 0.1em;">Orbital Consensus</span>
        <h2 style="font-size: 38px; font-weight: 900; letter-spacing: -1.5px; margin: 12px 0 20px;">Luminous Celestial Sphere</h2>
        <p style="font-size: 15px; color: #94A3B8; max-width: 580px; margin: 0 auto 36px; line-height: 1.6;">Interactive spherical glass node with specular highlights and an orbital cyber ring revolving in 3D perspective.</p>

        <div class="vf-3d-scene" data-vf-3d="sphere" data-vf-motion="mouse-follow" data-vf-sensitivity="22">
          <div class="vf-3d-viewport vf-motion-float">
            <div class="vf-sphere-3d">
              <div class="vf-sphere-orb"></div>
              <div class="vf-orbit-ring"></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <!-- Footer -->
  <footer style="background: #050508; color: #94A3B8; padding: 60px 48px 30px; text-align: center; border-top: 1px solid rgba(255, 255, 255, 0.08);">
    <div style="max-width: 1100px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; font-size: 12px;">
      <div>© 2026 NEXUS PROTOCOL. All rights reserved.</div>
      <div style="display: flex; gap: 24px;">
        <a href="#github" style="color: #94A3B8; text-decoration: none;">GitHub</a>
        <a href="#discord" style="color: #94A3B8; text-decoration: none;">Discord</a>
        <a href="#twitter" style="color: #94A3B8; text-decoration: none;">X (Twitter)</a>
        <a href="#audit" style="color: #22D3EE; text-decoration: none;">Audit Report (CertiK)</a>
      </div>
    </div>
  </footer>
</body>`,
    css: `* { box-sizing: border-box; } body { margin: 0; font-family: 'Inter', system-ui, sans-serif; background: #09090D; color: #FFFFFF; }`,
  },
  {
    id: 'web-3d-portfolio-minimal',
    title: 'Atelier Minimal 3D Portfolio',
    category: 'Portfolio',
    description: 'Clean, restrained editorial portfolio with a centered rotating 3D architectural sculpture and smooth scroll-based reveals.',
    badge: '3D Minimal',
    previewColor: 'from-stone-700 via-zinc-800 to-neutral-900',
    html: `
<body>
  <!-- Editorial Header -->
  <header style="padding: 32px 48px; display: flex; justify-content: space-between; align-items: center; background: #FBFBFA; border-bottom: 1px solid #EAEAE8; position: sticky; top: 0; z-index: 100;">
    <div style="font-size: 15px; font-weight: 800; letter-spacing: 0.05em; color: #18181B; text-transform: uppercase;">
      ATELIER VANCE — SPATIAL ARCHITECTURE
    </div>
    <nav style="display: flex; gap: 32px; font-size: 13px; font-weight: 500;">
      <a href="#works" style="color: #71717A; text-decoration: none;">Monographs</a>
      <a href="#sculpture" style="color: #71717A; text-decoration: none;">Spatial Studies</a>
      <a href="#manifesto" style="color: #71717A; text-decoration: none;">Manifesto</a>
      <a href="#inquire" style="color: #18181B; text-decoration: underline; font-weight: 700;">Inquire</a>
    </nav>
  </header>

  <main style="background: #FBFBFA; color: #18181B;">
    <!-- Hero with Centered Rotating Architectural 3D Sculpture -->
    <section style="padding: 100px 48px 80px; text-align: center; border-bottom: 1px solid #EAEAE8;">
      <div style="max-width: 900px; margin: 0 auto;">
        <span style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.15em; color: #71717A;">Architectural Practice • Zurich & Tokyo</span>
        <h1 style="font-size: 64px; font-weight: 900; letter-spacing: -2.5px; line-height: 1.05; margin: 24px 0 20px; color: #09090B;">Purity of form across tactile and digital dimensions.</h1>
        <p style="font-size: 19px; color: #71717A; max-width: 620px; margin: 0 auto 40px; line-height: 1.6;">Investigating structural equilibrium, light penetration, and digital spatial environments through computational geometry.</p>

        <!-- Centered Rotating 3D Crystal Sculpture with Mouse & Scroll Reactivity -->
        <div id="sculpture" class="vf-3d-scene" data-vf-3d="gem" data-vf-motion="mouse-follow" data-vf-sensitivity="18" style="padding: 20px 0;">
          <div class="vf-3d-viewport vf-motion-float">
            <div class="vf-gem-3d vf-motion-spin-slow" style="transform: scale(1.35);">
              <div class="vf-gem-shape" style="background: linear-gradient(135deg, rgba(228, 228, 231, 0.9) 0%, rgba(161, 161, 170, 0.8) 50%, rgba(113, 113, 122, 0.9) 100%); box-shadow: 0 15px 35px rgba(0,0,0,0.12);">
                <div class="vf-gem-facet-overlay" style="background: rgba(255, 255, 255, 0.5);"></div>
              </div>
            </div>
          </div>
        </div>

        <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #A1A1AA; margin-top: 24px;">Interactive Study 04 • Computational Polyhedron</p>
      </div>
    </section>

    <!-- Selected Monographs Grid -->
    <section id="works" style="padding: 90px 48px; border-bottom: 1px solid #EAEAE8;">
      <div style="max-width: 1200px; margin: 0 auto;">
        <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 48px;">
          <div>
            <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #71717A;">Index 2024–2026</span>
            <h2 style="font-size: 34px; font-weight: 900; letter-spacing: -1px; margin: 6px 0 0; color: #09090B;">Selected Monographs</h2>
          </div>
          <span style="font-size: 13px; color: #71717A;">04 Projects Published</span>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 40px;">
          <article style="border-top: 1px solid #18181B; padding-top: 20px;">
            <div style="font-size: 11px; color: #71717A; margin-bottom: 8px;">01 • RESIDENTIAL</div>
            <h3 style="font-size: 22px; font-weight: 800; color: #09090B; margin: 0 0 10px;">House of Slanted Shadows</h3>
            <p style="font-size: 14px; color: #71717A; line-height: 1.6; margin: 0;">Cast concrete and thermal glass residence nested into the Alpine rock faces of Vals.</p>
          </article>

          <article style="border-top: 1px solid #18181B; padding-top: 20px;">
            <div style="font-size: 11px; color: #71717A; margin-bottom: 8px;">02 • CULTURAL</div>
            <h3 style="font-size: 22px; font-weight: 800; color: #09090B; margin: 0 0 10px;">Kyoto Pavilion of Solitude</h3>
            <p style="font-size: 14px; color: #71717A; line-height: 1.6; margin: 0;">Minimalist cedar timber lattice frame mediating between urban density and meditation gardens.</p>
          </article>

          <article style="border-top: 1px solid #18181B; padding-top: 20px;">
            <div style="font-size: 11px; color: #71717A; margin-bottom: 8px;">03 • SPATIAL WEB</div>
            <h3 style="font-size: 22px; font-weight: 800; color: #09090B; margin: 0 0 10px;">The Infinite Atrium</h3>
            <p style="font-size: 14px; color: #71717A; line-height: 1.6; margin: 0;">Virtual exhibition space commissioned by Basel Art Fair exploring non-Euclidean spatial navigation.</p>
          </article>
        </div>
      </div>
    </section>

    <!-- Manifesto Essay -->
    <section id="manifesto" style="padding: 100px 48px; background: #FFFFFF; border-bottom: 1px solid #EAEAE8;">
      <div style="max-width: 800px; margin: 0 auto;">
        <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #71717A;">Manifesto</span>
        <h2 style="font-size: 36px; font-weight: 900; letter-spacing: -1px; margin: 16px 0 24px; color: #09090B;">Against flat design: Why interfaces must regain weight and spatial gravity.</h2>
        <p style="font-size: 17px; line-height: 1.8; color: #52525B; margin-bottom: 24px;">For fifteen years, digital screens flattened our perception into paper-thin rectangles. We substituted material richness for flat color fills and discarded thousands of years of human spatial intuition.</p>
        <p style="font-size: 17px; line-height: 1.8; color: #52525B; margin-bottom: 0;">Spatial computing is not a gimmick of headsets; it is the natural reconciliation of mathematics, light, and tactile feedback in modern browser interfaces.</p>
      </div>
    </section>
  </main>

  <!-- Inquiries & Colophon -->
  <footer id="inquire" style="padding: 80px 48px; background: #FBFBFA; border-top: 1px solid #EAEAE8;">
    <div style="max-width: 1200px; margin: 0 auto; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 40px;">
      <div>
        <div style="font-size: 18px; font-weight: 800; color: #09090B; margin-bottom: 8px;">ATELIER VANCE</div>
        <p style="font-size: 13px; color: #71717A; line-height: 1.5; margin: 0; max-width: 320px;">Architecture, computational geometry, and spatial media. Zurich • Tokyo.</p>
      </div>
      <div style="font-size: 14px;">
        <div style="font-weight: 700; color: #09090B; margin-bottom: 6px;">New Commissions</div>
        <a href="mailto:studio@ateliervance.ch" style="color: #71717A; text-decoration: none;">studio@ateliervance.ch</a>
      </div>
      <div style="font-size: 12px; color: #A1A1AA;">
        Published with Rebuild 3D Engine • © 2026
      </div>
    </div>
  </footer>
</body>`,
    css: `* { box-sizing: border-box; } body { margin: 0; font-family: 'Inter', system-ui, sans-serif; background: #FBFBFA; color: #18181B; }`,
  },
  ...WEB_INSPIRED_TEMPLATES,
];

/** Original, fully-structured mobile templates with real VFScreen models */
export const MOBILE_TEMPLATES: MobileTemplate[] = [
  {
    id: 'mob-fitness-tracker',
    title: 'PulseFit Health & Workout',
    category: 'Health and Fitness',
    description: 'Fitness mobile app with workout routines, activity streak tracker, and profile progress metrics.',
    badge: 'Popular',
    previewColor: 'from-purple-600 to-indigo-700',
    screens: [
      {
        id: 'screen-fit-home',
        name: 'Dashboard',
        width: 390,
        height: 844,
        backgroundColor: '#FFFFFF',
        elements: [
          {
            id: 'nav-fit-1',
            type: 'Navigation',
            name: 'Header',
            properties: {
              label: 'PulseFit Tracker',
              navItems: [
                { label: 'Today', targetScreenId: 'screen-fit-home' },
                { label: 'Stats', targetScreenId: 'screen-fit-stats' },
              ],
            },
            styles: { backgroundColor: '#FFFFFF', color: '#18181B', padding: '14px 18px' },
          },
          {
            id: 'text-fit-hero',
            type: 'Text',
            name: 'Greeting Text',
            properties: { content: 'Good morning, Alex 👋\nYour streak is 14 days active!' },
            styles: { fontSize: '20px', fontWeight: '700', color: '#18181B', margin: '14px 16px 8px 16px' },
          },
          {
            id: 'card-fit-summary',
            type: 'Card',
            name: 'Daily Calorie Target',
            properties: {
              title: 'Today’s Calorie Burn',
              description: '640 / 800 kcal completed • 75 min active time',
            },
            styles: {
              backgroundColor: '#FAF5FF',
              borderColor: '#EDE9FE',
              borderRadius: '16px',
              padding: '16px',
              margin: '0 16px 14px 16px',
            },
          },
          {
            id: 'btn-fit-start',
            type: 'Button',
            name: 'Start Workout Button',
            properties: {
              label: 'Start Next Workout',
              action: { type: 'navigate', targetScreenId: 'screen-fit-stats' },
            },
            styles: {
              backgroundColor: '#6D28D9',
              color: '#FFFFFF',
              borderRadius: '12px',
              padding: '14px 20px',
              fontWeight: '600',
              margin: '0 16px 16px 16px',
            },
          },
          {
            id: 'list-fit-recent',
            type: 'List',
            name: 'Recent Exercises',
            properties: {
              items: ['Morning High-Intensity Run — 5.2 km', 'Core & Stability Circuit — 25 min', 'Evening Mobility & Stretch — 15 min'],
            },
            styles: { margin: '0 16px 16px 16px' },
          },
          {
            id: 'bottom-fit-nav',
            type: 'BottomNav',
            name: 'Tab Bar',
            properties: {
              tabs: [
                { label: 'Today', targetScreenId: 'screen-fit-home' },
                { label: 'Workouts', targetScreenId: 'screen-fit-stats' },
                { label: 'Profile', targetScreenId: 'screen-fit-stats' },
              ],
            },
            styles: { backgroundColor: '#FFFFFF', borderTop: '1px solid #E4E4E7' },
          },
        ],
      },
      {
        id: 'screen-fit-stats',
        name: 'Weekly Stats',
        width: 390,
        height: 844,
        backgroundColor: '#FFFFFF',
        elements: [
          {
            id: 'nav-stats-1',
            type: 'Navigation',
            name: 'Stats Header',
            properties: {
              label: 'Performance Trends',
              navItems: [{ label: 'Back', targetScreenId: 'screen-fit-home' }],
            },
            styles: { backgroundColor: '#FFFFFF', color: '#18181B' },
          },
          {
            id: 'text-stats-hero',
            type: 'Text',
            name: 'Stats Title',
            properties: { content: 'Weekly Milestone: 4,820 kcal burned' },
            styles: { fontSize: '18px', fontWeight: '700', color: '#18181B', margin: '16px' },
          },
          {
            id: 'card-stats-1',
            type: 'Card',
            name: 'Heart Rate Zone',
            properties: {
              title: 'Average Heart Rate: 138 bpm',
              description: 'Zone 3 (Aerobic Conditioning) maintained for 68% of session time.',
            },
            styles: { backgroundColor: '#F4F4F5', borderRadius: '14px', margin: '0 16px 14px 16px' },
          },
          {
            id: 'btn-stats-back',
            type: 'Button',
            name: 'Return Home Button',
            properties: {
              label: '← Back to Today’s Plan',
              action: { type: 'navigate', targetScreenId: 'screen-fit-home' },
            },
            styles: { backgroundColor: '#18181B', color: '#FFFFFF', borderRadius: '10px', margin: '0 16px' },
          },
        ],
      },
    ],
  },
  {
    id: 'mob-ecommerce-store',
    title: 'Aura Minimalist Store',
    category: 'E-commerce',
    description: 'Clean mobile shopping experience with product banners, price cards, and quick checkout flow.',
    badge: 'Featured',
    previewColor: 'from-indigo-600 to-purple-800',
    screens: [
      {
        id: 'screen-store-home',
        name: 'Shop Feed',
        width: 390,
        height: 844,
        backgroundColor: '#FFFFFF',
        elements: [
          {
            id: 'nav-store-1',
            type: 'Navigation',
            name: 'Store Header',
            properties: {
              label: 'Aura Lifestyle',
              navItems: [{ label: 'Search' }, { label: 'Cart (2)', targetScreenId: 'screen-store-cart' }],
            },
            styles: { backgroundColor: '#FFFFFF', color: '#18181B' },
          },
          {
            id: 'img-store-hero',
            type: 'Image',
            name: 'Collection Banner',
            properties: {
              src: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
              alt: 'Minimalist Watch',
            },
            styles: { height: '180px', borderRadius: '12px', margin: '0 16px 14px 16px' },
          },
          {
            id: 'card-store-product',
            type: 'Card',
            name: 'Featured Item',
            properties: {
              title: 'The Ceramic Chronograph — $240',
              description: 'Matte obsidian finish, sapphire glass, water resistant to 50m.',
            },
            styles: { backgroundColor: '#FAF5FF', borderColor: '#E9D5FF', borderRadius: '14px', margin: '0 16px 14px 16px' },
          },
          {
            id: 'btn-store-buy',
            type: 'Button',
            name: 'View Cart Button',
            properties: {
              label: 'View Bag & Checkout',
              action: { type: 'navigate', targetScreenId: 'screen-store-cart' },
            },
            styles: { backgroundColor: '#6D28D9', color: '#FFFFFF', borderRadius: '12px', margin: '0 16px 16px 16px' },
          },
        ],
      },
      {
        id: 'screen-store-cart',
        name: 'Bag & Checkout',
        width: 390,
        height: 844,
        backgroundColor: '#FFFFFF',
        elements: [
          {
            id: 'nav-cart-1',
            type: 'Navigation',
            name: 'Cart Header',
            properties: {
              label: 'Your Shopping Bag',
              navItems: [{ label: '← Shop', targetScreenId: 'screen-store-home' }],
            },
            styles: { backgroundColor: '#FFFFFF', color: '#18181B' },
          },
          {
            id: 'list-cart-items',
            type: 'List',
            name: 'Order Items',
            properties: {
              items: ['Ceramic Chronograph x 1 — $240.00', 'Leather Travel Pouch x 1 — $45.00', 'Standard Insured Shipping — Free'],
            },
            styles: { margin: '16px' },
          },
          {
            id: 'btn-cart-pay',
            type: 'Button',
            name: 'Complete Order Button',
            properties: {
              label: 'Pay $285.00 with Apple Pay',
              action: { type: 'alert', alertMessage: 'Order confirmed! Receipt sent to your email.' },
            },
            styles: { backgroundColor: '#18181B', color: '#FFFFFF', borderRadius: '12px', margin: '0 16px' },
          },
        ],
      },
    ],
  },
  // ─── Template: Student Planner ───────────────────────────────────────────
  {
    id: 'mob-student-planner',
    title: 'Student Planner',
    category: 'Education',
    description: 'Academic schedule, assignments, and notes manager for students.',
    badge: 'New',
    previewColor: 'from-blue-500 to-indigo-600',
    screens: [
      {
        id: 'sp-screen-home',
        name: 'Home',
        elements: [
          {
            id: 'sp-topbar-home',
            type: 'TopBar',
            name: 'Home TopBar',
            properties: { title: "Today's Schedule", showBackButton: false },
            styles: { backgroundColor: '#3B82F6', color: '#FFFFFF' },
          },
          {
            id: 'sp-text-date',
            type: 'Text',
            name: 'Date Label',
            properties: { text: 'Monday, October 22' },
            styles: { margin: '16px', fontSize: '14px', color: '#6B7280' },
          },
          {
            id: 'sp-list-classes',
            type: 'List',
            name: "Today's Classes",
            properties: {
              items: ['09:00 — Mathematics (Room 204)', '11:00 — Physics Lab (Lab B)', '14:00 — Literature (Room 107)', '16:00 — History (Room 301)'],
            },
            styles: { margin: '0 16px' },
          },
          {
            id: 'sp-btn-assignments',
            type: 'Button',
            name: 'View Assignments Button',
            properties: {
              label: 'View Assignments',
              action: { type: 'navigate', targetScreenId: 'sp-screen-assignments' },
            },
            styles: { backgroundColor: '#3B82F6', color: '#FFFFFF', borderRadius: '10px', margin: '16px' },
          },
        ],
      },
      {
        id: 'sp-screen-assignments',
        name: 'Assignments',
        elements: [
          {
            id: 'sp-topbar-assignments',
            type: 'TopBar',
            name: 'Assignments TopBar',
            properties: { title: 'Assignments', showBackButton: true },
            styles: { backgroundColor: '#3B82F6', color: '#FFFFFF' },
          },
          {
            id: 'sp-checkbox-1',
            type: 'Checkbox',
            name: 'Math Homework',
            properties: { label: 'Math — Chapter 5 Problems (Due Tomorrow)', checked: false },
            styles: { margin: '16px 16px 8px' },
          },
          {
            id: 'sp-checkbox-2',
            type: 'Checkbox',
            name: 'Physics Report',
            properties: { label: 'Physics — Lab Report (Due Friday)', checked: false },
            styles: { margin: '8px 16px' },
          },
          {
            id: 'sp-checkbox-3',
            type: 'Checkbox',
            name: 'Literature Essay',
            properties: { label: 'Literature — Essay Draft (Due Next Mon)', checked: true },
            styles: { margin: '8px 16px' },
          },
          {
            id: 'sp-btn-notes',
            type: 'Button',
            name: 'Go to Notes',
            properties: {
              label: 'Open Notes',
              action: { type: 'navigate', targetScreenId: 'sp-screen-notes' },
            },
            styles: { backgroundColor: '#6366F1', color: '#FFFFFF', borderRadius: '10px', margin: '16px' },
          },
        ],
      },
      {
        id: 'sp-screen-notes',
        name: 'Notes',
        elements: [
          {
            id: 'sp-topbar-notes',
            type: 'TopBar',
            name: 'Notes TopBar',
            properties: { title: 'My Notes', showBackButton: true },
            styles: { backgroundColor: '#3B82F6', color: '#FFFFFF' },
          },
          {
            id: 'sp-card-note-1',
            type: 'Card',
            name: 'Math Note Card',
            properties: { title: 'Calculus — Integration Rules', subtitle: 'Updated Oct 20', content: 'Key formulas: ∫xⁿdx = xⁿ⁺¹/(n+1)+C ...' },
            styles: { margin: '16px 16px 8px', borderRadius: '12px' },
          },
          {
            id: 'sp-card-note-2',
            type: 'Card',
            name: 'Physics Note Card',
            properties: { title: 'Kinematics Summary', subtitle: 'Updated Oct 18', content: 'v = u + at, s = ut + ½at²...' },
            styles: { margin: '8px 16px', borderRadius: '12px' },
          },
        ],
      },
      {
        id: 'sp-screen-settings',
        name: 'Settings',
        elements: [
          {
            id: 'sp-topbar-settings',
            type: 'TopBar',
            name: 'Settings TopBar',
            properties: { title: 'Settings', showBackButton: true },
            styles: { backgroundColor: '#3B82F6', color: '#FFFFFF' },
          },
          {
            id: 'sp-card-user',
            type: 'Card',
            name: 'User Info Card',
            properties: { title: 'Alex Johnson', subtitle: 'Computer Science — Year 2', content: 'alex.johnson@university.edu' },
            styles: { margin: '16px', borderRadius: '12px' },
          },
          {
            id: 'sp-switch-reminders',
            type: 'Switch',
            name: 'Class Reminders Toggle',
            properties: { label: 'Class Reminders', enabled: true },
            styles: { margin: '0 16px 12px' },
          },
          {
            id: 'sp-switch-deadlines',
            type: 'Switch',
            name: 'Deadline Alerts Toggle',
            properties: { label: 'Deadline Alerts', enabled: true },
            styles: { margin: '0 16px' },
          },
        ],
      },
    ],
  },
  // ─── Template: Task Manager ──────────────────────────────────────────────
  {
    id: 'mob-task-manager',
    title: 'Task Manager',
    category: 'Productivity',
    description: 'Simple, focused task management with daily goals and progress tracking.',
    badge: 'Popular',
    previewColor: 'from-green-500 to-emerald-600',
    screens: [
      {
        id: 'tm-screen-dashboard',
        name: 'Dashboard',
        elements: [
          {
            id: 'tm-text-greeting',
            type: 'Heading',
            name: 'Greeting Heading',
            properties: { text: 'Good Morning, Jordan 👋' },
            styles: { margin: '24px 16px 8px', fontSize: '22px', color: '#111827' },
          },
          {
            id: 'tm-card-stats',
            type: 'Card',
            name: 'Daily Stats Card',
            properties: { title: "Today's Progress", subtitle: '5 of 8 tasks complete', content: '🔥 3-day streak' },
            styles: { margin: '8px 16px', borderRadius: '14px', backgroundColor: '#ECFDF5' },
          },
          {
            id: 'tm-list-tasks',
            type: 'List',
            name: 'Priority Tasks',
            properties: { items: ['✅ Send weekly report', '⬜ Review pull request', '⬜ Team standup at 10am', '⬜ Update project docs'] },
            styles: { margin: '8px 16px' },
          },
          {
            id: 'tm-btn-tasklist',
            type: 'Button',
            name: 'All Tasks Button',
            properties: {
              label: 'See All Tasks',
              action: { type: 'navigate', targetScreenId: 'tm-screen-tasklist' },
            },
            styles: { backgroundColor: '#10B981', color: '#FFFFFF', borderRadius: '10px', margin: '16px' },
          },
        ],
      },
      {
        id: 'tm-screen-tasklist',
        name: 'Task List',
        elements: [
          {
            id: 'tm-topbar-tasklist',
            type: 'TopBar',
            name: 'Task List TopBar',
            properties: { title: 'All Tasks', showBackButton: true },
            styles: { backgroundColor: '#10B981', color: '#FFFFFF' },
          },
          {
            id: 'tm-searchbar',
            type: 'SearchBar',
            name: 'Task Search',
            properties: { placeholder: 'Search tasks...' },
            styles: { margin: '12px 16px' },
          },
          {
            id: 'tm-list-all-tasks',
            type: 'List',
            name: 'All Tasks List',
            properties: { items: ['Send weekly report', 'Review pull request', 'Team standup at 10am', 'Update project docs', 'Reply to client email', 'Fix login bug'] },
            styles: { margin: '0 16px' },
          },
          {
            id: 'tm-btn-add',
            type: 'Button',
            name: 'Add Task Button',
            properties: {
              label: '+ Add New Task',
              action: { type: 'navigate', targetScreenId: 'tm-screen-addtask' },
            },
            styles: { backgroundColor: '#059669', color: '#FFFFFF', borderRadius: '10px', margin: '16px' },
          },
        ],
      },
      {
        id: 'tm-screen-addtask',
        name: 'Add Task',
        elements: [
          {
            id: 'tm-topbar-addtask',
            type: 'TopBar',
            name: 'Add Task TopBar',
            properties: { title: 'New Task', showBackButton: true },
            styles: { backgroundColor: '#10B981', color: '#FFFFFF' },
          },
          {
            id: 'tm-input-title',
            type: 'Input',
            name: 'Task Title Input',
            properties: { placeholder: 'Task title', label: 'Title' },
            styles: { margin: '16px 16px 8px' },
          },
          {
            id: 'tm-select-priority',
            type: 'SelectInput',
            name: 'Priority Select',
            properties: {
              label: 'Priority',
              options: [
                { label: 'Low', value: 'Low' },
                { label: 'Medium', value: 'Medium' },
                { label: 'High', value: 'High' },
                { label: 'Urgent', value: 'Urgent' },
              ],
            },
            styles: { margin: '8px 16px' },
          },
          {
            id: 'tm-btn-save',
            type: 'Button',
            name: 'Save Task Button',
            properties: {
              label: 'Save Task',
              action: { type: 'navigate', targetScreenId: 'tm-screen-tasklist' },
            },
            styles: { backgroundColor: '#10B981', color: '#FFFFFF', borderRadius: '10px', margin: '16px' },
          },
        ],
      },
      {
        id: 'tm-screen-completed',
        name: 'Completed',
        elements: [
          {
            id: 'tm-topbar-completed',
            type: 'TopBar',
            name: 'Completed TopBar',
            properties: { title: 'Completed Tasks', showBackButton: true },
            styles: { backgroundColor: '#10B981', color: '#FFFFFF' },
          },
          {
            id: 'tm-list-done',
            type: 'List',
            name: 'Done Tasks List',
            properties: { items: ['✅ Send weekly report', '✅ Design review meeting', '✅ Update dependencies', '✅ Write unit tests'] },
            styles: { margin: '16px' },
          },
          {
            id: 'tm-btn-clear',
            type: 'Button',
            name: 'Clear Completed Button',
            properties: {
              label: 'Clear All Completed',
              action: { type: 'alert', alertMessage: 'All completed tasks cleared!' },
            },
            styles: { backgroundColor: '#EF4444', color: '#FFFFFF', borderRadius: '10px', margin: '0 16px' },
          },
        ],
      },
    ],
  },
  // ─── Template: E-commerce App ────────────────────────────────────────────
  {
    id: 'mob-ecommerce',
    title: 'E-commerce Store',
    category: 'E-commerce',
    description: 'Beautiful product catalog, detail view, and shopping cart for mobile shopping.',
    badge: 'Featured',
    previewColor: 'from-orange-500 to-red-600',
    screens: [
      {
        id: 'ec-screen-home',
        name: 'Home',
        elements: [
          {
            id: 'ec-topbar-home',
            type: 'TopBar',
            name: 'Store TopBar',
            properties: { title: 'Shop Now', showBackButton: false },
            styles: { backgroundColor: '#F97316', color: '#FFFFFF' },
          },
          {
            id: 'ec-searchbar-home',
            type: 'SearchBar',
            name: 'Product Search',
            properties: { placeholder: 'Search products...' },
            styles: { margin: '12px 16px' },
          },
          {
            id: 'ec-productcard-1',
            type: 'ProductCard',
            name: 'Sneakers Product Card',
            properties: { title: 'Air Runner Pro', price: '$89.99', description: 'Lightweight performance sneakers', badge: 'Best Seller' },
            styles: { margin: '8px 16px' },
          },
          {
            id: 'ec-productcard-2',
            type: 'ProductCard',
            name: 'Backpack Product Card',
            properties: { title: 'Urban Backpack 28L', price: '$54.99', description: 'Durable everyday carry', badge: 'New' },
            styles: { margin: '8px 16px' },
          },
          {
            id: 'ec-bottomnav-home',
            type: 'BottomNav',
            name: 'Store Bottom Nav',
            properties: { items: ['Home', 'Categories', 'Cart', 'Profile'] },
            styles: { backgroundColor: '#FFFFFF' },
          },
        ],
      },
      {
        id: 'ec-screen-detail',
        name: 'Product Detail',
        elements: [
          {
            id: 'ec-backbtn-detail',
            type: 'BackButton',
            name: 'Back to Store',
            properties: { label: '← Back' },
            styles: { margin: '16px' },
          },
          {
            id: 'ec-image-product',
            type: 'Image',
            name: 'Product Image',
            properties: { src: '', alt: 'Air Runner Pro', placeholder: 'Product photo' },
            styles: { width: '100%', height: '240px', objectFit: 'cover' },
          },
          {
            id: 'ec-heading-product',
            type: 'Heading',
            name: 'Product Title',
            properties: { text: 'Air Runner Pro' },
            styles: { margin: '16px 16px 4px', fontSize: '22px', color: '#111827' },
          },
          {
            id: 'ec-text-price',
            type: 'Text',
            name: 'Product Price',
            properties: { text: '$89.99' },
            styles: { margin: '0 16px 16px', fontSize: '20px', color: '#F97316', fontWeight: 'bold' },
          },
          {
            id: 'ec-btn-addcart',
            type: 'Button',
            name: 'Add to Cart Button',
            properties: {
              label: 'Add to Cart',
              action: { type: 'navigate', targetScreenId: 'ec-screen-cart' },
            },
            styles: { backgroundColor: '#F97316', color: '#FFFFFF', borderRadius: '12px', margin: '0 16px' },
          },
        ],
      },
      {
        id: 'ec-screen-cart',
        name: 'Cart',
        elements: [
          {
            id: 'ec-topbar-cart',
            type: 'TopBar',
            name: 'Cart TopBar',
            properties: { title: 'Your Cart', showBackButton: true },
            styles: { backgroundColor: '#F97316', color: '#FFFFFF' },
          },
          {
            id: 'ec-list-cart',
            type: 'List',
            name: 'Cart Items',
            properties: { items: ['Air Runner Pro × 1 — $89.99', 'Urban Backpack 28L × 1 — $54.99', 'Standard Shipping — Free'] },
            styles: { margin: '16px' },
          },
          {
            id: 'ec-text-total',
            type: 'Text',
            name: 'Cart Total',
            properties: { text: 'Total: $144.98' },
            styles: { margin: '0 16px 16px', fontSize: '18px', fontWeight: 'bold', color: '#111827' },
          },
          {
            id: 'ec-btn-checkout',
            type: 'Button',
            name: 'Checkout Button',
            properties: {
              label: 'Proceed to Checkout',
              action: { type: 'navigate', targetScreenId: 'ec-screen-confirmed' },
            },
            styles: { backgroundColor: '#EF4444', color: '#FFFFFF', borderRadius: '12px', margin: '0 16px' },
          },
        ],
      },
      {
        id: 'ec-screen-confirmed',
        name: 'Order Confirmed',
        elements: [
          {
            id: 'ec-heading-success',
            type: 'Heading',
            name: 'Order Success Heading',
            properties: { text: '🎉 Order Confirmed!' },
            styles: { margin: '48px 16px 8px', textAlign: 'center', fontSize: '26px', color: '#111827' },
          },
          {
            id: 'ec-text-success-msg',
            type: 'Text',
            name: 'Success Message',
            properties: { text: "Your order #ORD-7821 has been placed. You'll receive a confirmation email shortly." },
            styles: { margin: '0 24px 32px', textAlign: 'center', color: '#6B7280' },
          },
          {
            id: 'ec-btn-backhome',
            type: 'Button',
            name: 'Back Home Button',
            properties: {
              label: 'Continue Shopping',
              action: { type: 'navigate', targetScreenId: 'ec-screen-home' },
            },
            styles: { backgroundColor: '#F97316', color: '#FFFFFF', borderRadius: '12px', margin: '0 16px' },
          },
        ],
      },
    ],
  },
  // ─── Template: Personal Finance ──────────────────────────────────────────
  {
    id: 'mob-finance',
    title: 'Personal Finance',
    category: 'Finance',
    description: 'Track income, expenses, and savings goals with a clean financial dashboard.',
    badge: 'New',
    previewColor: 'from-teal-500 to-cyan-600',
    screens: [
      {
        id: 'pf-screen-dashboard',
        name: 'Dashboard',
        elements: [
          {
            id: 'pf-topbar-dashboard',
            type: 'TopBar',
            name: 'Finance TopBar',
            properties: { title: 'My Finances', showBackButton: false },
            styles: { backgroundColor: '#14B8A6', color: '#FFFFFF' },
          },
          {
            id: 'pf-card-balance',
            type: 'Card',
            name: 'Balance Card',
            properties: { title: 'Total Balance', subtitle: 'Updated just now', content: '$12,450.00' },
            styles: { margin: '16px', borderRadius: '14px', backgroundColor: '#F0FDFA' },
          },
          {
            id: 'pf-list-transactions',
            type: 'List',
            name: 'Recent Transactions',
            properties: { items: ['🛒 Grocery Store — -$62.40', '💼 Salary Deposit — +$3,200.00', '⚡ Electricity Bill — -$84.00', '☕ Coffee Shop — -$5.50'] },
            styles: { margin: '0 16px' },
          },
          {
            id: 'pf-bottomnav',
            type: 'BottomNav',
            name: 'Finance Bottom Nav',
            properties: { items: ['Dashboard', 'Transactions', 'Budget', 'Settings'] },
            styles: { backgroundColor: '#FFFFFF' },
          },
        ],
      },
      {
        id: 'pf-screen-transactions',
        name: 'Transactions',
        elements: [
          {
            id: 'pf-topbar-transactions',
            type: 'TopBar',
            name: 'Transactions TopBar',
            properties: { title: 'All Transactions', showBackButton: true },
            styles: { backgroundColor: '#14B8A6', color: '#FFFFFF' },
          },
          {
            id: 'pf-searchbar-transactions',
            type: 'SearchBar',
            name: 'Transaction Search',
            properties: { placeholder: 'Search transactions...' },
            styles: { margin: '12px 16px' },
          },
          {
            id: 'pf-list-history',
            type: 'List',
            name: 'Transaction History',
            properties: { items: ['🛒 Grocery Store — -$62.40', '💼 Salary Deposit — +$3,200.00', '⚡ Electricity Bill — -$84.00', '☕ Coffee Shop — -$5.50', '🎬 Streaming Sub — -$15.99', '🚗 Fuel — -$48.20'] },
            styles: { margin: '0 16px' },
          },
        ],
      },
      {
        id: 'pf-screen-budget',
        name: 'Budget',
        elements: [
          {
            id: 'pf-topbar-budget',
            type: 'TopBar',
            name: 'Budget TopBar',
            properties: { title: 'Monthly Budget', showBackButton: true },
            styles: { backgroundColor: '#14B8A6', color: '#FFFFFF' },
          },
          {
            id: 'pf-card-food',
            type: 'Card',
            name: 'Food Budget Card',
            properties: { title: '🛒 Food & Groceries', subtitle: '$420 / $500 used', content: '$80 remaining this month' },
            styles: { margin: '16px 16px 8px', borderRadius: '12px' },
          },
          {
            id: 'pf-card-transport',
            type: 'Card',
            name: 'Transport Budget Card',
            properties: { title: '🚗 Transport', subtitle: '$112 / $200 used', content: '$88 remaining this month' },
            styles: { margin: '8px 16px', borderRadius: '12px' },
          },
          {
            id: 'pf-card-entertainment',
            type: 'Card',
            name: 'Entertainment Budget Card',
            properties: { title: '🎬 Entertainment', subtitle: '$75 / $100 used', content: '$25 remaining this month' },
            styles: { margin: '8px 16px', borderRadius: '12px' },
          },
        ],
      },
      {
        id: 'pf-screen-settings',
        name: 'Settings',
        elements: [
          {
            id: 'pf-topbar-settings',
            type: 'TopBar',
            name: 'Settings TopBar',
            properties: { title: 'Settings', showBackButton: true },
            styles: { backgroundColor: '#14B8A6', color: '#FFFFFF' },
          },
          {
            id: 'pf-avatar-user',
            type: 'Avatar',
            name: 'User Avatar',
            properties: { name: 'Morgan Lee', subtitle: 'morgan.lee@email.com' },
            styles: { margin: '16px' },
          },
          {
            id: 'pf-list-options',
            type: 'List',
            name: 'Settings Options',
            properties: { items: ['Change Currency', 'Export CSV Report', 'Linked Accounts', 'Privacy & Security'] },
            styles: { margin: '0 16px 12px' },
          },
          {
            id: 'pf-switch-notify',
            type: 'Switch',
            name: 'Budget Alerts Toggle',
            properties: { label: 'Budget Limit Alerts', enabled: true },
            styles: { margin: '0 16px' },
          },
        ],
      },
    ],
  },
  // ─── Template: Fitness Tracker ───────────────────────────────────────────
  {
    id: 'mob-fitness',
    title: 'Fitness Tracker',
    category: 'Health and Fitness',
    description: 'Daily workout logging, progress monitoring, and fitness goal setting.',
    badge: 'New',
    previewColor: 'from-rose-500 to-pink-600',
    screens: [
      {
        id: 'ft-screen-today',
        name: 'Today',
        elements: [
          {
            id: 'ft-topbar-today',
            type: 'TopBar',
            name: "Today's TopBar",
            properties: { title: "Today's Workout", showBackButton: false },
            styles: { backgroundColor: '#F43F5E', color: '#FFFFFF' },
          },
          {
            id: 'ft-card-summary',
            type: 'Card',
            name: 'Workout Summary Card',
            properties: { title: 'Upper Body Strength', subtitle: '45 min · 380 kcal', content: 'Goal: 3 sets × 4 exercises' },
            styles: { margin: '16px', borderRadius: '14px', backgroundColor: '#FFF1F2' },
          },
          {
            id: 'ft-list-exercises',
            type: 'List',
            name: 'Exercise List',
            properties: { items: ['🏋️ Bench Press — 3 × 10 reps', '💪 Dumbbell Rows — 3 × 12 reps', '🔼 Overhead Press — 3 × 8 reps', '🤸 Tricep Dips — 3 × 15 reps'] },
            styles: { margin: '0 16px' },
          },
          {
            id: 'ft-btn-start',
            type: 'Button',
            name: 'Start Workout Button',
            properties: {
              label: 'Start Workout',
              action: { type: 'navigate', targetScreenId: 'ft-screen-workouts' },
            },
            styles: { backgroundColor: '#F43F5E', color: '#FFFFFF', borderRadius: '12px', margin: '16px' },
          },
        ],
      },
      {
        id: 'ft-screen-workouts',
        name: 'Workouts',
        elements: [
          {
            id: 'ft-topbar-workouts',
            type: 'TopBar',
            name: 'Workouts TopBar',
            properties: { title: 'Programs', showBackButton: true },
            styles: { backgroundColor: '#F43F5E', color: '#FFFFFF' },
          },
          {
            id: 'ft-card-upper',
            type: 'Card',
            name: 'Upper Body Card',
            properties: { title: '💪 Upper Body', subtitle: '6 exercises · 50 min', content: 'Chest, Back, Shoulders, Arms' },
            styles: { margin: '16px 16px 8px', borderRadius: '12px' },
          },
          {
            id: 'ft-card-lower',
            type: 'Card',
            name: 'Lower Body Card',
            properties: { title: '🦵 Lower Body', subtitle: '5 exercises · 40 min', content: 'Quads, Hamstrings, Glutes, Calves' },
            styles: { margin: '8px 16px', borderRadius: '12px' },
          },
          {
            id: 'ft-list-programs',
            type: 'List',
            name: 'All Programs',
            properties: { items: ['🧘 Yoga & Flexibility — 30 min', '🏃 HIIT Cardio — 25 min', '🔥 Full Body Burn — 60 min'] },
            styles: { margin: '8px 16px' },
          },
        ],
      },
      {
        id: 'ft-screen-progress',
        name: 'Progress',
        elements: [
          {
            id: 'ft-topbar-progress',
            type: 'TopBar',
            name: 'Progress TopBar',
            properties: { title: 'My Progress', showBackButton: true },
            styles: { backgroundColor: '#F43F5E', color: '#FFFFFF' },
          },
          {
            id: 'ft-card-stats',
            type: 'Card',
            name: 'Stats Card',
            properties: { title: 'This Week', subtitle: '4 workouts · 2,840 kcal burned', content: '🔥 14-day streak active!' },
            styles: { margin: '16px', borderRadius: '14px', backgroundColor: '#FFF1F2' },
          },
          {
            id: 'ft-list-badges',
            type: 'List',
            name: 'Achievement Badges',
            properties: { items: ['🥇 First Workout Completed', '🔥 7-Day Streak', '💯 10 Workouts Done', '⚡ 5,000 kcal Burned'] },
            styles: { margin: '0 16px' },
          },
        ],
      },
      {
        id: 'ft-screen-profile',
        name: 'Profile',
        elements: [
          {
            id: 'ft-topbar-profile',
            type: 'TopBar',
            name: 'Profile TopBar',
            properties: { title: 'Profile', showBackButton: true },
            styles: { backgroundColor: '#F43F5E', color: '#FFFFFF' },
          },
          {
            id: 'ft-avatar-user',
            type: 'Avatar',
            name: 'User Avatar',
            properties: { name: 'Sam Rivera', subtitle: 'Member since Jan 2025' },
            styles: { margin: '16px' },
          },
          {
            id: 'ft-list-records',
            type: 'List',
            name: 'Personal Records',
            properties: { items: ['🏋️ Bench Press — 100 kg', '🦵 Squat — 120 kg', '🏃 5K Run — 24:30 min'] },
            styles: { margin: '0 16px 12px' },
          },
          {
            id: 'ft-switch-notif',
            type: 'Switch',
            name: 'Workout Notifications Toggle',
            properties: { label: 'Workout Reminders', enabled: true },
            styles: { margin: '0 16px' },
          },
        ],
      },
    ],
  },
];
