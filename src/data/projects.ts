export interface ProjectLink {
  label: string;
  href: string;
}

export interface Project {
  slug: string;
  name: string;
  /** The one line shown on the journey. */
  line: string;
  /** Opens the project page, and describes it to search engines. */
  summary: string;
  context: string;
  stack: string[];
  /** The first link is the one shown on the journey. */
  links: ProjectLink[];
  /** Needed when the figures do not explain themselves. */
  figuresTitle?: string;
  figures?: { value: string; label: string }[];
  story: { title: string; text: string }[];
  built: string[];
  screenshot?: { src: string; alt: string; width: number; height: number };
}

export const projects: Project[] = [
  {
    slug: "maxoff",
    name: "MaxOff",
    line: "The platform a whole company runs its day on. Seventeen modules, thirty-seven releases, built during my internship at Pixora Clips.",
    summary:
      "Attendance, leave, tasks, client projects and approvals in one place. I designed, built and deployed it for Pixora Clips, who run their studio on it.",
    context: "Full-stack developer intern, Pixora Clips, 2026",
    stack: ["Next.js", "TypeScript", "Supabase", "PostgreSQL", "Cloudflare"],
    links: [{ label: "Visit maxoff.in", href: "https://maxoff.in" }],
    figures: [
      { value: "37", label: "releases shipped through CI/CD" },
      { value: "17", label: "feature modules, kept apart by lint rules" },
      { value: "18", label: "architecture decisions on record" },
      { value: "510+", label: "test files across unit, database and end-to-end" },
    ],
    story: [
      {
        title: "The job",
        text: "Pixora Clips needed one system for the whole working day: who is in, who is on leave, what needs approval, where each project stands, and what the month earned.",
      },
      {
        title: "How it is built",
        text: "MaxOff is a modular monolith. Its 17 feature modules cannot reach into each other, because lint rules stop them, and the larger choices are written down in 18 architecture decision records. Owner, Admin and Crew each get only the access their role allows, and transactional workflows are audited.",
      },
      {
        title: "How it stays up",
        text: "Every release goes through GitHub Actions, a staging environment and an approval before it deploys. Migrations only ever expand the schema. More than 280 unit, 150 database and 80 end-to-end test files run along the way, with a performance gate on each release.",
      },
    ],
    built: ["Attendance and leave", "Task approvals", "Projects and notifications", "Revenue reports", "Role-based access for Owner, Admin and Crew", "Approval-gated deploys with staging"],
    screenshot: { src: "/screens/maxoff.webp", alt: "MaxOff home page, with the owner’s Today screen on a phone", width: 1800, height: 1125 },
  },
  {
    slug: "group-memory-vault",
    name: "Group Memory Vault",
    line: "A private place for friends, where the right memory comes back on the right day.",
    summary: "A private app for groups of 3 to 15 friends. It keeps their shared memories and brings back the one that matters most today.",
    context: "Personal project",
    stack: ["React Native", "Expo", "Firebase", "Firestore", "Zustand", "TypeScript"],
    links: [{ label: "See the code", href: "https://github.com/prakyats/Echoes-GMV" }],
    figuresTitle: "What decides today’s memory",
    figures: [
      { value: "50%", label: "how close today is to its date" },
      { value: "25%", label: "how much friends reacted" },
      { value: "15%", label: "how many of them contributed" },
      { value: "10%", label: "how recent it is" },
    ],
    story: [
      {
        title: "The problem",
        text: "Friend groups lose their memories across chats, archives and photo libraries. Nothing brings the good ones back on the days they matter.",
      },
      {
        title: "Choosing the memory",
        text: "Four weighted signals score every memory, and the strongest one resurfaces. The scoring is a pure function that never touches the database, so it can be tested on its own. Memories come from four groups: anniversaries, dates nearby, this month, and a random pick.",
      },
      {
        title: "The hard part",
        text: "Keeping one feed in order across many phones. I fixed eight ordering bugs, including phones whose clocks disagreed, and used a shuffle seeded by the date so the order holds still for the whole session.",
      },
    ],
    built: ["Real-time feed with cursor pagination", "Weighted memory resurfacing", "Invite-only vaults with Firestore security rules", "Deep links straight to a memory", "Share previews that lead to sign-up", "Daily streaks"],
  },
  {
    slug: "leadlink-crm",
    name: "LeadLink",
    line: "Every sale passes through its stages, and none gets forgotten on the way.",
    summary: "A sales pipeline that shows where every lead stands, and raises a follow-up when one goes quiet.",
    context: "Personal project",
    stack: ["React", "Node.js", "Express", "Prisma", "PostgreSQL", "JWT"],
    links: [
      { label: "Open the app", href: "https://leadlink-app.onrender.com/" },
      { label: "See the code", href: "https://github.com/prakyats/lead-link-crm" },
    ],
    story: [
      { title: "The problem", text: "When leads are tracked in scattered places, follow-ups are missed and nobody can see the whole pipeline." },
      {
        title: "The answer",
        text: "One board, from first contact to closed. Leads move between stages by drag and drop, and any lead that sits too long without contact triggers a follow-up by itself.",
      },
      {
        title: "Underneath",
        text: "REST APIs cover the full life of a lead, built with Node.js, Express, Prisma and PostgreSQL. Sign-in uses JWT and bcrypt, and what people can see depends on their role.",
      },
    ],
    built: ["Drag-and-drop pipeline", "Follow-ups triggered by inactivity", "Conversion analytics by stage", "Role-based access control"],
    screenshot: { src: "/screens/leadlink.webp", alt: "LeadLink home page, with the sales dashboard below the headline", width: 1800, height: 1125 },
  },
  {
    slug: "safar-saathi",
    name: "Safar Saathi",
    line: "Live bus tracking, so nobody waits at a stop wondering.",
    summary: "Real-time tracking for public transport. Drivers share their location, and passengers watch the bus come closer.",
    context: "Personal project",
    stack: ["React", "Node.js", "Fastify", "Socket.IO", "PostgreSQL", "Supabase"],
    links: [{ label: "See the code", href: "https://github.com/prakyats/safar-saathi" }],
    story: [
      { title: "The problem", text: "Waiting for a bus means guessing. Passengers have no way to know where it is or how late it is running." },
      { title: "The answer", text: "The driver’s GPS position travels over WebSockets, so passengers see the bus move as it happens instead of refreshing a page." },
      {
        title: "Underneath",
        text: "Separate portals for drivers, passengers and admins stay in sync through Socket.IO, Fastify and Supabase, while location updates arrive many times a minute.",
      },
    ],
    built: ["Live GPS tracking", "Driver, passenger and admin portals", "Route and schedule management", "Alerts when a bus is delayed"],
  },
  {
    slug: "money-mentor",
    name: "Money Mentor",
    line: "Your spending, turned into something you can actually see.",
    summary: "A personal finance dashboard that turns scattered expenses into clear categories, limits and charts.",
    context: "Personal project",
    stack: ["React", "Node.js", "Express", "MongoDB", "Chart.js"],
    links: [
      { label: "Open the app", href: "https://money-mentor-landing.vercel.app/" },
      { label: "See the code", href: "https://github.com/prakyats/money-mentor" },
    ],
    story: [
      { title: "The problem", text: "When expenses are spread across platforms, budgeting becomes manual work, and manual work goes wrong." },
      { title: "The answer", text: "One dashboard that sorts income and spending into categories and measures them against monthly targets, so a budget that is slipping is easy to spot." },
      { title: "Underneath", text: "A React and Node.js app with interactive Chart.js reports, secure JWT sign-in, and encryption for financial data." },
    ],
    built: ["Daily income and expense tracking", "Monthly budget targets", "Interactive spending reports", "Secure registration and sign-in"],
    screenshot: { src: "/screens/money-mentor.webp", alt: "Money Mentor home page: One place to see your money clearly", width: 1800, height: 788 },
  },
];

export const findProject = (slug: string | undefined) => projects.find((project) => project.slug === slug);
export const projectAfter = (slug: string) => projects[(projects.findIndex((p) => p.slug === slug) + 1) % projects.length];
