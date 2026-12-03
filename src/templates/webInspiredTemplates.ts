import type { WebsiteTemplate } from './starterTemplates';

export const WEB_INSPIRED_TEMPLATES: WebsiteTemplate[] = [
  // 1. MMIT COLLEGE WEBSITE (PRIORITY TEMPLATE — reference: mmit.edu.in)
  {
    id: 'web-inspired-mmit-college',
    title: 'MMIT College Website',
    category: 'Education',
    description:
      'Complete engineering & academic institute homepage featuring admissions, departments, announcements, placements, recruiters, campus life, and testimonials.',
    badge: 'Priority · College',
    previewColor: 'from-cyan-600 to-blue-800',
    inspiredBy: 'https://mmit.edu.in/',
    inspiredLabel: 'MMIT Academic Portal Architecture',
    isPriority: true,
    accentRole: 'cyan',
    sectionHighlights: [
      'Announcement bar & academic header',
      'Departments & admissions steps',
      'Announcements & placements strip',
      'Campus life & student testimonials',
    ],
    html: `
<body>
  <div class="mmit-ticker">
    <div class="mmit-container mmit-ticker-inner">
      <span class="mmit-ticker-pill">ADMISSIONS 2026–27</span>
      <span class="mmit-ticker-text">FE B.Tech &amp; Direct Second Year Engineering CAP Counseling Open · NAAC Accredited Institute</span>
      <a href="#admissions" class="mmit-ticker-link">View Schedule →</a>
    </div>
  </div>

  <header class="mmit-header">
    <div class="mmit-container mmit-nav-wrap">
      <div class="mmit-brand">
        <div class="mmit-crest">M</div>
        <div>
          <div class="mmit-brand-title">MMIT Institute of Technology</div>
          <div class="mmit-brand-sub">Approved by AICTE · Affiliated to SPPU</div>
        </div>
      </div>
      <nav class="mmit-nav">
        <a href="#about">About</a>
        <a href="#departments">Departments</a>
        <a href="#admissions">Admissions</a>
        <a href="#announcements">Notices</a>
        <a href="#placements">Placements</a>
        <a href="#campus">Campus</a>
        <a href="#admissions" class="mmit-nav-cta">Apply Now</a>
      </nav>
    </div>
  </header>

  <main>
    <section class="mmit-hero">
      <div class="mmit-container mmit-hero-grid">
        <div>
          <div class="mmit-eyebrow">Engineering Excellence · Innovation · Industry Readiness</div>
          <h1 class="mmit-hero-title">Shaping Future Engineers &amp; Applied Technologists</h1>
          <p class="mmit-hero-desc">Undergraduate and postgraduate programs across Computer Engineering, AI &amp; Data Science, Mechatronics, Mechanical, and Civil Engineering backed by hands-on laboratories and dedicated placement mentorship.</p>
          <div class="mmit-hero-actions">
            <a href="#admissions" class="mmit-btn-primary">Explore Admissions 2026</a>
            <a href="#departments" class="mmit-btn-secondary">Browse Departments</a>
          </div>
          <div class="mmit-stat-row">
            <div class="mmit-stat-box">
              <div class="mmit-stat-val">92%</div>
              <div class="mmit-stat-lbl">Placement Assistance</div>
            </div>
            <div class="mmit-stat-box">
              <div class="mmit-stat-val">140+</div>
              <div class="mmit-stat-lbl">Recruiting Partners</div>
            </div>
            <div class="mmit-stat-box">
              <div class="mmit-stat-val">6</div>
              <div class="mmit-stat-lbl">UG &amp; PG Disciplines</div>
            </div>
          </div>
        </div>

        <aside class="mmit-portal-card">
          <div class="mmit-portal-top">Quick Academic Portal</div>
          <div class="mmit-portal-list">
            <a href="#admissions" class="mmit-portal-item">
              <span><strong>MHT-CET / JEE Main Admissions</strong><small>CAP Rounds &amp; Institute Quota Guide</small></span>
              <span>→</span>
            </a>
            <a href="#departments" class="mmit-portal-item">
              <span><strong>Syllabus &amp; Academic Calendar</strong><small>2026–27 Term Timetable &amp; Lab Manuals</small></span>
              <span>→</span>
            </a>
            <a href="#placements" class="mmit-portal-item">
              <span><strong>Training &amp; Placement Cell</strong><small>Annual Placement Report &amp; Drives</small></span>
              <span>→</span>
            </a>
            <a href="#announcements" class="mmit-portal-item">
              <span><strong>Student ERP &amp; Scholarship Desk</strong><small>EBC, OBC &amp; Merit Aid Notifications</small></span>
              <span>→</span>
            </a>
          </div>
        </aside>
      </div>
    </section>

    <section id="about" class="mmit-section mmit-section-white">
      <div class="mmit-container mmit-about-grid">
        <div>
          <span class="mmit-kicker">About the Institution</span>
          <h2 class="mmit-h2">Academic rigor rooted in practical engineering</h2>
          <p class="mmit-p">Founded to deliver accessible, industry-aligned technical education, the institute combines outcome-based curricula with modern robotics, cloud computing, and structural testing laboratories across a green 15-acre academic campus.</p>
        </div>
        <div class="mmit-highlight-cards">
          <div class="mmit-mini-card">
            <div class="mmit-mini-badge">Accreditation</div>
            <h3>NAAC Accredited Campus</h3>
            <p>Quality assurance across teaching-learning outcomes, research output, and student mentorship.</p>
          </div>
          <div class="mmit-mini-card">
            <div class="mmit-mini-badge">Research</div>
            <h3>Industry Centers of Excellence</h3>
            <p>Dedicated labs sponsored with automation, CAD/CAM, embedded IoT, and enterprise software toolchains.</p>
          </div>
        </div>
      </div>
    </section>

    <section id="departments" class="mmit-section mmit-section-tint">
      <div class="mmit-container">
        <div class="mmit-section-head">
          <div>
            <span class="mmit-kicker">Academic Departments</span>
            <h2 class="mmit-h2">Undergraduate &amp; Postgraduate Programs</h2>
          </div>
          <span class="mmit-meta-tag">Intake 2026–27</span>
        </div>
        <div class="mmit-dept-grid">
          <article class="mmit-dept-card">
            <div class="mmit-dept-code">CSE · B.TECH</div>
            <h3>Computer Engineering</h3>
            <p>Distributed systems, software engineering, full-stack web architecture, and cloud computing.</p>
            <div class="mmit-dept-foot">Intake: 120 Seats · 4 Years</div>
          </article>
          <article class="mmit-dept-card">
            <div class="mmit-dept-code">AIDS · B.TECH</div>
            <h3>AI &amp; Data Science</h3>
            <p>Applied machine learning, neural networks, statistical modeling, and scalable data pipelines.</p>
            <div class="mmit-dept-foot">Intake: 60 Seats · 4 Years</div>
          </article>
          <article class="mmit-dept-card">
            <div class="mmit-dept-code">MECH · B.TECH</div>
            <h3>Mechanical Engineering</h3>
            <p>Thermal engineering, computational fluid dynamics, CAD/CAM, and precision manufacturing.</p>
            <div class="mmit-dept-foot">Intake: 60 Seats · 4 Years</div>
          </article>
          <article class="mmit-dept-card">
            <div class="mmit-dept-code">MCT · B.TECH</div>
            <h3>Mechatronics Engineering</h3>
            <p>Industrial robotics, PLC automation, embedded microcontrollers, and smart actuator systems.</p>
            <div class="mmit-dept-foot">Intake: 60 Seats · 4 Years</div>
          </article>
          <article class="mmit-dept-card">
            <div class="mmit-dept-code">CIVIL · B.TECH</div>
            <h3>Civil Engineering</h3>
            <p>Structural analysis, sustainable smart infrastructure, geotechnical surveying, and urban water systems.</p>
            <div class="mmit-dept-foot">Intake: 60 Seats · 4 Years</div>
          </article>
          <article class="mmit-dept-card">
            <div class="mmit-dept-code">PG · M.TECH</div>
            <h3>Robotics &amp; Computer PG</h3>
            <p>Specialized postgraduate research tracks in autonomous robotics, vision systems, and computing.</p>
            <div class="mmit-dept-foot">Intake: 24 Seats · 2 Years</div>
          </article>
        </div>
      </div>
    </section>

    <section id="admissions" class="mmit-section mmit-section-white">
      <div class="mmit-container">
        <span class="mmit-kicker">Admissions Cell</span>
        <h2 class="mmit-h2">Four steps from counseling to enrollment</h2>
        <div class="mmit-steps-grid">
          <div class="mmit-step-card">
            <div class="mmit-step-num">01</div>
            <h3>Entrance Qualification</h3>
            <p>Appear in MHT-CET or JEE Main with Physics, Chemistry, and Mathematics in 10+2.</p>
          </div>
          <div class="mmit-step-card">
            <div class="mmit-step-num">02</div>
            <h3>CAP Option Form</h3>
            <p>Verify documents at Facilitation Center and select MMIT branch preference codes.</p>
          </div>
          <div class="mmit-step-card">
            <div class="mmit-step-num">03</div>
            <h3>Seat Allotment</h3>
            <p>Review provisional allotment and confirm admission reporting window online.</p>
          </div>
          <div class="mmit-step-card">
            <div class="mmit-step-num">04</div>
            <h3>Campus Orientation</h3>
            <p>Complete scholarship verification, library card issuance, and foundation induction.</p>
          </div>
        </div>
      </div>
    </section>

    <section id="announcements" class="mmit-section mmit-section-tint">
      <div class="mmit-container mmit-notices-grid">
        <div>
          <span class="mmit-kicker">Notice Board</span>
          <h2 class="mmit-h2">Latest Announcements &amp; Circulars</h2>
          <div class="mmit-notice-list">
            <div class="mmit-notice-row">
              <span class="mmit-date-badge">MAR 18</span>
              <div>
                <strong>Annual National Tech Fest &amp; Hackathon Registration</strong>
                <p>Team submissions open for AI, Embedded IoT, and Sustainable Structural Design tracks.</p>
              </div>
            </div>
            <div class="mmit-notice-row">
              <span class="mmit-date-badge">MAR 12</span>
              <div>
                <strong>Mid-Semester Internal Examination Schedule Released</strong>
                <p>Department-wise timetables uploaded for Second Year to Final Year B.Tech cohorts.</p>
              </div>
            </div>
            <div class="mmit-notice-row">
              <span class="mmit-date-badge">MAR 04</span>
              <div>
                <strong>Campus Recruitment Drive — Software &amp; Core Roles</strong>
                <p>Pre-placement briefing scheduled at Central Auditorium for registered final-year students.</p>
              </div>
            </div>
          </div>
        </div>

        <div id="placements" class="mmit-placement-panel">
          <span class="mmit-kicker-light">Training &amp; Placements</span>
          <h3 class="mmit-placement-title">Strong industry outcomes across software &amp; core engineering</h3>
          <p class="mmit-placement-desc">Dedicated aptitude workshops, coding bootcamps, technical mock interviews, and internship pipelines starting from Semester V.</p>
          <div class="mmit-placement-metrics">
            <div><strong>₹14.5 LPA</strong><span>Highest Package</span></div>
            <div><strong>₹5.4 LPA</strong><span>Average CTC</span></div>
            <div><strong>380+</strong><span>Annual Offers</span></div>
          </div>
          <div class="mmit-recruiters-label">Key Recruiting Partners</div>
          <div class="mmit-recruiters-row">
            <span>TCS</span><span>Persistent</span><span>Infosys</span><span>Tata Motors</span><span>Thermax</span><span>Capgemini</span><span>Cognizant</span><span>Tech Mahindra</span>
          </div>
        </div>
      </div>
    </section>

    <section id="campus" class="mmit-section mmit-section-white">
      <div class="mmit-container">
        <div class="mmit-section-head">
          <div>
            <span class="mmit-kicker">Campus Life &amp; Voices</span>
            <h2 class="mmit-h2">Student Clubs, Hostels &amp; Testimonials</h2>
          </div>
        </div>
        <div class="mmit-campus-grid">
          <div class="mmit-campus-card">
            <div class="mmit-campus-bar">Innovation &amp; Robotics Club</div>
            <p>National Robocon participants, 3D fabrication workshops, and weekend open-source build nights.</p>
          </div>
          <div class="mmit-campus-card">
            <div class="mmit-campus-bar">Digital Central Library</div>
            <p>38,000+ engineering volumes, IEEE &amp; Springer digital journal access, and quiet reading halls.</p>
          </div>
          <div class="mmit-campus-card">
            <div class="mmit-campus-bar">Residential Hostels &amp; Sports</div>
            <p>24/7 campus Wi-Fi hostels, athletic track, basketball complex, and annual cultural summit.</p>
          </div>
        </div>

        <div class="mmit-testimonials">
          <blockquote class="mmit-quote">
            <p>&ldquo;Faculty mentorship in Mechatronics and hands-on PLC automation labs prepared me directly for my core industrial engineering offer.&rdquo;</p>
            <footer><strong>Rohan Kulkarni</strong> · Class of 2025, Automation Engineer</footer>
          </blockquote>
          <blockquote class="mmit-quote">
            <p>&ldquo;Weekly coding assessments and project-based AI &amp; Data Science capstones made technical interviews feel effortless.&rdquo;</p>
            <footer><strong>Ananya Deshmukh</strong> · Class of 2025, Software Systems Analyst</footer>
          </blockquote>
        </div>
      </div>
    </section>
  </main>

  <footer class="mmit-footer">
    <div class="mmit-container mmit-footer-grid">
      <div>
        <div class="mmit-footer-brand">MMIT Institute of Technology</div>
        <p class="mmit-footer-note">Lohgaon Knowledge Campus, Engineering &amp; Applied Sciences · Built as an editable academic template in Rebuild.</p>
      </div>
      <div>
        <div class="mmit-footer-h">Academics</div>
        <a href="#departments">Departments</a>
        <a href="#admissions">Admissions</a>
        <a href="#announcements">Exam Circulars</a>
      </div>
      <div>
        <div class="mmit-footer-h">Careers</div>
        <a href="#placements">Placement Cell</a>
        <a href="#placements">Corporate Relations</a>
        <a href="#campus">Alumni Network</a>
      </div>
      <div>
        <div class="mmit-footer-h">Admissions Desk</div>
        <div class="mmit-footer-contact">admissions@mmit-campus.edu</div>
        <div class="mmit-footer-contact">+91 (020) 5550-2410</div>
      </div>
    </div>
  </footer>
</body>`,
    css: `
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Inter', system-ui, sans-serif; color: #1E293B; background: #F8FAFC; line-height: 1.6; }
a { text-decoration: none; color: inherit; }
.mmit-container { max-width: 1180px; margin: 0 auto; padding: 0 24px; }
.mmit-ticker { background: #0F172A; color: #F8FAFC; font-size: 12px; padding: 8px 0; }
.mmit-ticker-inner { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; justify-content: space-between; }
.mmit-ticker-pill { background: #0891B2; color: #FFFFFF; font-weight: 700; padding: 2px 8px; border-radius: 4px; font-size: 10px; letter-spacing: 0.06em; }
.mmit-ticker-text { color: #CBD5E1; flex: 1; min-width: 240px; }
.mmit-ticker-link { color: #38BDF8; font-weight: 600; }
.mmit-header { background: #FFFFFF; border-bottom: 1px solid #DCE3EE; position: sticky; top: 0; z-index: 20; }
.mmit-nav-wrap { display: flex; align-items: center; justify-content: space-between; min-height: 70px; gap: 20px; flex-wrap: wrap; padding-top: 8px; padding-bottom: 8px; }
.mmit-brand { display: flex; align-items: center; gap: 12px; }
.mmit-crest { width: 42px; height: 42px; border-radius: 10px; background: #1D4ED8; color: #FFFFFF; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 18px; }
.mmit-brand-title { font-size: 16px; font-weight: 700; color: #0F172A; }
.mmit-brand-sub { font-size: 11px; color: #64748B; }
.mmit-nav { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; font-size: 13px; font-weight: 500; color: #475569; }
.mmit-nav a:hover { color: #1D4ED8; }
.mmit-nav-cta { background: #1D4ED8; color: #FFFFFF !important; padding: 8px 16px; border-radius: 8px; font-weight: 600; }
.mmit-hero { background: linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%); color: #FFFFFF; padding: 68px 0; }
.mmit-hero-grid { display: grid; grid-template-columns: 1.35fr 0.9fr; gap: 40px; align-items: center; }
.mmit-eyebrow { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #7DD3FC; margin-bottom: 12px; }
.mmit-hero-title { font-size: 44px; line-height: 1.12; font-weight: 800; letter-spacing: -0.025em; margin: 0 0 18px; }
.mmit-hero-desc { font-size: 16px; color: #CBD5E1; margin: 0 0 28px; max-width: 600px; }
.mmit-hero-actions { display: flex; gap: 12px; flex-wrap: wrap; }
.mmit-btn-primary { background: #0891B2; color: #FFFFFF; padding: 12px 22px; border-radius: 8px; font-size: 14px; font-weight: 600; }
.mmit-btn-secondary { background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.28); color: #FFFFFF; padding: 12px 22px; border-radius: 8px; font-size: 14px; font-weight: 600; }
.mmit-stat-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 34px; padding-top: 24px; border-top: 1px solid rgba(255,255,255,0.16); }
.mmit-stat-val { font-size: 26px; font-weight: 800; color: #FFFFFF; }
.mmit-stat-lbl { font-size: 12px; color: #94A3B8; }
.mmit-portal-card { background: #FFFFFF; color: #0F172A; border-radius: 14px; overflow: hidden; box-shadow: 0 20px 45px rgba(0,0,0,0.25); }
.mmit-portal-top { background: #F1F5F9; padding: 14px 18px; font-size: 13px; font-weight: 700; border-bottom: 1px solid #E2E8F0; color: #1E293B; }
.mmit-portal-list { display: flex; flex-direction: column; }
.mmit-portal-item { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 18px; border-bottom: 1px solid #F1F5F9; }
.mmit-portal-item:last-child { border-bottom: none; }
.mmit-portal-item strong { display: block; font-size: 13px; color: #0F172A; }
.mmit-portal-item small { display: block; font-size: 11px; color: #64748B; }
.mmit-section { padding: 64px 0; border-bottom: 1px solid #E2E8F0; }
.mmit-section-white { background: #FFFFFF; }
.mmit-section-tint { background: #EEF2F7; }
.mmit-kicker { display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #0891B2; margin-bottom: 6px; }
.mmit-h2 { font-size: 30px; font-weight: 700; color: #0F172A; letter-spacing: -0.02em; margin: 0 0 12px; }
.mmit-p { font-size: 15px; color: #475569; margin: 0; }
.mmit-about-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; align-items: center; }
.mmit-highlight-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.mmit-mini-card { background: #F8FAFC; border: 1px solid #DCE3EE; border-radius: 12px; padding: 20px; }
.mmit-mini-badge { font-size: 10px; font-weight: 700; color: #1D4ED8; text-transform: uppercase; margin-bottom: 8px; }
.mmit-mini-card h3 { font-size: 15px; margin: 0 0 6px; color: #0F172A; }
.mmit-mini-card p { font-size: 13px; color: #475569; margin: 0; }
.mmit-section-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 28px; flex-wrap: wrap; }
.mmit-meta-tag { font-size: 12px; font-weight: 600; background: #FFFFFF; border: 1px solid #DCE3EE; padding: 6px 12px; border-radius: 999px; color: #334155; }
.mmit-dept-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
.mmit-dept-card { background: #FFFFFF; border: 1px solid #DCE3EE; border-radius: 12px; padding: 22px; display: flex; flex-direction: column; justify-content: space-between; }
.mmit-dept-code { font-size: 11px; font-weight: 700; color: #0891B2; margin-bottom: 8px; }
.mmit-dept-card h3 { font-size: 17px; margin: 0 0 8px; color: #0F172A; }
.mmit-dept-card p { font-size: 13px; color: #475569; margin: 0 0 14px; }
.mmit-dept-foot { font-size: 12px; font-weight: 600; color: #1E293B; padding-top: 12px; border-top: 1px solid #F1F5F9; }
.mmit-steps-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-top: 24px; }
.mmit-step-card { background: #F8FAFC; border: 1px solid #DCE3EE; border-radius: 12px; padding: 20px; }
.mmit-step-num { font-size: 12px; font-weight: 800; color: #1D4ED8; margin-bottom: 8px; }
.mmit-step-card h3 { font-size: 15px; margin: 0 0 6px; color: #0F172A; }
.mmit-step-card p { font-size: 13px; color: #475569; margin: 0; }
.mmit-notices-grid { display: grid; grid-template-columns: 1.15fr 0.95fr; gap: 32px; align-items: start; }
.mmit-notice-list { display: flex; flex-direction: column; gap: 12px; margin-top: 18px; }
.mmit-notice-row { display: flex; gap: 14px; align-items: flex-start; background: #FFFFFF; border: 1px solid #DCE3EE; border-radius: 10px; padding: 14px 16px; }
.mmit-date-badge { background: #EFF6FF; border: 1px solid #BFDBFE; color: #1D4ED8; font-size: 11px; font-weight: 700; padding: 6px 8px; border-radius: 6px; white-space: nowrap; }
.mmit-notice-row strong { display: block; font-size: 14px; color: #0F172A; margin-bottom: 2px; }
.mmit-notice-row p { margin: 0; font-size: 12px; color: #475569; }
.mmit-placement-panel { background: #0F172A; color: #FFFFFF; border-radius: 14px; padding: 28px; }
.mmit-kicker-light { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #38BDF8; }
.mmit-placement-title { font-size: 22px; margin: 8px 0 10px; line-height: 1.25; }
.mmit-placement-desc { font-size: 13px; color: #CBD5E1; margin: 0 0 22px; }
.mmit-placement-metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; padding: 14px 0; border-top: 1px solid #334155; border-bottom: 1px solid #334155; margin-bottom: 18px; }
.mmit-placement-metrics strong { display: block; font-size: 18px; color: #38BDF8; }
.mmit-placement-metrics span { font-size: 11px; color: #94A3B8; }
.mmit-recruiters-label { font-size: 11px; font-weight: 600; color: #94A3B8; text-transform: uppercase; margin-bottom: 10px; }
.mmit-recruiters-row { display: flex; flex-wrap: wrap; gap: 8px; }
.mmit-recruiters-row span { background: #1E293B; border: 1px solid #334155; border-radius: 6px; padding: 5px 10px; font-size: 12px; font-weight: 600; color: #E2E8F0; }
.mmit-campus-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin-bottom: 28px; }
.mmit-campus-card { border: 1px solid #DCE3EE; border-radius: 12px; padding: 20px; background: #F8FAFC; }
.mmit-campus-bar { font-size: 15px; font-weight: 700; color: #0F172A; margin-bottom: 6px; }
.mmit-campus-card p { margin: 0; font-size: 13px; color: #475569; }
.mmit-testimonials { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
.mmit-quote { margin: 0; background: #EFF6FF; border-left: 4px solid #1D4ED8; border-radius: 10px; padding: 18px 20px; }
.mmit-quote p { margin: 0 0 10px; font-size: 14px; color: #1E293B; }
.mmit-quote footer { font-size: 12px; color: #475569; }
.mmit-footer { background: #0F172A; color: #CBD5E1; padding: 48px 0; }
.mmit-footer-grid { display: grid; grid-template-columns: 1.5fr 1fr 1fr 1fr; gap: 28px; }
.mmit-footer-brand { font-size: 16px; font-weight: 700; color: #FFFFFF; margin-bottom: 8px; }
.mmit-footer-note { font-size: 13px; color: #94A3B8; margin: 0; }
.mmit-footer-h { font-size: 12px; font-weight: 700; color: #FFFFFF; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 10px; }
.mmit-footer a { display: block; font-size: 13px; color: #94A3B8; margin-bottom: 6px; }
.mmit-footer-contact { font-size: 13px; color: #94A3B8; margin-bottom: 6px; }
@media (max-width: 960px) {
  .mmit-hero-grid, .mmit-about-grid, .mmit-notices-grid, .mmit-footer-grid { grid-template-columns: 1fr; }
  .mmit-dept-grid, .mmit-campus-grid { grid-template-columns: repeat(2, 1fr); }
  .mmit-steps-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 600px) {
  .mmit-hero-title { font-size: 32px; }
  .mmit-dept-grid, .mmit-steps-grid, .mmit-campus-grid, .mmit-highlight-cards, .mmit-testimonials { grid-template-columns: 1fr; }
}
`,
  },

  // 2. MARKETPLACE — AMAZON INSPIRED (reference: amazon.in)
  {
    id: 'web-inspired-marketplace-prime',
    title: 'Northstar Marketplace',
    category: 'E-commerce',
    description:
      'Amazon-inspired multi-department marketplace featuring search navigation, category strip, promotional deals, product grids, product detail spotlight, cart, and checkout.',
    badge: 'Marketplace · Web',
    previewColor: 'from-amber-600 to-slate-900',
    inspiredBy: 'https://www.amazon.in/',
    inspiredLabel: 'Marketplace & Cart Flow (Amazon-inspired)',
    accentRole: 'amber',
    sectionHighlights: [
      'Search & department header bar',
      'Deals banner & product grid',
      'Product detail & specification card',
      'Shopping cart & checkout block',
    ],
    html: `
<body>
  <header class="nsm-header">
    <div class="nsm-top-bar">
      <div class="nsm-container nsm-top-inner">
        <div class="nsm-logo">northstar<span>.market</span></div>
        <div class="nsm-deliver">Deliver to <strong>Bengaluru 560001</strong></div>
        <div class="nsm-search">
          <span class="nsm-search-cat">All ▾</span>
          <span class="nsm-search-input">Search laptops, audio gear, home electronics...</span>
          <span class="nsm-search-btn">Search</span>
        </div>
        <div class="nsm-top-actions">
          <a href="#checkout">Returns &amp; Orders</a>
          <a href="#cart" class="nsm-cart-pill">Cart · 2</a>
        </div>
      </div>
    </div>
    <nav class="nsm-cat-bar">
      <div class="nsm-container nsm-cat-inner">
        <a href="#deals">Today's Deals</a>
        <a href="#categories">Electronics</a>
        <a href="#products">Computers &amp; Desk</a>
        <a href="#detail">Featured Product</a>
        <a href="#cart">Shopping Cart</a>
        <a href="#checkout">Checkout</a>
      </div>
    </nav>
  </header>

  <main>
    <section id="deals" class="nsm-hero">
      <div class="nsm-container nsm-hero-box">
        <div>
          <span class="nsm-deal-tag">TECH &amp; WORKSPACE EVENT · UP TO 35% OFF</span>
          <h1>Everything your desk and studio needs, delivered next morning.</h1>
          <p>Curated hardware, acoustic peripherals, smart lighting, and modular storage backed by verified buyer reviews and instant checkout.</p>
          <div class="nsm-hero-cta-row">
            <a href="#products" class="nsm-btn-amber">Shop Top Deals</a>
            <a href="#detail" class="nsm-btn-outline">Inspect Featured Hardware</a>
          </div>
        </div>
        <div class="nsm-hero-card">
          <div class="nsm-badge-deal">Lightning Deal · 04:18:22</div>
          <h3>Studio ANC Wireless Headphones M4</h3>
          <div class="nsm-price-line"><strong>₹14,990</strong> <span class="nsm-strike">₹21,990</span> <span class="nsm-off">32% off</span></div>
          <p>40-hour battery, dual-device multipoint Bluetooth 5.4, CNC aluminum headband.</p>
          <a href="#cart" class="nsm-link-action">View in Cart Breakdown →</a>
        </div>
      </div>
    </section>

    <section id="categories" class="nsm-section">
      <div class="nsm-container">
        <div class="nsm-grid-4">
          <div class="nsm-cat-tile">
            <h3>Workstation Upgrades</h3>
            <div class="nsm-tile-box nsm-tone-slate">4K Monitors · Docks · Keyboards</div>
            <a href="#products">Explore computers →</a>
          </div>
          <div class="nsm-cat-tile">
            <h3>Audio &amp; Podcasts</h3>
            <div class="nsm-tile-box nsm-tone-teal">Studio Mics · ANC Headsets</div>
            <a href="#products">Explore audio →</a>
          </div>
          <div class="nsm-cat-tile">
            <h3>Smart Desk Lighting</h3>
            <div class="nsm-tile-box nsm-tone-amber">Monitor Bars · LED Panels</div>
            <a href="#products">Explore lighting →</a>
          </div>
          <div class="nsm-cat-tile">
            <h3>Daily Tech Deals</h3>
            <div class="nsm-tile-box nsm-tone-purple">Flash Savings · Verified Warranty</div>
            <a href="#products">See all deals →</a>
          </div>
        </div>
      </div>
    </section>

    <section id="products" class="nsm-section nsm-section-alt">
      <div class="nsm-container">
        <div class="nsm-row-head">
          <h2>Best Sellers in Tech &amp; Essentials</h2>
          <span>84 curated items</span>
        </div>
        <div class="nsm-prod-grid">
          <article class="nsm-prod-card">
            <div class="nsm-prod-thumb">Mechanical 75% Keyboard</div>
            <div class="nsm-prod-tag">Best Seller</div>
            <h3>TactilePro Aluminum Keyboard</h3>
            <div class="nsm-rating">★★★★★ 4.8 (1,420)</div>
            <div class="nsm-price"><strong>₹7,490</strong> <small>FREE Next-Day Delivery</small></div>
            <a href="#cart" class="nsm-add-btn">Add to Cart</a>
          </article>
          <article class="nsm-prod-card">
            <div class="nsm-prod-thumb">USB-C 11-Port Hub</div>
            <div class="nsm-prod-tag nsm-tag-deal">Limited Deal</div>
            <h3>ThunderDock 100W Workstation</h3>
            <div class="nsm-rating">★★★★☆ 4.6 (640)</div>
            <div class="nsm-price"><strong>₹4,290</strong> <small>In stock · Fast dispatch</small></div>
            <a href="#cart" class="nsm-add-btn">Add to Cart</a>
          </article>
          <article class="nsm-prod-card">
            <div class="nsm-prod-thumb">27" IPS QHD Display</div>
            <div class="nsm-prod-tag">Creator Choice</div>
            <h3>ColorSync 27" 144Hz Monitor</h3>
            <div class="nsm-rating">★★★★★ 4.9 (890)</div>
            <div class="nsm-price"><strong>₹22,900</strong> <small>No-Cost EMI available</small></div>
            <a href="#cart" class="nsm-add-btn">Add to Cart</a>
          </article>
          <article class="nsm-prod-card">
            <div class="nsm-prod-thumb">Ergonomic Task Chair</div>
            <div class="nsm-prod-tag">Top Rated</div>
            <h3>MeshFlow Lumbar Desk Chair</h3>
            <div class="nsm-rating">★★★★★ 4.7 (512)</div>
            <div class="nsm-price"><strong>₹12,450</strong> <small>10-Day Easy Replacement</small></div>
            <a href="#cart" class="nsm-add-btn">Add to Cart</a>
          </article>
        </div>
      </div>
    </section>

    <section id="detail" class="nsm-section">
      <div class="nsm-container nsm-detail-grid">
        <div class="nsm-detail-visual">
          <div class="nsm-detail-main">Product Gallery View · ColorSync 27" QHD Display</div>
          <div class="nsm-detail-thumbs">
            <span>Front View</span><span>Ports I/O</span><span>Height Stand</span><span>In Studio</span>
          </div>
        </div>
        <div class="nsm-detail-info">
          <div class="nsm-kicker">Product Detail View</div>
          <h2>ColorSync 27&quot; QHD IPS Professional Monitor</h2>
          <div class="nsm-rating">★★★★★ 4.9 out of 5 · 890 verified customer ratings</div>
          <div class="nsm-detail-price">₹22,900 <small>Inclusive of all taxes</small></div>
          <ul class="nsm-spec-list">
            <li>2560 × 1440 QHD resolution with 99% sRGB factory calibration</li>
            <li>USB-C single-cable display + 65W laptop power delivery</li>
            <li>144Hz refresh rate with height, pivot, and tilt ergonomic stand</li>
          </ul>
          <div class="nsm-detail-actions">
            <a href="#cart" class="nsm-btn-amber">Add to Shopping Cart</a>
            <a href="#checkout" class="nsm-btn-dark">Proceed to Buy Now</a>
          </div>
        </div>
      </div>
    </section>

    <section id="cart" class="nsm-section nsm-section-alt">
      <div class="nsm-container nsm-cart-layout">
        <div class="nsm-cart-panel">
          <h2>Shopping Cart (2 items)</h2>
          <div class="nsm-cart-row">
            <div><strong>Studio ANC Wireless Headphones M4</strong><small>Sold by Northstar Direct · In Stock</small></div>
            <div class="nsm-cart-qty">Qty: 1 · <strong>₹14,990</strong></div>
          </div>
          <div class="nsm-cart-row">
            <div><strong>TactilePro Aluminum Keyboard (75%)</strong><small>Eligible for FREE Next-Day Shipping</small></div>
            <div class="nsm-cart-qty">Qty: 1 · <strong>₹7,490</strong></div>
          </div>
        </div>
        <aside id="checkout" class="nsm-checkout-box">
          <h3>Checkout Summary</h3>
          <div class="nsm-sum-row"><span>Items Subtotal (2)</span><span>₹22,480</span></div>
          <div class="nsm-sum-row"><span>Priority Shipping</span><span class="nsm-free">FREE</span></div>
          <div class="nsm-sum-row nsm-sum-total"><span>Order Total</span><span>₹22,480</span></div>
          <div class="nsm-pay-badges">UPI · Cards · NetBanking · Pay on Delivery</div>
          <a href="#deals" class="nsm-btn-amber nsm-btn-full">Place Order Safely</a>
        </aside>
      </div>
    </section>
  </main>

  <footer class="nsm-footer">
    <div class="nsm-container nsm-footer-cols">
      <div><strong>Get to Know Us</strong><span>About Northstar</span><span>Marketplace Careers</span><span>Sustainability</span></div>
      <div><strong>Shop Departments</strong><span>Electronics</span><span>Workstations</span><span>Audio Studio</span></div>
      <div><strong>Customer Care</strong><span>Track Package</span><span>10-Day Returns</span><span>Warranty Center</span></div>
    </div>
  </footer>
</body>`,
    css: `
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Inter', system-ui, sans-serif; color: #111827; background: #F1F5F9; line-height: 1.5; }
a { text-decoration: none; color: inherit; }
.nsm-container { max-width: 1220px; margin: 0 auto; padding: 0 20px; }
.nsm-top-bar { background: #131921; color: #FFFFFF; padding: 10px 0; }
.nsm-top-inner { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.nsm-logo { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
.nsm-logo span { color: #F59E0B; }
.nsm-deliver { font-size: 12px; color: #CBD5E1; }
.nsm-search { flex: 1; min-width: 220px; display: flex; background: #FFFFFF; border-radius: 6px; overflow: hidden; color: #111827; font-size: 13px; }
.nsm-search-cat { background: #E2E8F0; padding: 9px 12px; font-weight: 600; color: #334155; }
.nsm-search-input { flex: 1; padding: 9px 12px; color: #64748B; }
.nsm-search-btn { background: #F59E0B; color: #111827; font-weight: 700; padding: 9px 16px; }
.nsm-top-actions { display: flex; align-items: center; gap: 16px; font-size: 12px; font-weight: 600; }
.nsm-cart-pill { background: #1E293B; border: 1px solid #475569; padding: 7px 12px; border-radius: 6px; color: #FBBF24; }
.nsm-cat-bar { background: #232F3E; color: #E2E8F0; padding: 9px 0; font-size: 13px; }
.nsm-cat-inner { display: flex; gap: 20px; flex-wrap: wrap; }
.nsm-hero { background: linear-gradient(120deg, #1E293B 0%, #334155 100%); color: #FFFFFF; padding: 48px 0; }
.nsm-hero-box { display: grid; grid-template-columns: 1.35fr 0.9fr; gap: 32px; align-items: center; }
.nsm-deal-tag { display: inline-block; background: #F59E0B; color: #111827; font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 4px; margin-bottom: 12px; }
.nsm-hero h1 { font-size: 38px; line-height: 1.15; margin: 0 0 14px; font-weight: 800; }
.nsm-hero p { color: #CBD5E1; font-size: 15px; margin: 0 0 22px; }
.nsm-hero-cta-row { display: flex; gap: 12px; flex-wrap: wrap; }
.nsm-btn-amber { display: inline-block; background: #F59E0B; color: #111827; font-weight: 700; font-size: 13px; padding: 11px 20px; border-radius: 8px; text-align: center; }
.nsm-btn-outline { display: inline-block; border: 1px solid #94A3B8; color: #FFFFFF; font-weight: 600; font-size: 13px; padding: 11px 20px; border-radius: 8px; }
.nsm-btn-dark { display: inline-block; background: #0F172A; color: #FFFFFF; font-weight: 600; font-size: 13px; padding: 11px 20px; border-radius: 8px; }
.nsm-hero-card { background: #FFFFFF; color: #111827; border-radius: 12px; padding: 22px; }
.nsm-badge-deal { font-size: 11px; font-weight: 700; color: #B91C1C; background: #FEE2E2; display: inline-block; padding: 3px 8px; border-radius: 4px; margin-bottom: 8px; }
.nsm-hero-card h3 { margin: 0 0 8px; font-size: 17px; }
.nsm-price-line { margin-bottom: 8px; font-size: 20px; }
.nsm-strike { font-size: 13px; color: #64748B; text-decoration: line-through; margin-left: 6px; }
.nsm-off { font-size: 12px; color: #15803D; font-weight: 700; margin-left: 6px; }
.nsm-hero-card p { font-size: 13px; color: #475569; margin: 0 0 12px; }
.nsm-link-action { font-size: 13px; font-weight: 700; color: #0891B2; }
.nsm-section { padding: 48px 0; background: #FFFFFF; border-bottom: 1px solid #E2E8F0; }
.nsm-section-alt { background: #F1F5F9; }
.nsm-grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.nsm-cat-tile { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 18px; }
.nsm-cat-tile h3 { font-size: 15px; margin: 0 0 12px; }
.nsm-tile-box { height: 76px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; padding: 10px; text-align: center; margin-bottom: 12px; }
.nsm-tone-slate { background: #E2E8F0; color: #1E293B; }
.nsm-tone-teal { background: #CFFAFE; color: #155E75; }
.nsm-tone-amber { background: #FEF3C7; color: #92400E; }
.nsm-tone-purple { background: #EDE9FE; color: #5B21B6; }
.nsm-cat-tile a { font-size: 12px; font-weight: 600; color: #0891B2; }
.nsm-row-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.nsm-row-head h2 { margin: 0; font-size: 24px; }
.nsm-row-head span { font-size: 13px; color: #64748B; }
.nsm-prod-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.nsm-prod-card { background: #FFFFFF; border: 1px solid #DCE3EE; border-radius: 10px; padding: 16px; display: flex; flex-direction: column; justify-content: space-between; }
.nsm-prod-thumb { height: 112px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 12px; }
.nsm-prod-tag { display: inline-block; align-self: flex-start; font-size: 10px; font-weight: 700; background: #E0F2FE; color: #0369A1; padding: 2px 7px; border-radius: 4px; margin-bottom: 6px; }
.nsm-tag-deal { background: #FEE2E2; color: #B91C1C; }
.nsm-prod-card h3 { font-size: 14px; margin: 0 0 6px; }
.nsm-rating { font-size: 12px; color: #B45309; margin-bottom: 8px; }
.nsm-price { margin-bottom: 12px; }
.nsm-price strong { display: block; font-size: 18px; }
.nsm-price small { font-size: 11px; color: #15803D; }
.nsm-add-btn { display: block; text-align: center; background: #FEF3C7; border: 1px solid #F59E0B; color: #111827; padding: 8px; border-radius: 999px; font-size: 12px; font-weight: 700; }
.nsm-detail-grid { display: grid; grid-template-columns: 1fr 1.1fr; gap: 32px; align-items: center; }
.nsm-detail-main { height: 220px; border-radius: 12px; background: #F8FAFC; border: 1px solid #DCE3EE; display: flex; align-items: center; justify-content: center; font-weight: 700; color: #334155; }
.nsm-detail-thumbs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 10px; }
.nsm-detail-thumbs span { background: #F1F5F9; border: 1px solid #DCE3EE; border-radius: 6px; padding: 8px; font-size: 11px; text-align: center; color: #475569; }
.nsm-kicker { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #0891B2; margin-bottom: 6px; }
.nsm-detail-info h2 { margin: 0 0 8px; font-size: 26px; }
.nsm-detail-price { font-size: 26px; font-weight: 800; margin: 12px 0; }
.nsm-detail-price small { font-size: 12px; font-weight: 500; color: #64748B; }
.nsm-spec-list { padding-left: 18px; margin: 0 0 20px; font-size: 13px; color: #475569; }
.nsm-detail-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.nsm-cart-layout { display: grid; grid-template-columns: 1.4fr 0.85fr; gap: 24px; align-items: start; }
.nsm-cart-panel { background: #FFFFFF; border: 1px solid #DCE3EE; border-radius: 12px; padding: 24px; }
.nsm-cart-panel h2 { margin: 0 0 16px; font-size: 20px; }
.nsm-cart-row { display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 14px 0; border-top: 1px solid #E2E8F0; }
.nsm-cart-row strong { display: block; font-size: 14px; }
.nsm-cart-row small { font-size: 12px; color: #15803D; }
.nsm-cart-qty { font-size: 13px; white-space: nowrap; }
.nsm-checkout-box { background: #FFFFFF; border: 1px solid #DCE3EE; border-radius: 12px; padding: 22px; }
.nsm-checkout-box h3 { margin: 0 0 14px; font-size: 17px; }
.nsm-sum-row { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 8px; color: #475569; }
.nsm-free { color: #15803D; font-weight: 700; }
.nsm-sum-total { border-top: 1px solid #E2E8F0; padding-top: 10px; margin-top: 10px; font-size: 16px; font-weight: 800; color: #111827; }
.nsm-pay-badges { font-size: 11px; color: #64748B; background: #F8FAFC; padding: 8px; border-radius: 6px; margin: 12px 0; text-align: center; }
.nsm-btn-full { display: block; width: 100%; }
.nsm-footer { background: #131921; color: #CBD5E1; padding: 40px 0; }
.nsm-footer-cols { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
.nsm-footer strong { display: block; color: #FFFFFF; margin-bottom: 10px; font-size: 14px; }
.nsm-footer span { display: block; font-size: 13px; color: #94A3B8; margin-bottom: 6px; }
@media (max-width: 960px) {
  .nsm-hero-box, .nsm-detail-grid, .nsm-cart-layout { grid-template-columns: 1fr; }
  .nsm-grid-4, .nsm-prod-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 600px) {
  .nsm-grid-4, .nsm-prod-grid, .nsm-footer-cols { grid-template-columns: 1fr; }
  .nsm-hero h1 { font-size: 28px; }
}
`,
  },

  // 3. E-COMMERCE — FLIPKART INSPIRED (reference: flipkart.com)
  {
    id: 'web-inspired-commerce-pulse',
    title: 'CartPulse Storefront',
    category: 'E-commerce',
    description:
      'Flipkart-inspired value commerce storefront with category icon bar, promotional sale banner, curated discovery shelves, product detail highlights, and cart.',
    badge: 'E-Commerce · Web',
    previewColor: 'from-blue-600 to-cyan-600',
    inspiredBy: 'https://www.flipkart.com/',
    inspiredLabel: 'Value Storefront Pattern (Flipkart-inspired)',
    accentRole: 'cyan',
    sectionHighlights: [
      'Category discovery strip',
      'Festival deals hero banner',
      'Curated product & offer cards',
      'Cart & savings summary',
    ],
    html: `
<body>
  <header class="cp-header">
    <div class="cp-container cp-head-row">
      <div class="cp-brand">
        <strong>CartPulse</strong>
        <small>Value Plus</small>
      </div>
      <div class="cp-search">Search smartphones, fashion, home appliances &amp; more</div>
      <div class="cp-head-links">
        <a href="#discovery" class="cp-login-btn">Sign In</a>
        <a href="#cart">Cart (3)</a>
      </div>
    </div>
  </header>

  <section class="cp-cats">
    <div class="cp-container cp-cat-row">
      <a href="#discovery" class="cp-cat-chip"><span>Mobiles</span></a>
      <a href="#discovery" class="cp-cat-chip"><span>Electronics</span></a>
      <a href="#discovery" class="cp-cat-chip"><span>Fashion</span></a>
      <a href="#discovery" class="cp-cat-chip"><span>Appliances</span></a>
      <a href="#spotlight" class="cp-cat-chip"><span>Smart Audio</span></a>
      <a href="#cart" class="cp-cat-chip"><span>Top Deals</span></a>
    </div>
  </section>

  <main class="cp-container cp-main">
    <section class="cp-promo">
      <div class="cp-promo-content">
        <span class="cp-promo-badge">BIG SEASON SAVINGS · EXTRA 10% INSTANT BANK OFFER</span>
        <h1>Upgrade Your Everyday Tech &amp; Home Essentials</h1>
        <p>Curated flagship electronics, kitchen appliances, and seasonal wardrobe drops with assured doorstep exchange.</p>
        <a href="#discovery" class="cp-promo-cta">Explore Flash Deals →</a>
      </div>
    </section>

    <section id="discovery" class="cp-card-panel">
      <div class="cp-panel-head">
        <h2>Best Value in Electronics</h2>
        <a href="#spotlight">View All Deals</a>
      </div>
      <div class="cp-grid-4">
        <article class="cp-item">
          <div class="cp-item-art cp-art-blue">5G Smartphone 256GB</div>
          <h3>NovaPhone Pro 5G</h3>
          <div class="cp-item-offer">From ₹27,999 · 22% off</div>
          <p>AMOLED 120Hz · 50MP OIS</p>
        </article>
        <article class="cp-item">
          <div class="cp-item-art cp-art-cyan">Ultrabook 14&quot; OLED</div>
          <h3>AirBook Slim Core 7</h3>
          <div class="cp-item-offer">From ₹54,990 · Bank Offer</div>
          <p>16GB RAM · 512GB NVMe SSD</p>
        </article>
        <article class="cp-item">
          <div class="cp-item-art cp-art-green">Smartwatch AMOLED</div>
          <h3>PulseBand Track S3</h3>
          <div class="cp-item-offer">₹3,499 · Grab Now</div>
          <p>GPS + 14-Day Battery</p>
        </article>
        <article class="cp-item">
          <div class="cp-item-art cp-art-coral">Wireless Earbuds Pro</div>
          <h3>SonicPods ANC Gen 2</h3>
          <div class="cp-item-offer">₹2,199 · Special Price</div>
          <p>46dB Active Cancellation</p>
        </article>
      </div>
    </section>

    <section id="spotlight" class="cp-card-panel cp-detail-row">
      <div class="cp-spotlight-box">Featured Smartphone · 12GB / 256GB Titanium Blue</div>
      <div class="cp-spotlight-info">
        <span class="cp-assured">CartPulse Assured</span>
        <h2>NovaPhone Pro 5G — Creator Edition</h2>
        <div class="cp-price-big">₹27,999 <span class="cp-old">₹35,999</span> <span class="cp-pct">22% off</span></div>
        <div class="cp-offers">
          <div>• Bank Offer: Extra ₹2,000 off on UPI &amp; Credit Cards</div>
          <div>• Exchange Bonus: Up to ₹18,500 on eligible older devices</div>
          <div>• Delivery by Tomorrow · Open-Box Verification</div>
        </div>
        <div class="cp-btn-row">
          <a href="#cart" class="cp-btn-orange">Add to Cart</a>
          <a href="#cart" class="cp-btn-blue">Buy Now</a>
        </div>
      </div>
    </section>

    <section id="cart" class="cp-cart-grid">
      <div class="cp-card-panel">
        <div class="cp-panel-head"><h2>My Shopping Bag (3 Items)</h2></div>
        <div class="cp-bag-item"><span>NovaPhone Pro 5G (Titanium Blue)</span><strong>₹27,999</strong></div>
        <div class="cp-bag-item"><span>SonicPods ANC Gen 2 (Matte Black)</span><strong>₹2,199</strong></div>
        <div class="cp-bag-item"><span>65W GaN Fast Wall Adapter</span><strong>₹1,299</strong></div>
      </div>
      <aside class="cp-card-panel">
        <div class="cp-panel-head"><h2>Price Details</h2></div>
        <div class="cp-price-row"><span>Price (3 items)</span><span>₹38,497</span></div>
        <div class="cp-price-row"><span>Instant Discount</span><span class="cp-save">− ₹7,000</span></div>
        <div class="cp-price-row"><span>Delivery Charges</span><span class="cp-save">FREE</span></div>
        <div class="cp-price-row cp-price-total"><span>Total Payable</span><span>₹31,497</span></div>
      </aside>
    </section>
  </main>

  <footer class="cp-footer">
    <div class="cp-container cp-foot-row">
      <span>CartPulse Commerce · Editable Responsive Storefront Template</span>
      <span>Payments · Buyer Protection · Easy Returns</span>
    </div>
  </footer>
</body>`,
    css: `
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Inter', system-ui, sans-serif; background: #F1F3F6; color: #172337; line-height: 1.5; }
a { text-decoration: none; color: inherit; }
.cp-container { max-width: 1200px; margin: 0 auto; padding: 0 18px; }
.cp-header { background: #2874F0; color: #FFFFFF; padding: 12px 0; }
.cp-head-row { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.cp-brand { display: flex; flex-direction: column; line-height: 1.1; }
.cp-brand strong { font-size: 19px; font-style: italic; }
.cp-brand small { font-size: 11px; color: #FFE500; font-weight: 600; }
.cp-search { flex: 1; min-width: 220px; background: #FFFFFF; color: #64748B; border-radius: 6px; padding: 9px 14px; font-size: 13px; }
.cp-head-links { display: flex; align-items: center; gap: 16px; font-size: 13px; font-weight: 600; }
.cp-login-btn { background: #FFFFFF; color: #2874F0; padding: 6px 18px; border-radius: 4px; font-weight: 700; }
.cp-cats { background: #FFFFFF; border-bottom: 1px solid #E2E8F0; padding: 12px 0; }
.cp-cat-row { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.cp-cat-chip { padding: 6px 14px; border-radius: 8px; background: #F8FAFC; border: 1px solid #E2E8F0; font-size: 13px; font-weight: 600; color: #1E293B; }
.cp-main { padding-top: 18px; padding-bottom: 36px; display: flex; flex-direction: column; gap: 18px; }
.cp-promo { background: linear-gradient(125deg, #1D4ED8 0%, #0891B2 100%); color: #FFFFFF; border-radius: 10px; padding: 38px 32px; }
.cp-promo-badge { display: inline-block; font-size: 11px; font-weight: 700; background: rgba(255,255,255,0.16); padding: 4px 10px; border-radius: 4px; margin-bottom: 10px; }
.cp-promo h1 { margin: 0 0 10px; font-size: 32px; line-height: 1.15; }
.cp-promo p { margin: 0 0 20px; max-width: 600px; color: #E0F2FE; font-size: 15px; }
.cp-promo-cta { display: inline-block; background: #FFE500; color: #172337; font-weight: 700; padding: 10px 20px; border-radius: 6px; font-size: 13px; }
.cp-card-panel { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 10px; padding: 20px; }
.cp-panel-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.cp-panel-head h2 { margin: 0; font-size: 19px; color: #172337; }
.cp-panel-head a { font-size: 12px; font-weight: 700; color: #2874F0; }
.cp-grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.cp-item { border: 1px solid #E2E8F0; border-radius: 8px; padding: 14px; text-align: center; }
.cp-item-art { height: 100px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; margin-bottom: 10px; padding: 8px; }
.cp-art-blue { background: #EFF6FF; color: #1D4ED8; }
.cp-art-cyan { background: #ECFEFF; color: #0E7490; }
.cp-art-green { background: #F0FDF4; color: #15803D; }
.cp-art-coral { background: #FFF1F2; color: #BE123C; }
.cp-item h3 { margin: 0 0 4px; font-size: 14px; }
.cp-item-offer { font-size: 13px; font-weight: 700; color: #15803D; margin-bottom: 4px; }
.cp-item p { margin: 0; font-size: 12px; color: #64748B; }
.cp-detail-row { display: grid; grid-template-columns: 0.9fr 1.2fr; gap: 24px; align-items: center; }
.cp-spotlight-box { height: 220px; border-radius: 10px; background: #F8FAFC; border: 1px solid #DCE3EE; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; color: #334155; padding: 16px; text-align: center; }
.cp-assured { display: inline-block; font-size: 11px; font-weight: 700; background: #EFF6FF; color: #2874F0; padding: 3px 8px; border-radius: 4px; margin-bottom: 8px; }
.cp-spotlight-info h2 { margin: 0 0 8px; font-size: 24px; }
.cp-price-big { font-size: 26px; font-weight: 800; margin-bottom: 12px; }
.cp-old { font-size: 14px; color: #64748B; text-decoration: line-through; margin-left: 8px; font-weight: 500; }
.cp-pct { font-size: 13px; color: #15803D; margin-left: 8px; }
.cp-offers { font-size: 13px; color: #475569; display: flex; flex-direction: column; gap: 4px; margin-bottom: 18px; }
.cp-btn-row { display: flex; gap: 10px; flex-wrap: wrap; }
.cp-btn-orange { background: #FB641B; color: #FFFFFF; padding: 11px 22px; border-radius: 6px; font-size: 13px; font-weight: 700; }
.cp-btn-blue { background: #2874F0; color: #FFFFFF; padding: 11px 22px; border-radius: 6px; font-size: 13px; font-weight: 700; }
.cp-cart-grid { display: grid; grid-template-columns: 1.4fr 0.9fr; gap: 18px; }
.cp-bag-item, .cp-price-row { display: flex; justify-content: space-between; padding: 10px 0; border-top: 1px solid #F1F5F9; font-size: 13px; }
.cp-save { color: #15803D; font-weight: 700; }
.cp-price-total { font-size: 16px; font-weight: 800; border-top: 1px dashed #CBD5E1; margin-top: 6px; padding-top: 12px; }
.cp-footer { background: #172337; color: #CBD5E1; padding: 24px 0; font-size: 12px; }
.cp-foot-row { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
@media (max-width: 960px) {
  .cp-grid-4 { grid-template-columns: repeat(2, 1fr); }
  .cp-detail-row, .cp-cart-grid { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .cp-grid-4 { grid-template-columns: 1fr; }
  .cp-promo h1 { font-size: 24px; }
}
`,
  },

  // 4. SOCIAL PLATFORM — INSTAGRAM INSPIRED (reference: instagram.com)
  {
    id: 'web-inspired-social-loop',
    title: 'FrameLoop Social',
    category: 'Social',
    description:
      'Original creator social platform layout inspired by visual feed networks: sidebar/bottom navigation, stories bar, feed posts, and creator profile grid.',
    badge: 'Social · Web',
    previewColor: 'from-rose-500 to-violet-700',
    inspiredBy: 'https://www.instagram.com/',
    inspiredLabel: 'Visual Social Feed & Profile (Original)',
    accentRole: 'coral',
    sectionHighlights: [
      'Responsive sidebar & mobile tab nav',
      'Creator stories ring carousel',
      'Interactive-style media post feed',
      'Creator profile header & 3-col grid',
    ],
    html: `
<body>
  <div class="fl-shell">
    <aside class="fl-sidebar">
      <div class="fl-logo">FrameLoop</div>
      <nav class="fl-nav">
        <a href="#feed" class="fl-nav-active">Home Feed</a>
        <a href="#stories">Stories</a>
        <a href="#profile">Creator Profile</a>
        <a href="#explore">Explore Grid</a>
      </nav>
      <div class="fl-side-note">Original visual community layout built with Rebuild.</div>
    </aside>

    <main class="fl-main">
      <section id="stories" class="fl-stories">
        <div class="fl-story"><div class="fl-ring">AK</div><span>@arjun.studio</span></div>
        <div class="fl-story"><div class="fl-ring">MK</div><span>@maya.creates</span></div>
        <div class="fl-story"><div class="fl-ring">DS</div><span>@dev.shots</span></div>
        <div class="fl-story"><div class="fl-ring">NR</div><span>@nina.lens</span></div>
        <div class="fl-story"><div class="fl-ring">VK</div><span>@vik.motion</span></div>
      </section>

      <section id="feed" class="fl-feed-grid">
        <article class="fl-post">
          <div class="fl-post-head">
            <div class="fl-avatar">AK</div>
            <div><strong>arjun.studio</strong><small>Pune · Architectural Study</small></div>
          </div>
          <div class="fl-media-frame fl-frame-warm">
            <span>Minimal Concrete Courtyard · 35mm Series</span>
          </div>
          <div class="fl-post-actions">
            <span>♥ 1,248 likes</span>
            <span>💬 42 comments</span>
            <span>🔖 Save</span>
          </div>
          <p class="fl-caption"><strong>arjun.studio</strong> Morning sunlight patterns across the new studio courtyard. #architecture #minimalism</p>
        </article>

        <article class="fl-post">
          <div class="fl-post-head">
            <div class="fl-avatar fl-av-cyan">MK</div>
            <div><strong>maya.creates</strong><small>Bengaluru · Product Design</small></div>
          </div>
          <div class="fl-media-frame fl-frame-cool">
            <span>Design System Tokens &amp; Grid Study</span>
          </div>
          <div class="fl-post-actions">
            <span>♥ 894 likes</span>
            <span>💬 29 comments</span>
            <span>🔖 Save</span>
          </div>
          <p class="fl-caption"><strong>maya.creates</strong> Refining spacing rhythm and neutral surface contrast for our creator toolkit release.</p>
        </article>
      </section>

      <section id="profile" class="fl-profile-card">
        <div class="fl-profile-top">
          <div class="fl-profile-av">VF</div>
          <div>
            <h2>@visual.collective</h2>
            <div class="fl-profile-stats">
              <span><strong>128</strong> posts</span>
              <span><strong>14.2k</strong> followers</span>
              <span><strong>310</strong> following</span>
            </div>
            <p>Sharing open typography studies, UI sketches, and indie creative coding snapshots.</p>
          </div>
        </div>
        <div id="explore" class="fl-photo-grid">
          <div class="fl-tile fl-t1">Editorial Poster 01</div>
          <div class="fl-tile fl-t2">Monochrome Type 02</div>
          <div class="fl-tile fl-t3">Studio Lighting 03</div>
          <div class="fl-tile fl-t4">Ceramic Form 04</div>
          <div class="fl-tile fl-t5">Glass Geometry 05</div>
          <div class="fl-tile fl-t6">Color Specimen 06</div>
        </div>
      </section>
    </main>
  </div>
</body>`,
    css: `
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Inter', system-ui, sans-serif; background: #F8FAFC; color: #18181B; line-height: 1.5; }
a { text-decoration: none; color: inherit; }
.fl-shell { display: grid; grid-template-columns: 230px 1fr; min-height: 100vh; }
.fl-sidebar { background: #FFFFFF; border-right: 1px solid #E2E8F0; padding: 28px 20px; display: flex; flex-direction: column; justify-content: space-between; }
.fl-logo { font-size: 22px; font-weight: 800; letter-spacing: -0.03em; color: #E11D48; margin-bottom: 24px; }
.fl-nav { display: flex; flex-direction: column; gap: 6px; }
.fl-nav a { padding: 10px 12px; border-radius: 8px; font-size: 14px; font-weight: 500; color: #475569; }
.fl-nav-active { background: #FFF1F2 !important; color: #BE123C !important; font-weight: 700 !important; }
.fl-side-note { font-size: 12px; color: #64748B; padding-top: 20px; border-top: 1px solid #F1F5F9; }
.fl-main { max-width: 880px; width: 100%; margin: 0 auto; padding: 28px 24px 64px; display: flex; flex-direction: column; gap: 24px; }
.fl-stories { display: flex; gap: 16px; overflow-x: auto; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 14px; padding: 16px 20px; }
.fl-story { display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 11px; color: #475569; min-width: 72px; }
.fl-ring { width: 52px; height: 52px; border-radius: 999px; border: 2px solid #E11D48; background: #FFF1F2; color: #9F1239; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; }
.fl-feed-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.fl-post { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 14px; overflow: hidden; }
.fl-post-head { display: flex; align-items: center; gap: 10px; padding: 12px 14px; }
.fl-avatar { width: 34px; height: 34px; border-radius: 999px; background: #FFE4E6; color: #BE123C; font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.fl-av-cyan { background: #CFFAFE; color: #0E7490; }
.fl-post-head strong { display: block; font-size: 13px; }
.fl-post-head small { font-size: 11px; color: #64748B; }
.fl-media-frame { height: 220px; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 600; padding: 20px; text-align: center; }
.fl-frame-warm { background: #FEF3C7; color: #92400E; }
.fl-frame-cool { background: #E0F2FE; color: #0369A1; }
.fl-post-actions { display: flex; justify-content: space-between; padding: 10px 14px 4px; font-size: 12px; font-weight: 600; color: #334155; }
.fl-caption { margin: 0; padding: 6px 14px 14px; font-size: 12px; color: #475569; }
.fl-profile-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 14px; padding: 24px; }
.fl-profile-top { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; padding-bottom: 20px; border-bottom: 1px solid #F1F5F9; margin-bottom: 20px; }
.fl-profile-av { width: 72px; height: 72px; border-radius: 999px; background: #18181B; color: #FFFFFF; display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 800; }
.fl-profile-top h2 { margin: 0 0 6px; font-size: 20px; }
.fl-profile-stats { display: flex; gap: 18px; font-size: 13px; color: #475569; margin-bottom: 6px; }
.fl-profile-top p { margin: 0; font-size: 13px; color: #475569; }
.fl-photo-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.fl-tile { height: 110px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; padding: 10px; text-align: center; }
.fl-t1 { background: #F1F5F9; color: #334155; }
.fl-t2 { background: #EDE9FE; color: #5B21B6; }
.fl-t3 { background: #ECFEFF; color: #0E7490; }
.fl-t4 { background: #FFF1F2; color: #BE123C; }
.fl-t5 { background: #F0FDF4; color: #15803D; }
.fl-t6 { background: #FEF3C7; color: #92400E; }
@media (max-width: 900px) {
  .fl-shell { grid-template-columns: 1fr; }
  .fl-sidebar { border-right: none; border-bottom: 1px solid #E2E8F0; padding: 14px 20px; }
  .fl-nav { flex-direction: row; flex-wrap: wrap; }
  .fl-side-note { display: none; }
  .fl-feed-grid { grid-template-columns: 1fr; }
}
@media (max-width: 540px) {
  .fl-photo-grid { grid-template-columns: repeat(2, 1fr); }
}
`,
  },
];
