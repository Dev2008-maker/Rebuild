/**
 * Pre-designed starter page layouts for adding new pages to a website project.
 * Modeled on Canva / Wix Studio page creation workflows.
 */

export interface PageLayoutOption {
  id: 'general' | 'about' | 'contact' | 'blank';
  title: string;
  description: string;
  badge: string;
  html: string;
  css: string;
}

export const PAGE_LAYOUTS: PageLayoutOption[] = [
  {
    id: 'general',
    title: 'General',
    description: 'A versatile landing layout featuring a hero banner, value proposition, CTA, and a 3-column feature section.',
    badge: 'Popular',
    html: `
<section style="padding: 72px 24px; text-align: center; background: linear-gradient(180deg, #FAF5FF 0%, #FFFFFF 100%);">
  <div style="max-width: 800px; margin: 0 auto;">
    <span style="display: inline-block; padding: 6px 14px; border-radius: 9999px; background: #EDE9FE; color: #6D28D9; font-size: 13px; font-weight: 600; margin-bottom: 20px;">Welcome to Our Platform</span>
    <h1 style="font-size: 44px; font-weight: 800; color: #18181B; line-height: 1.15; margin: 0 0 20px 0; letter-spacing: -1px;">Build Something Extraordinary Today</h1>
    <p style="font-size: 18px; color: #52525B; line-height: 1.6; margin: 0 0 32px 0;">We empower teams and creators to design, launch, and scale exceptional digital experiences with unparalleled velocity.</p>
    <div style="display: flex; gap: 16px; justify-content: center; flex-wrap: wrap;">
      <a href="#explore" style="display: inline-block; background: #6D28D9; color: #FFFFFF; font-weight: 600; font-size: 15px; padding: 14px 28px; border-radius: 10px; text-decoration: none; box-shadow: 0 4px 14px rgba(109,40,217,0.3);">Get Started Free</a>
      <a href="#learn-more" style="display: inline-block; background: #FFFFFF; color: #18181B; font-weight: 600; font-size: 15px; padding: 14px 28px; border-radius: 10px; text-decoration: none; border: 1px solid #E4E4E7;">Learn More</a>
    </div>
  </div>
</section>

<section style="padding: 64px 24px; max-width: 1100px; margin: 0 auto;">
  <div style="text-align: center; margin-bottom: 48px;">
    <h2 style="font-size: 32px; font-weight: 700; color: #18181B; margin: 0 0 12px 0;">Everything You Need</h2>
    <p style="font-size: 16px; color: #71717A; margin: 0;">Carefully crafted tools and components designed for maximum performance.</p>
  </div>
  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px;">
    <div style="padding: 32px; border-radius: 16px; border: 1px solid #E4E4E7; background: #FFFFFF; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
      <div style="width: 44px; height: 44px; border-radius: 10px; background: #FAF5FF; color: #6D28D9; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; margin-bottom: 20px;">⚡</div>
      <h3 style="font-size: 18px; font-weight: 700; color: #18181B; margin: 0 0 10px 0;">Lightning Speed</h3>
      <p style="font-size: 14px; color: #52525B; line-height: 1.6; margin: 0;">Optimized for instantaneous page loads and flawless visual responsiveness across devices.</p>
    </div>
    <div style="padding: 32px; border-radius: 16px; border: 1px solid #E4E4E7; background: #FFFFFF; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
      <div style="width: 44px; height: 44px; border-radius: 10px; background: #FAF5FF; color: #6D28D9; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; margin-bottom: 20px;">🎨</div>
      <h3 style="font-size: 18px; font-weight: 700; color: #18181B; margin: 0 0 10px 0;">Visual Precision</h3>
      <p style="font-size: 14px; color: #52525B; line-height: 1.6; margin: 0;">Fine-tuned typography, spacing, colors, and layout control directly in the visual editor.</p>
    </div>
    <div style="padding: 32px; border-radius: 16px; border: 1px solid #E4E4E7; background: #FFFFFF; box-shadow: 0 2px 8px rgba(0,0,0,0.03);">
      <div style="width: 44px; height: 44px; border-radius: 10px; background: #FAF5FF; color: #6D28D9; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; margin-bottom: 20px;">🔒</div>
      <h3 style="font-size: 18px; font-weight: 700; color: #18181B; margin: 0 0 10px 0;">Reliable & Secure</h3>
      <p style="font-size: 14px; color: #52525B; line-height: 1.6; margin: 0;">Production-grade architecture with zero-dependency export ready for any host.</p>
    </div>
  </div>
</section>
    `,
    css: '',
  },
  {
    id: 'about',
    title: 'About',
    description: 'Tell your story with an engaging narrative hero, founder message, core values, and team photo showcase.',
    badge: 'Narrative',
    html: `
<section style="padding: 72px 24px; max-width: 1000px; margin: 0 auto; text-align: center;">
  <span style="display: inline-block; padding: 6px 14px; border-radius: 9999px; background: #EDE9FE; color: #6D28D9; font-size: 13px; font-weight: 600; margin-bottom: 16px;">Our Story</span>
  <h1 style="font-size: 42px; font-weight: 800; color: #18181B; line-height: 1.2; margin: 0 0 24px 0; letter-spacing: -0.5px;">Driven by a Passion for Thoughtful Design</h1>
  <p style="font-size: 18px; color: #52525B; line-height: 1.7; max-width: 760px; margin: 0 auto;">Founded in 2024, our mission is to eliminate creative boundaries and enable everyone to craft professional web and mobile experiences without writing a line of code.</p>
</section>

<section style="padding: 40px 24px; max-width: 1100px; margin: 0 auto;">
  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 40px; align-items: center;">
    <div>
      <img src="https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=900&q=80" alt="Team collaborating" style="width: 100%; border-radius: 16px; box-shadow: 0 8px 24px rgba(0,0,0,0.08);" />
    </div>
    <div>
      <h2 style="font-size: 28px; font-weight: 700; color: #18181B; margin: 0 0 16px 0;">Crafting with Purpose</h2>
      <p style="font-size: 15px; color: #52525B; line-height: 1.7; margin: 0 0 20px 0;">We believe that the best digital products combine visual clarity with intuitive utility. Every feature we build is designed to give you total creative control while upholding strict visual standards.</p>
      <div style="border-left: 3px solid #6D28D9; padding-left: 16px; margin: 24px 0;">
        <p style="font-style: italic; color: #3F3F46; font-size: 15px; line-height: 1.6; margin: 0;">"Simplicity is the ultimate sophistication. When creators have intuitive tools, great ideas become reality effortlessly."</p>
      </div>
    </div>
  </div>
</section>

<section style="padding: 60px 24px; background: #F8F9FA; margin-top: 40px;">
  <div style="max-width: 1000px; margin: 0 auto;">
    <h2 style="font-size: 26px; font-weight: 700; color: #18181B; text-align: center; margin: 0 0 36px 0;">Our Core Values</h2>
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 24px;">
      <div style="padding: 24px; background: #FFFFFF; border-radius: 12px; border: 1px solid #E4E4E7;">
        <h3 style="font-size: 17px; font-weight: 700; color: #18181B; margin: 0 0 8px 0;">User First</h3>
        <p style="font-size: 14px; color: #71717A; line-height: 1.6; margin: 0;">Every pixel and control serves the creator's productivity and creative expression.</p>
      </div>
      <div style="padding: 24px; background: #FFFFFF; border-radius: 12px; border: 1px solid #E4E4E7;">
        <h3 style="font-size: 17px; font-weight: 700; color: #18181B; margin: 0 0 8px 0;">Design Excellence</h3>
        <p style="font-size: 14px; color: #71717A; line-height: 1.6; margin: 0;">Zero tolerance for ugly templates or clumsy layouts. Everything looks modern by default.</p>
      </div>
      <div style="padding: 24px; background: #FFFFFF; border-radius: 12px; border: 1px solid #E4E4E7;">
        <h3 style="font-size: 17px; font-weight: 700; color: #18181B; margin: 0 0 8px 0;">Complete Ownership</h3>
        <p style="font-size: 14px; color: #71717A; line-height: 1.6; margin: 0;">Your work is always exportable as clean, production-grade source code with no lock-in.</p>
      </div>
    </div>
  </div>
</section>
    `,
    css: '',
  },
  {
    id: 'contact',
    title: 'Contact',
    description: 'A functional contact page layout with a direct message form, contact details, office location, and FAQ.',
    badge: 'Form Ready',
    html: `
<section style="padding: 72px 24px; max-width: 1000px; margin: 0 auto;">
  <div style="text-align: center; margin-bottom: 56px;">
    <span style="display: inline-block; padding: 6px 14px; border-radius: 9999px; background: #EDE9FE; color: #6D28D9; font-size: 13px; font-weight: 600; margin-bottom: 16px;">Get in Touch</span>
    <h1 style="font-size: 40px; font-weight: 800; color: #18181B; line-height: 1.2; margin: 0 0 16px 0;">We'd Love to Hear From You</h1>
    <p style="font-size: 16px; color: #71717A; max-width: 580px; margin: 0 auto;">Have a question, feedback, or need support? Reach out and our team will get back to you within 24 hours.</p>
  </div>

  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 48px;">
    <!-- Contact Form -->
    <div style="background: #FFFFFF; border: 1px solid #E4E4E7; border-radius: 16px; padding: 36px; box-shadow: 0 4px 16px rgba(0,0,0,0.04);">
      <h2 style="font-size: 20px; font-weight: 700; color: #18181B; margin: 0 0 20px 0;">Send us a message</h2>
      <form onsubmit="event.preventDefault(); alert('Message sent successfully!');" style="display: flex; flex-col; flex-direction: column; gap: 16px;">
        <div>
          <label style="display: block; font-size: 13px; font-weight: 600; color: #27272A; margin-bottom: 6px;">Your Name</label>
          <input type="text" placeholder="Jane Doe" required style="width: 100%; box-sizing: border-box; padding: 12px 14px; border-radius: 8px; border: 1px solid #D4D4D8; font-size: 14px; font-family: inherit;" />
        </div>
        <div>
          <label style="display: block; font-size: 13px; font-weight: 600; color: #27272A; margin-bottom: 6px;">Email Address</label>
          <input type="email" placeholder="jane@example.com" required style="width: 100%; box-sizing: border-box; padding: 12px 14px; border-radius: 8px; border: 1px solid #D4D4D8; font-size: 14px; font-family: inherit;" />
        </div>
        <div>
          <label style="display: block; font-size: 13px; font-weight: 600; color: #27272A; margin-bottom: 6px;">Message</label>
          <textarea rows="4" placeholder="How can we help you?" required style="width: 100%; box-sizing: border-box; padding: 12px 14px; border-radius: 8px; border: 1px solid #D4D4D8; font-size: 14px; font-family: inherit; resize: vertical;"></textarea>
        </div>
        <button type="submit" style="background: #6D28D9; color: #FFFFFF; font-weight: 600; font-size: 15px; padding: 14px; border-radius: 8px; border: none; cursor: pointer; transition: background 0.2s;">Send Message</button>
      </form>
    </div>

    <!-- Contact Details -->
    <div style="display: flex; flex-direction: column; justify-content: center; gap: 28px;">
      <div>
        <h3 style="font-size: 16px; font-weight: 700; color: #18181B; margin: 0 0 6px 0;">📧 Email Support</h3>
        <p style="font-size: 15px; color: #52525B; margin: 0;">support@visualforge.dev</p>
      </div>
      <div>
        <h3 style="font-size: 16px; font-weight: 700; color: #18181B; margin: 0 0 6px 0;">📍 Studio Headquarters</h3>
        <p style="font-size: 15px; color: #52525B; line-height: 1.6; margin: 0;">100 Innovation Way, Suite 400<br />San Francisco, CA 94107</p>
      </div>
      <div>
        <h3 style="font-size: 16px; font-weight: 700; color: #18181B; margin: 0 0 6px 0;">⏰ Operating Hours</h3>
        <p style="font-size: 15px; color: #52525B; margin: 0;">Monday – Friday: 9am – 6pm PST</p>
      </div>
    </div>
  </div>
</section>
    `,
    css: '',
  },
  {
    id: 'blank',
    title: 'Blank',
    description: 'Start with a completely empty canvas to build your custom page layout from scratch.',
    badge: 'Clean Canvas',
    html: '',
    css: '',
  },
];
