import {
  createElement,
  CodeXml,
  ShieldCheck,
  Trophy,
  ArrowRight,
  Box,
  Layers,
  FolderCode,
  Workflow,
  BookOpen,
  MonitorCog,
  BrainCircuit,
  Braces,
  Wrench,
  ShieldAlert,
  ScanSearch,
  FileSearch,
  BadgeCheck,
  ClipboardCheck,
  GraduationCap,
  Cloud,
  Flag,
  Flame,
  ChevronRight,
  Waypoints,
  Database,
  Terminal,
  Globe,
  AppWindow,
  Library,
  CheckCheck,
  Bug,
  FlaskConical,
  MapPin,
  ArrowUpRight,
} from 'lucide'

export function icon(shape) {
  const svg = createElement(shape)
  svg.setAttribute('aria-hidden', 'true')
  return svg.outerHTML
}
export const doors = [
  [
    'Development',
    'Building software, web apps<br>and AI-powered solutions.',
    CodeXml,
    'studio',
  ],
  [
    'Cybersecurity',
    'Exploring, testing and<br>securing digital systems.',
    ShieldCheck,
    'security',
  ],
  [
    'Achievements',
    'Programs, certifications,<br>hackathons and milestones.',
    Trophy,
    'trophy',
  ],
]
export function portal([title, copy, symbol, scene]) {
  return `<span class="frame"></span><span class="interior ${scene}"></span>
    <span class="door-face">${icon(symbol)}<strong>${title}</strong>
    <span class="caption">${copy}</span>
    <span class="enter">Enter ${icon(ArrowRight)}</span></span>`
}
const development = [
  [
    'Overview',
    Box,
    'What I do',
    [
      [
        MonitorCog,
        'Web Development',
        'Modern, responsive and scalable web apps.',
      ],
      [
        BrainCircuit,
        'AI / ML Integration',
        'Using AI to build practical solutions.',
      ],
      [Box, 'Product Development', 'From idea to deployment.'],
      [
        Wrench,
        'Software Engineering',
        'Clean, maintainable and scalable code.',
      ],
    ],
  ],
  [
    'Tech Stack',
    Layers,
    'Tech stack',
    [
      [Terminal, 'C & Python', 'Algorithms, data structures and scripting.'],
      [Database, 'SQL', 'Relational data and queries.'],
      [Globe, 'HTML & CSS', 'Responsive layouts and interfaces.'],
      [Braces, 'JavaScript', 'Interactive web applications.'],
    ],
  ],
  [
    'Projects',
    FolderCode,
    'Projects',
    [
      [AppWindow, 'SatQuery AI', 'Analysis workflows, product UI and reports.'],
      [Globe, 'Exoplanets using AI', 'Solo project for NASA Space Apps 2025.'],
      [BrainCircuit, 'C2Flow AI', 'An early-stage AI project.'],
      [CodeXml, 'CodeInCave', 'Websites and web applications.'],
    ],
  ],
  [
    'Workflows',
    Workflow,
    'How I work',
    [
      [FileSearch, 'Research', 'Define the problem and who needs it solved.'],
      [Waypoints, 'Prototype', 'Map out flows and test the interface.'],
      [CodeXml, 'Develop', 'Build one working feature at a time.'],
      [Bug, 'Test & refine', 'Check edge cases and fix regressions.'],
    ],
  ],
  [
    'Learnings',
    BookOpen,
    'What I’ve learned',
    [
      [
        GraduationCap,
        'Harvard CS50x',
        'Algorithms, memory and data structures.',
      ],
      [
        ShieldCheck,
        'Application Security',
        'Access controls and input validation.',
      ],
      [ScanSearch, 'Digital Forensics', 'Reading evidence and system traces.'],
      [FlaskConical, 'Hackathons', 'Testing ideas under time constraints.'],
    ],
  ],
]
export function selectTab(container, index) {
  const [, , heading, items] = development[index]
  container
    .querySelectorAll('.tabs button')
    .forEach((el, i) => el.setAttribute('aria-pressed', i === index))
  container.querySelector('.dev-panel').innerHTML =
    `<h3>${heading}</h3>${items.map(([symbol, title, copy]) => `<article>${icon(symbol)}<div><h4>${title}</h4><p>${copy}</p></div></article>`).join('')}`
}
const skills = [
  [Box, 'Web App Security', 'Testing common web vulnerabilities (OWASP).'],
  [
    ShieldAlert,
    'Penetration Testing',
    'Authorized labs and vulnerability assessment.',
  ],
  [
    ShieldCheck,
    'Digital Forensics',
    'Analyzing digital evidence and system traces.',
  ],
  [
    FileSearch,
    'Security Research',
    'Learning, experimenting and documenting findings.',
  ],
]
const labs = [
  [Cloud, 'TryHackMe', 'https://tryhackme.com/', '#ee533c'],
  [Box, 'Hack The Box', 'https://www.hackthebox.com/', '#b4ee11'],
  [
    Flame,
    'PortSwigger<small>Web Security Academy</small>',
    'https://portswigger.net/web-security',
    '#ff7935',
  ],
  [Flag, 'picoCTF', 'https://picoctf.org/', '#ed91b0'],
]
const security = `<div class="cards">${skills.map(([symbol, title, copy]) => `<article><h3>${icon(symbol)}${title}</h3><p>${copy}</p></article>`).join('')}</div>
  <h3 class="rule">My Labs &amp; Practice</h3>
  <div class="labs">${labs.map(([symbol, title, url, color]) => `<a style="--lab:${color}" href="${url}" target="_blank" rel="noopener">${icon(symbol)}<span>${title}</span></a>`).join('')}
    <details><summary aria-label="More practice platforms">•••</summary><div><a href="https://www.root-me.org/" target="_blank" rel="noopener">Root Me ${icon(ArrowUpRight)}</a><a href="https://overthewire.org/wargames/" target="_blank" rel="noopener">OverTheWire ${icon(ArrowUpRight)}</a></div></details>
  </div>`
