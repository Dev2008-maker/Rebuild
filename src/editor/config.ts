/** Block definitions for the left sidebar. */
export interface BlockDef {
  id: string;
  label: string;
  category: string;
  content: string | Record<string, unknown>;
  media?: string;
}

/** SVG icons for blocks (small, clean line icons). */
const icon = (svg: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>`;

export const blocks: BlockDef[] = [
  {
    id: 'heading',
    label: 'Heading',
    category: 'Typography',
    media: icon('<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>'),
    content: '<h2 style="font-family:\'Inter\',system-ui,-apple-system,sans-serif;margin:0 0 16px 0;padding:4px 0;font-size:32px;font-weight:700;line-height:1.2;color:#18181B;">Heading Text</h2>',
  },
  {
    id: 'text',
    label: 'Text',
    category: 'Typography',
    media: icon('<line x1="17" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="17" y1="18" x2="3" y2="18"/>'),
    content: '<p style="font-family:\'Inter\',system-ui,-apple-system,sans-serif;margin:0 0 16px 0;padding:4px 0;font-size:16px;line-height:1.6;color:#52525B;">A visual paragraph of text. Click directly to customize font family, colors, line heights, and margins.</p>',
  },
  {
    id: 'image',
    label: 'Image',
    category: 'Media',
    media: icon('<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>'),
    content: {
      type: 'image',
      attributes: {
        src: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1000&q=80',
        alt: 'Laptop workspace image',
      },
      style: {
        width: '100%',
        'max-width': '100%',
        height: 'auto',
        'border-radius': '10px',
        display: 'block',
      },
    },
  },
  {
    id: 'video',
    label: 'Video',
    category: 'Media',
    media: icon('<rect x="2" y="4" width="20" height="16" rx="2"/><polygon points="10 8 16 12 10 16 10 8"/>'),
    content: `<div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:10px;background:#18181B;margin:12px 0;">
      <iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" allowfullscreen></iframe>
    </div>`,
  },
  {
    id: 'button',
    label: 'Button',
    category: 'Basic',
    media: icon('<rect x="3" y="6" width="18" height="12" rx="4"/><line x1="9" y1="12" x2="15" y2="12"/>'),
    content: '<a href="#" style="font-family:\'Inter\',system-ui,-apple-system,sans-serif;display:inline-block;padding:12px 28px;background:#6D28D9;color:#FFFFFF;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;box-shadow:0 2px 4px rgba(109,40,217,0.2);">Action Button</a>',
  },
  {
    id: 'link',
    label: 'Link',
    category: 'Basic',
    media: icon('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
    content: '<a href="#" style="font-family:\'Inter\',system-ui,-apple-system,sans-serif;color:#6D28D9;text-decoration:underline;font-size:15px;font-weight:500;">Interactive Text Link</a>',
  },
  {
    id: 'container',
    label: 'Container',
    category: 'Containers',
    media: icon('<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/>'),
    content: '<div style="font-family:\'Inter\',system-ui,-apple-system,sans-serif;padding:32px 24px;max-width:1140px;margin:0 auto;box-sizing:border-box;background:#FFFFFF;border-radius:12px;border:1px solid #E4E4E7;"><p style="color:#71717A;margin:0;font-size:14px;">Container box — Drop elements inside</p></div>',
  },
  {
    id: 'section',
    label: 'Section',
    category: 'Containers',
    media: icon('<rect x="2" y="4" width="20" height="16" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>'),
    content: '<section style="font-family:\'Inter\',system-ui,-apple-system,sans-serif;padding:60px 24px;box-sizing:border-box;background:#FAF5FF;"><div style="max-width:1140px;margin:0 auto;"><h2 style="font-size:28px;font-weight:700;color:#18181B;margin:0 0 12px;">Section Title</h2><p style="color:#71717A;margin:0;font-size:15px;">A full-width layout section block.</p></div></section>',
  },
  {
    id: 'columns-2',
    label: '2 Columns',
    category: 'Layout',
    media: icon('<rect x="3" y="3" width="7" height="18" rx="1"/><rect x="14" y="3" width="7" height="18" rx="1"/>'),
    content: `<div style="font-family:'Inter',system-ui,-apple-system,sans-serif;display:flex;flex-wrap:wrap;gap:24px;padding:24px 0;box-sizing:border-box;">
      <div style="flex:1 1 300px;min-height:120px;border:1px dashed #D4D4D8;border-radius:10px;padding:20px;box-sizing:border-box;background:#FAFAFC;">
        <h3 style="margin:0 0 8px;font-size:18px;font-weight:600;color:#18181B;">Column 1</h3>
        <p style="margin:0;font-size:14px;color:#71717A;">Add components here</p>
      </div>
      <div style="flex:1 1 300px;min-height:120px;border:1px dashed #D4D4D8;border-radius:10px;padding:20px;box-sizing:border-box;background:#FAFAFC;">
        <h3 style="margin:0 0 8px;font-size:18px;font-weight:600;color:#18181B;">Column 2</h3>
        <p style="margin:0;font-size:14px;color:#71717A;">Add components here</p>
      </div>
    </div>`,
  },
  {
    id: 'columns-3',
    label: '3 Columns',
    category: 'Layout',
    media: icon('<rect x="2" y="3" width="5" height="18" rx="1"/><rect x="9.5" y="3" width="5" height="18" rx="1"/><rect x="17" y="3" width="5" height="18" rx="1"/>'),
    content: `<div style="font-family:'Inter',system-ui,-apple-system,sans-serif;display:flex;flex-wrap:wrap;gap:20px;padding:24px 0;box-sizing:border-box;">
      <div style="flex:1 1 240px;min-height:120px;border:1px dashed #D4D4D8;border-radius:10px;padding:16px;box-sizing:border-box;background:#FAFAFC;">
        <h4 style="margin:0 0 8px;font-size:16px;font-weight:600;color:#18181B;">Feature 1</h4>
        <p style="margin:0;font-size:13px;color:#71717A;">Description of feature one.</p>
      </div>
      <div style="flex:1 1 240px;min-height:120px;border:1px dashed #D4D4D8;border-radius:10px;padding:16px;box-sizing:border-box;background:#FAFAFC;">
        <h4 style="margin:0 0 8px;font-size:16px;font-weight:600;color:#18181B;">Feature 2</h4>
        <p style="margin:0;font-size:13px;color:#71717A;">Description of feature two.</p>
      </div>
      <div style="flex:1 1 240px;min-height:120px;border:1px dashed #D4D4D8;border-radius:10px;padding:16px;box-sizing:border-box;background:#FAFAFC;">
        <h4 style="margin:0 0 8px;font-size:16px;font-weight:600;color:#18181B;">Feature 3</h4>
        <p style="margin:0;font-size:13px;color:#71717A;">Description of feature three.</p>
      </div>
    </div>`,
  },
  {
    id: 'grid-2x2',
    label: 'Grid 2×2',
    category: 'Layout',
    media: icon('<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/>'),
    content: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;padding:24px 0;">
      <div style="padding:20px;border-radius:12px;border:1px solid #DFE1EB;background:#FFFFFF;"><h4 style="margin:0 0 6px;font-size:16px;color:#202236;">Card 1</h4><p style="margin:0;font-size:13px;color:#60657A;">Responsive CSS grid item.</p></div>
      <div style="padding:20px;border-radius:12px;border:1px solid #DFE1EB;background:#FFFFFF;"><h4 style="margin:0 0 6px;font-size:16px;color:#202236;">Card 2</h4><p style="margin:0;font-size:13px;color:#60657A;">Responsive CSS grid item.</p></div>
      <div style="padding:20px;border-radius:12px;border:1px solid #DFE1EB;background:#FFFFFF;"><h4 style="margin:0 0 6px;font-size:16px;color:#202236;">Card 3</h4><p style="margin:0;font-size:13px;color:#60657A;">Responsive CSS grid item.</p></div>
      <div style="padding:20px;border-radius:12px;border:1px solid #DFE1EB;background:#FFFFFF;"><h4 style="margin:0 0 6px;font-size:16px;color:#202236;">Card 4</h4><p style="margin:0;font-size:13px;color:#60657A;">Responsive CSS grid item.</p></div>
    </div>`,
  },
  {
    id: 'header-nav',
    label: 'Header Nav',
    category: 'Sections',
    media: icon('<rect x="2" y="5" width="20" height="5" rx="1"/><line x1="6" y1="15" x2="18" y2="15"/>'),
    content: `<header style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;padding:18px 32px;background:#FFFFFF;border-bottom:1px solid #DFE1EB;font-family:'Inter',system-ui,sans-serif;">
      <a href="index.html" style="font-weight:700;font-size:18px;color:#202236;text-decoration:none;">BrandLogo</a>
      <nav style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;">
        <a href="index.html" style="color:#60657A;text-decoration:none;font-size:14px;font-weight:500;">Home</a>
        <a href="about.html" style="color:#60657A;text-decoration:none;font-size:14px;font-weight:500;">About</a>
        <a href="#pricing" style="color:#60657A;text-decoration:none;font-size:14px;font-weight:500;">Pricing</a>
        <a href="contact.html" style="padding:9px 18px;border-radius:8px;background:#7047FF;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:600;">Get Started</a>
      </nav>
    </header>`,
  },
  {
    id: 'gallery-grid',
    label: 'Gallery',
    category: 'Sections',
    media: icon('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>'),
    content: `<section style="padding:56px 24px;background:#FFFFFF;font-family:'Inter',system-ui,sans-serif;"><div style="max-width:1140px;margin:0 auto;">
      <h2 style="margin:0 0 8px;font-size:28px;color:#202236;">Project Gallery</h2>
      <p style="margin:0 0 28px;color:#60657A;font-size:15px;">Visual portfolio highlights in a responsive grid.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px;">
        <img src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&q=80" alt="Gallery 1" style="width:100%;height:220px;object-fit:cover;border-radius:12px;" />
        <img src="https://images.unsplash.com/photo-1551434678-e076c223a692?w=800&q=80" alt="Gallery 2" style="width:100%;height:220px;object-fit:cover;border-radius:12px;" />
        <img src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80" alt="Gallery 3" style="width:100%;height:220px;object-fit:cover;border-radius:12px;" />
      </div></div></section>`,
  },
  {
    id: 'pricing-tiers',
    label: 'Pricing',
    category: 'Sections',
    media: icon('<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="13" y2="14"/>'),
    content: `<section id="pricing" style="padding:64px 24px;background:#F7F7FC;font-family:'Inter',system-ui,sans-serif;"><div style="max-width:1100px;margin:0 auto;">
      <div style="text-align:center;margin-bottom:36px;"><h2 style="margin:0 0 8px;font-size:32px;color:#202236;">Transparent Pricing</h2><p style="margin:0;color:#60657A;">Start free and upgrade when your team grows.</p></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px;">
        <div style="padding:28px;border-radius:14px;border:1px solid #DFE1EB;background:#FFFFFF;"><h3 style="margin:0 0 8px;font-size:18px;color:#202236;">Starter</h3><p style="font-size:32px;font-weight:700;margin:0 0 12px;color:#202236;">$0<span style="font-size:13px;font-weight:400;color:#60657A;">/mo</span></p><p style="color:#60657A;font-size:14px;margin:0 0 20px;">Core builder tools and static exports.</p><a href="#" style="display:block;text-align:center;padding:10px;border-radius:8px;border:1px solid #C9CDD9;color:#202236;text-decoration:none;font-weight:600;font-size:13px;">Choose Starter</a></div>
        <div style="padding:28px;border-radius:14px;border:2px solid #7047FF;background:#FFFFFF;"><h3 style="margin:0 0 8px;font-size:18px;color:#7047FF;">Pro</h3><p style="font-size:32px;font-weight:700;margin:0 0 12px;color:#202236;">$24<span style="font-size:13px;font-weight:400;color:#60657A;">/mo</span></p><p style="color:#60657A;font-size:14px;margin:0 0 20px;">Unlimited pages, AI assistant & custom domains.</p><a href="#" style="display:block;text-align:center;padding:10px;border-radius:8px;background:#7047FF;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:13px;">Choose Pro</a></div>
        <div style="padding:28px;border-radius:14px;border:1px solid #DFE1EB;background:#FFFFFF;"><h3 style="margin:0 0 8px;font-size:18px;color:#202236;">Enterprise</h3><p style="font-size:32px;font-weight:700;margin:0 0 12px;color:#202236;">$79<span style="font-size:13px;font-weight:400;color:#60657A;">/mo</span></p><p style="color:#60657A;font-size:14px;margin:0 0 20px;">Dedicated workspaces, SSO & priority SLAs.</p><a href="#" style="display:block;text-align:center;padding:10px;border-radius:8px;border:1px solid #C9CDD9;color:#202236;text-decoration:none;font-weight:600;font-size:13px;">Contact Sales</a></div>
      </div></div></section>`,
  },
  {
    id: 'testimonials',
    label: 'Testimonials',
    category: 'Sections',
    media: icon('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'),
    content: `<section style="padding:60px 24px;background:#FFFFFF;font-family:'Inter',system-ui,sans-serif;"><div style="max-width:1100px;margin:0 auto;">
      <h2 style="margin:0 0 28px;font-size:28px;color:#202236;text-align:center;">What Customers Say</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px;">
        <blockquote style="margin:0;padding:24px;border-radius:12px;border:1px solid #DFE1EB;background:#F7F7FC;"><p style="margin:0 0 12px;color:#202236;font-size:14px;line-height:1.6;">"We launched our marketing site and client portal in two afternoons without touching boilerplate."</p><footer style="font-size:12px;font-weight:600;color:#60657A;">Maya Lin · Product Lead</footer></blockquote>
        <blockquote style="margin:0;padding:24px;border-radius:12px;border:1px solid #DFE1EB;background:#F7F7FC;"><p style="margin:0 0 12px;color:#202236;font-size:14px;line-height:1.6;">"Clean HTML exports and easy responsive adjustments saved our agency dozens of hours."</p><footer style="font-size:12px;font-weight:600;color:#60657A;">Daniel Brooks · Studio Founder</footer></blockquote>
      </div></div></section>`,
  },
  {
    id: 'faq-section',
    label: 'FAQ',
    category: 'Sections',
    media: icon('<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>'),
    content: `<section style="padding:56px 24px;background:#FFFFFF;font-family:'Inter',system-ui,sans-serif;"><div style="max-width:820px;margin:0 auto;">
      <h2 style="margin:0 0 24px;font-size:28px;color:#202236;">Frequently Asked Questions</h2>
      <div style="display:flex;flex-direction:column;gap:12px;">
        <details open style="padding:16px 20px;border-radius:10px;border:1px solid #DFE1EB;background:#F7F7FC;"><summary style="font-weight:600;color:#202236;cursor:pointer;">Can I export clean static code anytime?</summary><p style="margin:10px 0 0;color:#60657A;font-size:14px;line-height:1.6;">Yes. Download HTML/CSS/JS bundles or React + Vite projects directly from Export.</p></details>
        <details style="padding:16px 20px;border-radius:10px;border:1px solid #DFE1EB;background:#F7F7FC;"><summary style="font-weight:600;color:#202236;cursor:pointer;">Are pages responsive across tablet and mobile?</summary><p style="margin:10px 0 0;color:#60657A;font-size:14px;line-height:1.6;">Every section adapts across Desktop, Laptop, Tablet, and Mobile breakpoints.</p></details>
      </div></div></section>`,
  },
  {
    id: 'blog-posts',
    label: 'Blog Grid',
    category: 'Sections',
    media: icon('<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>'),
    content: `<section style="padding:56px 24px;background:#F7F7FC;font-family:'Inter',system-ui,sans-serif;"><div style="max-width:1100px;margin:0 auto;">
      <h2 style="margin:0 0 24px;font-size:28px;color:#202236;">Latest Articles</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px;">
        <article style="border-radius:12px;border:1px solid #DFE1EB;background:#FFFFFF;padding:22px;"><span style="font-size:11px;font-weight:600;color:#7047FF;">GUIDE</span><h3 style="margin:8px 0;font-size:18px;color:#202236;">Designing Fast Landing Pages</h3><p style="margin:0 0 14px;font-size:14px;color:#60657A;">Learn hierarchy, typography pairing, and conversion structure.</p><a href="#" style="font-size:13px;font-weight:600;color:#7047FF;text-decoration:none;">Read article →</a></article>
        <article style="border-radius:12px;border:1px solid #DFE1EB;background:#FFFFFF;padding:22px;"><span style="font-size:11px;font-weight:600;color:#109AB0;">PRODUCT</span><h3 style="margin:8px 0;font-size:18px;color:#202236;">Shipping Full-Stack Apps</h3><p style="margin:0 0 14px;font-size:14px;color:#60657A;">Connect visual frontends cleanly to tables, auth, and REST endpoints.</p><a href="#" style="font-size:13px;font-weight:600;color:#7047FF;text-decoration:none;">Read article →</a></article>
      </div></div></section>`,
  },
  {
    id: 'product-showcase',
    label: 'Products',
    category: 'Sections',
    media: icon('<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><line x1="3" y1="6" x2="21" y2="6"/>'),
    content: `<section style="padding:56px 24px;background:#FFFFFF;font-family:'Inter',system-ui,sans-serif;"><div style="max-width:1100px;margin:0 auto;">
      <h2 style="margin:0 0 24px;font-size:28px;color:#202236;">Featured Products</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:20px;">
        <div style="border-radius:12px;border:1px solid #DFE1EB;padding:18px;background:#FFFFFF;"><img src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80" alt="Minimal Watch" style="width:100%;height:190px;object-fit:cover;border-radius:8px;margin-bottom:14px;" /><h3 style="margin:0 0 4px;font-size:16px;color:#202236;">Minimalist Watch</h3><p style="margin:0 0 12px;font-weight:700;color:#7047FF;">$149.00</p><a href="#" style="display:inline-block;padding:8px 16px;border-radius:8px;background:#202236;color:#FFFFFF;font-size:12px;font-weight:600;text-decoration:none;">Add to Cart</a></div>
        <div style="border-radius:12px;border:1px solid #DFE1EB;padding:18px;background:#FFFFFF;"><img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80" alt="Studio Headphones" style="width:100%;height:190px;object-fit:cover;border-radius:8px;margin-bottom:14px;" /><h3 style="margin:0 0 4px;font-size:16px;color:#202236;">Studio Headphones</h3><p style="margin:0 0 12px;font-weight:700;color:#7047FF;">$219.00</p><a href="#" style="display:inline-block;padding:8px 16px;border-radius:8px;background:#202236;color:#FFFFFF;font-size:12px;font-weight:600;text-decoration:none;">Add to Cart</a></div>
      </div></div></section>`,
  },
  {
    id: 'contact-form',
    label: 'Contact Form',
    category: 'Sections',
    media: icon('<rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/>'),
    content: `<section style="padding:56px 24px;background:#F7F7FC;font-family:'Inter',system-ui,sans-serif;"><div style="max-width:620px;margin:0 auto;padding:32px;border-radius:16px;background:#FFFFFF;border:1px solid #DFE1EB;">
      <h2 style="margin:0 0 8px;font-size:26px;color:#202236;">Get in Touch</h2>
      <p style="margin:0 0 20px;color:#60657A;font-size:14px;">Send a message and our team will reply within 1 business day.</p>
      <form style="display:flex;flex-direction:column;gap:12px;">
        <input type="text" placeholder="Full Name" style="padding:10px 14px;border:1px solid #C9CDD9;border-radius:8px;font-size:14px;" />
        <input type="email" placeholder="Work Email" style="padding:10px 14px;border:1px solid #C9CDD9;border-radius:8px;font-size:14px;" />
        <textarea rows="3" placeholder="How can we help?" style="padding:10px 14px;border:1px solid #C9CDD9;border-radius:8px;font-size:14px;"></textarea>
        <button type="submit" style="padding:11px 20px;border:none;border-radius:8px;background:#7047FF;color:#FFFFFF;font-weight:600;font-size:14px;cursor:pointer;">Send Message</button>
      </form></div></section>`,
  },
  {
    id: 'footer-links',
    label: 'Footer',
    category: 'Sections',
    media: icon('<rect x="2" y="13" width="20" height="7" rx="1"/><line x1="6" y1="8" x2="18" y2="8"/>'),
    content: `<footer style="padding:48px 24px;background:#202236;color:#FFFFFF;font-family:'Inter',system-ui,sans-serif;"><div style="max-width:1140px;margin:0 auto;display:flex;flex-wrap:wrap;justify-content:space-between;gap:24px;">
      <div><strong style="font-size:16px;">BrandLogo</strong><p style="margin:8px 0 0;color:#B4B7CA;font-size:13px;">Built visually in Rebuild Studio.</p></div>
      <div style="display:flex;gap:28px;flex-wrap:wrap;font-size:13px;"><a href="index.html" style="color:#E2E8F0;text-decoration:none;">Home</a><a href="about.html" style="color:#E2E8F0;text-decoration:none;">About</a><a href="contact.html" style="color:#E2E8F0;text-decoration:none;">Contact</a></div>
    </div></footer>`,
  },
  {
    id: 'app-kpi-row',
    label: 'KPI Metrics',
    category: 'App Components',
    media: icon('<rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="3" y="14" width="18" height="6" rx="1"/>'),
    content: `<section data-vf-app-widget="kpi" style="padding:24px;font-family:'Inter',system-ui,sans-serif;">
      <div style="max-width:1120px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:16px;">
        <div style="padding:18px;border-radius:12px;border:1px solid #DFE1EB;background:#FFFFFF;"><div style="font-size:11px;font-weight:700;color:#60657A;text-transform:uppercase;">Active Records</div><div style="font-size:26px;font-weight:700;color:#202236;margin-top:6px;">128</div></div>
        <div style="padding:18px;border-radius:12px;border:1px solid #DFE1EB;background:#FFFFFF;"><div style="font-size:11px;font-weight:700;color:#60657A;text-transform:uppercase;">Completion Rate</div><div style="font-size:26px;font-weight:700;color:#16A34A;margin-top:6px;">94%</div></div>
        <div style="padding:18px;border-radius:12px;border:1px solid #DFE1EB;background:#FFFFFF;"><div style="font-size:11px;font-weight:700;color:#60657A;text-transform:uppercase;">Pending Reviews</div><div style="font-size:26px;font-weight:700;color:#7047FF;margin-top:6px;">7</div></div>
      </div>
    </section>`,
  },
  {
    id: 'app-data-table',
    label: 'Data Table',
    category: 'App Components',
    media: icon('<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="9" y1="10" x2="9" y2="20"/>'),
    content: `<section data-vf-app-widget="table" style="padding:24px;font-family:'Inter',system-ui,sans-serif;">
      <div style="max-width:1120px;margin:0 auto;background:#FFFFFF;border:1px solid #DFE1EB;border-radius:12px;overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead><tr style="background:#F7F7FC;border-bottom:1px solid #DFE1EB;"><th style="padding:12px 14px;text-align:left;font-size:11px;color:#60657A;text-transform:uppercase;">Name</th><th style="padding:12px 14px;text-align:left;font-size:11px;color:#60657A;text-transform:uppercase;">Category</th><th style="padding:12px 14px;text-align:left;font-size:11px;color:#60657A;text-transform:uppercase;">Status</th></tr></thead>
          <tbody>
            <tr style="border-bottom:1px solid #DFE1EB;"><td style="padding:12px 14px;font-weight:600;color:#202236;">Record Item 1</td><td style="padding:12px 14px;color:#60657A;">Core Module</td><td style="padding:12px 14px;color:#16A34A;font-weight:600;">Active</td></tr>
            <tr><td style="padding:12px 14px;font-weight:600;color:#202236;">Record Item 2</td><td style="padding:12px 14px;color:#60657A;">Operations</td><td style="padding:12px 14px;color:#7047FF;font-weight:600;">Pending</td></tr>
          </tbody>
        </table>
      </div>
    </section>`,
  },
  {
    id: 'app-crud-form',
    label: 'Database Form',
    category: 'App Components',
    media: icon('<rect x="4" y="4" width="16" height="16" rx="2"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="16" y2="13"/>'),
    content: `<section data-vf-app-widget="form" style="padding:24px;font-family:'Inter',system-ui,sans-serif;">
      <form data-vf-backend-table="records" style="max-width:640px;margin:0 auto;padding:24px;background:#FFFFFF;border:1px solid #DFE1EB;border-radius:14px;display:flex;flex-direction:column;gap:12px;">
        <h3 style="margin:0 0 4px;font-size:18px;color:#202236;">Create Record</h3>
        <input type="text" placeholder="Record title..." style="padding:9px 12px;border:1px solid #C9CDD9;border-radius:8px;font-size:13px;" />
        <input type="text" placeholder="Assignee or email..." style="padding:9px 12px;border:1px solid #C9CDD9;border-radius:8px;font-size:13px;" />
        <button type="submit" style="padding:10px 18px;border:none;border-radius:8px;background:#7047FF;color:#FFFFFF;font-size:13px;font-weight:600;cursor:pointer;">Save Record</button>
      </form>
    </section>`,
  },
  {
    id: 'app-login-card',
    label: 'Auth Login',
    category: 'App Components',
    media: icon('<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'),
    content: `<section data-vf-app-widget="auth" style="padding:36px 24px;font-family:'Inter',system-ui,sans-serif;">
      <form data-vf-auth-form="login" style="max-width:420px;margin:0 auto;padding:26px;background:#FFFFFF;border:1px solid #DFE1EB;border-radius:14px;display:flex;flex-direction:column;gap:12px;">
        <h3 style="margin:0 0 4px;font-size:20px;color:#202236;">Member Sign In</h3>
        <p style="margin:0 0 8px;font-size:13px;color:#60657A;">Authenticate against Backend Studio users.</p>
        <input type="email" placeholder="Work email" required style="padding:9px 12px;border:1px solid #C9CDD9;border-radius:8px;font-size:13px;" />
        <input type="password" placeholder="Password" required style="padding:9px 12px;border:1px solid #C9CDD9;border-radius:8px;font-size:13px;" />
        <button type="submit" style="padding:10px 18px;border:none;border-radius:8px;background:#7047FF;color:#FFFFFF;font-size:13px;font-weight:600;cursor:pointer;">Sign In</button>
      </form>
    </section>`,
  },
  {
    id: 'app-search-bar',
    label: 'Search Filter',
    category: 'App Components',
    media: icon('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
    content: `<section data-vf-app-widget="search" style="padding:16px 24px;font-family:'Inter',system-ui,sans-serif;">
      <div style="max-width:1120px;margin:0 auto;display:flex;gap:10px;flex-wrap:wrap;background:#FFFFFF;border:1px solid #DFE1EB;border-radius:12px;padding:12px;">
        <input type="search" placeholder="Search records by name, tag, or owner..." style="flex:1 1 220px;padding:8px 12px;border:1px solid #C9CDD9;border-radius:8px;font-size:13px;" />
        <button type="button" style="padding:8px 16px;border:none;border-radius:8px;background:#7047FF;color:#FFFFFF;font-size:13px;font-weight:600;cursor:pointer;">Filter</button>
      </div>
    </section>`,
  },
];

/** Style manager sectors for the right sidebar. */
export const styleSectors = [
  {
    name: 'Layout & Display',
    open: true,
    properties: [
      {
        property: 'display',
        type: 'select',
        defaults: 'block',
        options: [
          { id: 'block', label: 'Block' },
          { id: 'flex', label: 'Flexbox' },
          { id: 'inline-block', label: 'Inline Block' },
          { id: 'inline', label: 'Inline' },
          { id: 'grid', label: 'Grid' },
          { id: 'none', label: 'Hidden (None)' },
        ],
      },
      {
        property: 'flex-direction',
        type: 'select',
        defaults: 'row',
        options: [
          { id: 'row', label: 'Row →' },
          { id: 'column', label: 'Column ↓' },
          { id: 'row-reverse', label: 'Row Reverse ←' },
          { id: 'column-reverse', label: 'Column Reverse ↑' },
        ],
      },
      {
        property: 'justify-content',
        type: 'select',
        defaults: 'flex-start',
        options: [
          { id: 'flex-start', label: 'Start' },
          { id: 'center', label: 'Center' },
          { id: 'flex-end', label: 'End' },
          { id: 'space-between', label: 'Space Between' },
          { id: 'space-around', label: 'Space Around' },
        ],
      },
      {
        property: 'align-items',
        type: 'select',
        defaults: 'stretch',
        options: [
          { id: 'stretch', label: 'Stretch' },
          { id: 'flex-start', label: 'Start' },
          { id: 'center', label: 'Center' },
          { id: 'flex-end', label: 'End' },
        ],
      },
      {
        property: 'gap',
        type: 'number',
        units: ['px', 'rem', 'em'],
        defaults: '0px',
      },
    ],
  },
  {
    name: 'Typography',
    open: true,
    properties: [
      {
        property: 'font-family',
        type: 'select',
        defaults: 'Inter, sans-serif',
        options: [
          { id: 'Inter, sans-serif', label: 'Inter (Modern Sans)' },
          { id: 'Roboto, sans-serif', label: 'Roboto' },
          { id: 'Playfair Display, serif', label: 'Playfair (Editorial Serif)' },
          { id: 'Montserrat, sans-serif', label: 'Montserrat (Geometric)' },
          { id: 'system-ui, sans-serif', label: 'System Default' },
        ],
      },
      { property: 'font-size', type: 'number', units: ['px', 'em', 'rem'], defaults: '16px' },
      {
        property: 'font-weight',
        type: 'select',
        defaults: '400',
        options: [
          { id: '300', label: 'Light 300' },
          { id: '400', label: 'Regular 400' },
          { id: '500', label: 'Medium 500' },
          { id: '600', label: 'Semibold 600' },
          { id: '700', label: 'Bold 700' },
          { id: '800', label: 'Extra Bold 800' },
        ],
      },
      { property: 'color', type: 'color' },
      {
        property: 'text-align',
        type: 'radio',
        defaults: 'left',
        options: [
          { id: 'left', label: 'Left' },
          { id: 'center', label: 'Center' },
          { id: 'right', label: 'Right' },
          { id: 'justify', label: 'Justify' },
        ],
      },
      { property: 'line-height', type: 'number', units: ['px', 'em', ''], defaults: '1.6' },
      { property: 'letter-spacing', type: 'number', units: ['px', 'em'], defaults: '0px' },
    ],
  },
  {
    name: 'Spacing',
    open: false,
    properties: [
      {
        property: 'margin',
        type: 'composite',
        properties: [
          { property: 'margin-top', type: 'number', units: ['px', '%'] },
          { property: 'margin-right', type: 'number', units: ['px', '%'] },
          { property: 'margin-bottom', type: 'number', units: ['px', '%'] },
          { property: 'margin-left', type: 'number', units: ['px', '%'] },
        ],
      },
      {
        property: 'padding',
        type: 'composite',
        properties: [
          { property: 'padding-top', type: 'number', units: ['px', '%'] },
          { property: 'padding-right', type: 'number', units: ['px', '%'] },
          { property: 'padding-bottom', type: 'number', units: ['px', '%'] },
          { property: 'padding-left', type: 'number', units: ['px', '%'] },
        ],
      },
    ],
  },
  {
    name: 'Background',
    open: false,
    properties: [
      { property: 'background-color', type: 'color' },
    ],
  },
  {
    name: 'Borders',
    open: false,
    properties: [
      { property: 'border-radius', type: 'number', units: ['px', '%'], defaults: '0px' },
      {
        property: 'border',
        type: 'composite',
        properties: [
          { property: 'border-width', type: 'number', units: ['px'] },
          {
            property: 'border-style',
            type: 'select',
            defaults: 'none',
            options: [
              { id: 'none', label: 'None' },
              { id: 'solid', label: 'Solid' },
              { id: 'dashed', label: 'Dashed' },
              { id: 'dotted', label: 'Dotted' },
            ],
          },
          { property: 'border-color', type: 'color' },
        ],
      },
    ],
  },
  {
    name: 'Size & Dimensions',
    open: false,
    properties: [
      { property: 'width', type: 'number', units: ['px', '%', 'vw', 'auto'] },
      { property: 'height', type: 'number', units: ['px', '%', 'vh', 'auto'] },
      { property: 'min-height', type: 'number', units: ['px', '%', 'vh'] },
      { property: 'max-width', type: 'number', units: ['px', '%'] },
    ],
  },
  {
    name: 'Effects',
    open: false,
    properties: [
      {
        property: 'opacity',
        type: 'number',
        defaults: '1',
        min: 0,
        max: 1,
        step: 0.05,
      },
    ],
  },
];