const milestones = [
  ['2024', 'Started building<br>projects'],
  ['2025', 'Launched<br>CodeInCave'],
  ['2026', 'Google Gemini<br>Student Ambassador'],
  ['Ongoing', 'Building, learning<br>and shipping.'],
]
const awards = `<div class="cards">
  <article><h3><svg class="gem" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2Q27 21 46 24Q27 27 24 46Q21 27 2 24Q21 21 24 2Z"/></svg>Google<br>Gemini</h3><h4>Google Gemini<br>Student Ambassador<br>Program 2026</h4><p>Selected by Google for the 2026 Student Ambassador Program.</p></article>
  <article><h3><span class="crest">${icon(BookOpen)}</span><span>CS50<small>Harvard University</small></span></h3><h4>CS50<br>Harvard University</h4><p>Completed Harvard’s CS50x (Introduction to Computer Science).</p></article>
  <article><h3>${icon(BadgeCheck)}Certifications</h3><h4>Computer Science<br>&amp; Digital Forensics</h4><div class="badges">${[CodeXml, ShieldCheck, ScanSearch, Library].map(icon).join('')}</div></article>
  <article><h3>${icon(ClipboardCheck)}Hackathons</h3><h4>Tech Competitions</h4><p>NASA Space Apps 2025 local winner in Bengaluru.<br>INEX India 2026 bronze with CodeInCave.</p></article>
  </div><h3 class="rule">Key Milestones</h3>
  <ol class="timeline">${milestones.map(([date, copy]) => `<li><strong>${date}</strong>${copy}</li>`).join('')}</ol>`
const pages = {
  studio: [
    'Development vault',
    'Development',
    'Building software solutions, web applications and AI-powered products.',
  ],
  security: [
    'Cybersecurity',
    'Ethical Hacking',
    'Exploring, testing and securing<br>web applications in authorized environments.',
    security,
  ],
  trophy: [
    'Achievements',
    'Achievements',
    'Programs, certifications, competitions<br>and key milestones in my journey.',
    awards,
  ],
  codeincave: [
    'Software venture',
    'CodeInCave',
    'I started CodeInCave to build websites and web applications. My work covers interface design, development and testing.',
    '<a class="action" href="#projects">View projects ' +
      icon(ChevronRight) +
      '</a>',
  ],
  connect: [
    'Connect',
    'Let’s talk',
    'Interested in working together or talking about software, cybersecurity or AI? Send me a message on LinkedIn.',
    `<div class="connect-actions">
      <a class="action" href="https://www.linkedin.com/in/rethesh-narayanagiri/" target="_blank" rel="noopener">LinkedIn ${icon(ArrowUpRight)}</a>
      <a class="action secondary" href="https://github.com/ngrethesh" target="_blank" rel="noopener">GitHub ${icon(ArrowUpRight)}</a>
    </div><p class="location">${icon(MapPin)} Hyderabad, India</p>`,
  ],
}
export function showPage(dialog, key, tab = 0) {
  const [tag, title, copy, content] = pages[key]
  dialog.className = key
  const body = dialog.querySelector('.entries')
  body.innerHTML = `<div class="page-title"><p class="eyebrow">${tag}</p><h2 id="detail-title">${title}<span>.</span></h2><p>${copy}</p></div>${content ?? ''}`
  if (key === 'studio') {
    body.insertAdjacentHTML(
      'beforeend',
      `<div class="tabs" role="group" aria-label="Development topics">${development.map(([label, symbol]) => `<button>${icon(symbol)}${label}</button>`).join('')}</div><div class="dev-panel" aria-live="polite"></div>`,
    )
    body
      .querySelectorAll('.tabs button')
      .forEach((btn, i) => (btn.onclick = () => selectTab(body, i)))
    selectTab(body, tab)
  }
  const current = ['codeincave', 'connect'].includes(key) ? key : 'projects'
  dialog.querySelectorAll('nav a').forEach((link) => {
    if (link.hash === '#' + current) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
}
