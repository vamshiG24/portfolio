"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { FormEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Activity, Check, ChevronDown, Code2, Copy, Fingerprint, Github, Linkedin, Mail, Menu, Mic, Minus, Moon, Plus, Radar, Send, ShieldCheck, Sun, Workflow, X } from "lucide-react";
import Entrance from "./entrance";
import ChatPanel from "./chat-panel";
import type portfolioData from "@/data/portfolio.json";

gsap.registerPlugin(ScrollTrigger);
const SkillsScene = dynamic(() => import("./skills-scene"), { ssr: false, loading: () => <div className="skills-orb-placeholder" /> });
type Portfolio = typeof portfolioData;
type LogEntry = { id: string; date: string; title: string; tags: string[]; paragraphs: string[]; code_blocks?: { language: string; code: string }[]; closing_paragraphs?: string[] };
type Project = { slug: string; name: string; period: string; role: string; featured: boolean; summary: string; stack: string[]; links: { code: string; live?: string; source_build_log: string }; build_log: LogEntry[] };
const navigation = [["home", "Home"], ["about", "About"], ["timeline", "Timeline"], ["skills", "Skills"], ["projects", "Projects"], ["breakpoints", "Breakpoints"], ["contact", "Contact"]];
const skillGroups: Record<string, string[]> = {
  Languages: ["Python", "JavaScript", "C++"],
  Frontend: ["React", "Tailwind CSS", "Vite"],
  Backend: ["Node.js", "Express", "FastAPI", "MongoDB", "Supabase / PostgreSQL", "REST APIs", "Microservices", "WebSockets", "JWT", "2FA", "RBAC / ABAC"],
  "AI & ML": ["Gemini API", "RAG", "LangGraph", "Qdrant", "Prompt engineering", "TensorFlow", "Keras"],
  DevOps: ["Docker", "Nginx", "Redis", "Git", "GitHub Actions", "n8n"],
};

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); }
  };
  return <div className="log-code"><div><span>{language}</span><button onClick={copy} aria-label="Copy code">{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Copied" : "Copy"}</button></div><pre><code>{code}</code></pre></div>;
}

function ProjectDialog({ project, entryId, onClose }: { project: Project; entryId?: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    const frame = requestAnimationFrame(() => {
      if (entryId) document.getElementById("log-" + entryId)?.scrollIntoView({ block: "start" });
    });
    return () => { cancelAnimationFrame(frame); el.close(); };
  }, [entryId]);
  return (
    <dialog ref={dialog} className="project-dialog" onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }} aria-labelledby="project-dialog-title">
      <div className="dialog-top"><span className="eyebrow">THE BUILD LOG</span><button className="icon-button" onClick={onClose} aria-label="Close build log"><X size={22} /></button></div>
      <div className="dialog-intro"><span className="project-period">{project.period} · {project.role}</span><h2 id="project-dialog-title">{project.name}</h2><p>{project.summary}</p><div className="tag-list">{project.stack.map(item => <span key={item}>{item}</span>)}</div><div className="dialog-links"><a href={project.links.code} target="_blank" rel="noreferrer"><Github size={16} /> View source</a>{project.links.live && <a href={project.links.live} target="_blank" rel="noreferrer">Visit live project</a>}</div></div>
      <div className="log-entries">{project.build_log.map(entry => <article id={"log-" + entry.id} key={entry.id}><span className="eyebrow">{new Date(entry.date + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span><h3>{entry.title}</h3><div className="tag-list">{entry.tags.map(tag => <span key={tag}>{tag}</span>)}</div>{entry.paragraphs.map(p => <p key={p}>{p}</p>)}{entry.code_blocks?.map(block => <CodeBlock key={block.code} {...block} />)}{entry.closing_paragraphs?.map(p => <p key={p}>{p}</p>)}</article>)}</div>
    </dialog>
  );
}

function ProjectArtwork({ slug }: { slug: string }) {
  const icons = { "agentic-rag": Workflow, "secure-digital-evidence": ShieldCheck, "job-radar": Radar, jarvis: Mic, "seizure-detection": Activity, "biosecure-access": Fingerprint };
  const Icon = icons[slug as keyof typeof icons] ?? Code2;
  const labels = { "agentic-rag": ["RETRIEVE", "REASON", "RESPOND"], "secure-digital-evidence": ["EVIDENCE", "INTEGRITY", "TRUST"], "job-radar": ["DISCOVER", "MATCH", "TAILOR"], jarvis: ["LISTEN", "THINK", "SPEAK"], "seizure-detection": ["SIGNAL", "MODEL", "PREDICT"], "biosecure-access": ["FACE", "VOICE", "VERIFY"] };
  return <div className={"project-art art-" + slug} aria-hidden="true"><div className="art-grid" /><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-symbol"><Icon strokeWidth={1} /></div><div className="art-labels">{(labels[slug as keyof typeof labels] ?? []).map(label => <span key={label}>{label}</span>)}</div></div>;
}

export default function Homepage({ portfolio, media }: { portfolio: Portfolio; media: { dark: string | null; light: string | null; darkPoster?: string | null; lightPoster?: string | null } }) {
  const [light, setLight] = useState(false);
  const [phase, setPhase] = useState<"intro" | "entering" | "entered">("intro");
  const [chatOpen, setChatOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [activeProject, setActiveProject] = useState<{ project: Project; entryId?: string } | null>(null);
  const [skillGroup, setSkillGroup] = useState("All");
  const [activeSkill, setActiveSkill] = useState(-1);
  const [showScene, setShowScene] = useState(false);
  const [mailReady, setMailReady] = useState(false);
  const mascot = useRef<HTMLButtonElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const skills = useRef<HTMLElement>(null);
  const entered = phase === "entered";
  const projects: Project[] = portfolio.projects.items;
  const years = portfolio.timeline.entries;

  useEffect(() => { setLight(document.documentElement.dataset.theme === "light"); window.scrollTo(0, 0); }, []);
  useLayoutEffect(() => {
    if (entered) mascot.current?.removeAttribute("style");
  }, [entered]);
  useEffect(() => {
    const old = document.body.style.overflow;
    if (!entered) document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = old; };
  }, [entered]);
  useEffect(() => {
    if (!entered || !page.current) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      if (reduce) return;
      gsap.fromTo(".hero-reveal", { autoAlpha: 0, y: 38 }, { autoAlpha: 1, y: 0, stagger: 0.1, duration: 0.9, ease: "power3.out", delay: 0.05 });
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach(el => {
        gsap.fromTo(el, { autoAlpha: 0, y: 34 }, { autoAlpha: 1, y: 0, duration: 0.85, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 91%", once: true } });
      });
    }, page);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) setActiveSection(entry.target.id);
    }, { rootMargin: "-20% 0px -55% 0px" });
    for (const [id] of navigation) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    const skillsObserver = new IntersectionObserver(entries => {
      if (entries[0]?.isIntersecting && !reduce) setShowScene(true);
      else setShowScene(false);
    }, { rootMargin: "100px" });
    if (skills.current) skillsObserver.observe(skills.current);
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => { ctx.revert(); observer.disconnect(); skillsObserver.disconnect(); cancelAnimationFrame(frame); };
  }, [entered]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") { setMenuOpen(false); setChatOpen(false); } };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    const root = page.current;
    if (!entered || !root || !matchMedia("(pointer: fine)").matches) return;
    let frame = 0;
    const pointer = (event: PointerEvent) => {
      if (frame) return;
      const card = event.target instanceof Element ? event.target.closest<HTMLElement>(".glass-card") : null;
      if (!card) return;
      frame = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", String(event.clientX - rect.left) + "px");
        card.style.setProperty("--my", String(event.clientY - rect.top) + "px");
        frame = 0;
      });
    };
    root.addEventListener("pointermove", pointer, { passive: true });
    return () => { root.removeEventListener("pointermove", pointer); cancelAnimationFrame(frame); };
  }, [entered]);

  const toggleTheme = () => {
    const next = !light;
    setLight(next);
    document.documentElement.dataset.theme = next ? "light" : "dark";
    try { localStorage.setItem("gv-theme", next ? "light" : "dark"); } catch {}
  };
  const enter = () => {
    if (phase !== "intro" || !mascot.current) return;
    setPhase("entering");
    const complete = () => {
      setPhase("entered");
      requestAnimationFrame(() => {
        document.body.style.overflow = "";
        document.getElementById("main-content")?.focus({ preventScroll: true });
        ScrollTrigger.refresh();
      });
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { complete(); return; }
    const width = window.innerWidth;
    const height = window.innerHeight;
    const inset = width < 700 ? 18 : 28;
    const rect = mascot.current.getBoundingClientRect();
    const dx = document.documentElement.clientWidth - inset - 38 - (rect.left + rect.width / 2);
    const dy = height - inset - 38 - (rect.top + rect.height / 2);
    gsap.to(intro.current, { autoAlpha: 0, duration: 0.35, ease: "power2.out" });
    gsap.to(mascot.current, {
      keyframes: [
        { x: dx * 0.67, y: dy * 0.2, scale: 0.75, rotate: -9, duration: 0.48 },
        { x: dx, y: dy, scale: 76 / rect.width, rotate: 0, duration: 0.7 },
      ],
      ease: "power3.inOut",
      onComplete: complete,
    });
  };
  const openProject = (slug: string, entryId?: string) => {
    const project = projects.find(p => p.slug === slug);
    if (project) setActiveProject({ project, entryId });
  };
  const compose = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!name || !email || !message) return;
    const body = "Hi Vamshi,\n\n" + message + "\n\nFrom: " + name + "\nReply to: " + email;
    window.location.href = "mailto:" + portfolio.profile.email + "?subject=" + encodeURIComponent("Portfolio enquiry from " + name) + "&body=" + encodeURIComponent(body);
    setMailReady(true);
  };
  const visibleSkills = skillGroup === "All" ? portfolio.skills.items : skillGroups[skillGroup];

  return (
    <>
      <button className="theme-toggle" role="switch" aria-checked={light} aria-label="Light theme" onClick={toggleTheme}>
        <span className={!light ? "selected" : ""}><Moon size={15} /><span>Dark</span></span><span className={light ? "selected" : ""}><Sun size={15} /><span>Light</span></span>
      </button>

      {!entered && <div ref={intro} className="intro-screen"><div className="intro-greeting"><span className="intro-eyebrow">YOUR PERSONAL PORTFOLIO GUIDE</span><h2>Hey. Good to meet you.</h2></div><div className="intro-invitation"><p>I know the work.<br />Let me show you around.</p><span>Click me to enter</span><div className="intro-pulse" aria-hidden="true" /></div></div>}

      <button ref={mascot} className={"mascot-button " + (entered ? "is-docked" : "is-centered") + (phase === "entering" ? " is-travelling" : "")} onClick={entered ? () => setChatOpen(open => !open) : enter} disabled={phase === "entering"} aria-label={entered ? (chatOpen ? "Close portfolio assistant" : "Ask Vamshi's portfolio assistant") : "Click the AI mascot to enter Gowni Vamshi's portfolio"} aria-expanded={entered ? chatOpen : undefined} aria-controls={entered && chatOpen ? "portfolio-chat" : undefined}>
        <span className="mascot-image"><Image src="/assets/ai-dark.png" alt="" width={420} height={420} sizes="(max-width: 700px) 230px, 280px" priority className="theme-dark-asset" /><Image src="/assets/ai-light.png" alt="" width={420} height={420} sizes="(max-width: 700px) 230px, 280px" priority className="theme-light-asset" /></span>
        {entered && <span className="mascot-label">Ask my AI</span>}
      </button>
      {entered && <ChatPanel open={chatOpen} onClose={() => { setChatOpen(false); mascot.current?.focus(); }} />}

      <div ref={page} className={"portfolio-shell" + (entered ? " is-entered" : "")} inert={!entered} aria-hidden={!entered}>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <header className="site-header"><a href="#home" className="wordmark" aria-label="Gowni Vamshi home"><span className="brand-symbol">v</span><span>Gowni Vamshi<span className="brand-period">.</span></span></a><nav className={menuOpen ? "is-open" : ""} aria-label="Primary navigation">{navigation.map(([id, label]) => <a key={id} href={"#" + id} className={activeSection === id ? "active" : ""} aria-current={activeSection === id ? "location" : undefined} onClick={() => setMenuOpen(false)}>{label}</a>)}</nav><button className="menu-toggle icon-button" onClick={() => setMenuOpen(open => !open)} aria-expanded={menuOpen} aria-label={menuOpen ? "Close navigation" : "Open navigation"}>{menuOpen ? <X /> : <Menu />}</button></header>

        <main id="main-content" tabIndex={-1}>
          <section className="hero-section section-wrap" id="home">
            <div className="hero-top hero-reveal"><span className="eyebrow">FULL-STACK & AI SYSTEMS ENGINEER</span><span className="hero-availability">Open to opportunities</span></div>
            <div className="hero-main"><div><h1 className="hero-reveal">Gowni<br /><span>Vamshi</span><i>.</i></h1><div className="hero-name-rule hero-reveal" /></div><div className="hero-aside"><p className="hero-statement hero-reveal">Secure backends.<br />Reliable AI.<br /><span>A human behind both.</span></p><p className="hero-description hero-reveal">{portfolio.hero.intro}</p><div className="hero-actions hero-reveal"><a className="button button-primary" href="#projects">Explore my work</a><a className="button button-text" href="#contact">Let&apos;s talk</a></div></div></div>
            <div className="hero-bottom hero-reveal"><div><span className="micro-label">BASED IN</span><span>Bengaluru, India</span></div><div><span className="micro-label">CURRENTLY</span><span>IIIT Manipur · IIT Madras</span></div><a className="scroll-cue" href="#entrance-start"><span>There&apos;s more to the story</span><span className="scroll-track"><i /></span></a></div>
          </section>

          <div id="entrance-start" className="entrance-anchor" /><Entrance darkVideo={media.dark} lightVideo={media.light} darkPoster={media.darkPoster} lightPoster={media.lightPoster} light={light} entered={entered} />

          <section id="about" className="about-section section-wrap section-space">
            <div className="section-label" data-reveal><span className="label-line" />ABOUT THE PERSON</div>
            <div className="about-grid"><div className="portrait-column" data-reveal><div className="portrait-frame"><Image src="/assets/portrait.png" alt="Portrait of Gowni Vamshi" width={1086} height={1448} sizes="(max-width: 700px) 90vw, 36vw" /><div className="portrait-caption"><span>GOWNI VAMSHI</span><span>ENGINEER. RESEARCHER. BUILDER.</span></div></div><span className="portrait-footnote">Curiosity is where it starts. Craft is what stays.</span></div><div className="about-copy"><h2 data-reveal>Built on curiosity.<br /><em>Backed by rigor.</em></h2><p className="body-large" data-reveal>{portfolio.about.bio}</p><div className="now-note glass-card" data-reveal><span className="eyebrow">RIGHT NOW</span><p>{portfolio.about.current_status}</p></div><div className="social-links" data-reveal><a href={portfolio.profile.github} target="_blank" rel="noreferrer"><Github size={18} />GitHub</a><a href={portfolio.profile.linkedin} target="_blank" rel="noreferrer"><Linkedin size={18} />LinkedIn</a><a href="#contact"><Mail size={18} />Get in touch</a></div></div></div>
          </section>

          <section id="timeline" className="timeline-section section-wrap section-space"><div className="section-heading" data-reveal><div><div className="section-label"><span className="label-line" />THE JOURNEY</div><h2>Where I&apos;ve been.<br /><em>What I&apos;m building on.</em></h2></div><p>Education, research, and the steps<br />that shaped how I think.</p></div><div className="timeline">{years.map(entry => <article className={"timeline-entry" + (entry.id === "permuted-codes-research" ? " research-entry" : "")} key={entry.id} data-reveal><div className="timeline-date"><span>{entry.period}</span><span className="timeline-type">{entry.type}</span></div><div className="timeline-body"><h3>{entry.title}</h3><p className="timeline-organization">{entry.organization}{"location" in entry ? " · " + entry.location : ""}</p>{"advisor" in entry && <p className="advisor">Advisor: {entry.advisor}</p>}{"description" in entry && <p>{entry.description}</p>}{"highlights" in entry && <ul>{entry.highlights?.map(item => <li key={item}>{item}</li>)}</ul>}</div></article>)}</div></section>

          <section id="skills" ref={skills} className="skills-section section-wrap section-space"><div className="section-heading" data-reveal><div><div className="section-label"><span className="label-line" />THE TOOLKIT</div><h2>Different tools.<br /><em>Connected thinking.</em></h2></div><p>From the first interface<br />to the system underneath.</p></div><div className="skills-layout"><div className="skills-content"><div className="skill-filters" aria-label="Filter skills">{["All", ...Object.keys(skillGroups)].map(group => <button key={group} onClick={() => setSkillGroup(group)} aria-pressed={skillGroup === group} className={skillGroup === group ? "active" : ""}>{group}</button>)}</div><div className="skill-chips">{visibleSkills.map(skill => <button key={skill} className="skill-chip glass-card" onMouseEnter={() => setActiveSkill(portfolio.skills.items.indexOf(skill))} onMouseLeave={() => setActiveSkill(-1)} onFocus={() => setActiveSkill(portfolio.skills.items.indexOf(skill))} onBlur={() => setActiveSkill(-1)}><span className="skill-mini-mark" aria-hidden="true" />{skill}</button>)}</div><p className="skills-note">30 tools across languages, web, backend, AI, and DevOps.</p></div><div className="skills-visual" aria-hidden="true">{showScene ? <SkillsScene light={light} active={activeSkill} /> : <div className="skills-orb-placeholder" />}<span className="skills-visual-label">{activeSkill >= 0 ? portfolio.skills.items[activeSkill] : "ONE CONNECTED TOOLKIT"}</span></div></div></section>

          <section id="projects" className="projects-section section-wrap section-space"><div className="section-heading" data-reveal><div><div className="section-label"><span className="label-line" />SELECTED WORK</div><h2>Ideas, made real.<br /><em>Details, thought through.</em></h2></div><p>Six builds. Different problems.<br />The same care beneath the surface.</p></div><div className="project-grid">{projects.map(project => <article className="project-card" key={project.slug} data-reveal><button className="project-art-button" onClick={() => openProject(project.slug)} aria-label={"Read the " + project.name + " build log"}><ProjectArtwork slug={project.slug} />{project.featured && <span className="featured-label">FEATURED BUILD</span>}</button><div className="project-card-body"><span className="project-period">{project.period} · {project.role}</span><h3><button onClick={() => openProject(project.slug)}>{project.name}</button></h3><p>{project.summary}</p><div className="tag-list">{project.stack.map(tag => <span key={tag}>{tag}</span>)}</div><div className="project-links"><button onClick={() => openProject(project.slug)}>Read build log <Plus size={16} /></button><div>{project.links.live && <a href={project.links.live} target="_blank" rel="noreferrer">Live</a>}<a href={project.links.code} target="_blank" rel="noreferrer" aria-label={"View " + project.name + " source code"}><Github size={17} />Code</a></div></div></div></article>)}</div></section>

          <section id="breakpoints" className="breakpoints-section section-wrap section-space"><div className="breakpoints-heading" data-reveal><div className="section-label"><span className="label-line" />BREAKPOINTS</div><h2>Where it broke.<br /><em>What I changed.</em></h2><p>{portfolio.breakpoints.intro}</p><span className="breakpoints-caption">THE THINKING IS PART OF THE WORK.</span></div><div className="breakpoint-list">{portfolio.breakpoints.items.map((item, i) => <details key={item.build_log_entry_id} className="breakpoint" open={i === 0 ? true : undefined} data-reveal><summary><span className="breakpoint-meta">{projects.find(p => p.slug === item.project_slug)?.name} · {item.period}</span><span className="breakpoint-title">{item.title}</span><Plus className="details-plus" size={21} /><Minus className="details-minus" size={21} /></summary><div className="breakpoint-content"><span className="eyebrow">THE CHALLENGE</span><p>{item.challenge}</p><span className="eyebrow solution-label">THE CHANGE</span><p>{item.solution}</p><div className="breakpoint-footer"><div className="tag-list">{item.tags.map(tag => <span key={tag}>{tag}</span>)}</div><button onClick={() => openProject(item.project_slug, item.build_log_entry_id)}>Full build log <Plus size={15} /></button></div></div></details>)}</div></section>

          <section id="contact" className="contact-section section-wrap section-space"><div className="contact-copy" data-reveal><div className="section-label"><span className="label-line" />THE NEXT CONVERSATION</div><h2>Let&apos;s build<br /><em>something good.</em></h2><p>{portfolio.contact.description}</p><a className="contact-email" href={"mailto:" + portfolio.profile.email}>{portfolio.profile.email}</a><div className="social-links"><a href={portfolio.profile.github} target="_blank" rel="noreferrer"><Github size={18} />GitHub</a><a href={portfolio.profile.linkedin} target="_blank" rel="noreferrer"><Linkedin size={18} />LinkedIn</a></div></div><form className="contact-form glass-card" onSubmit={compose} data-reveal><span className="eyebrow">TELL ME WHAT YOU HAVE IN MIND</span><label>Your name<input required name="name" placeholder="How should I call you?" autoComplete="name" maxLength={100} /></label><label>Email address<input required type="email" name="email" placeholder="you@example.com" autoComplete="email" maxLength={200} /></label><label>What are you building?<textarea required name="message" placeholder="A project, an opportunity, or a good question…" rows={4} maxLength={5000} /></label><button className="button button-primary" type="submit"><Mail size={17} />Let&apos;s start a conversation</button><p className="form-note" role="status">{mailReady ? "Your email app should open with your message ready. You can also email me directly." : "Opens your email app with a draft ready for you to send."}</p></form></section>
        </main>
        <footer className="site-footer section-wrap"><a className="footer-name" href="#home">Gowni Vamshi<span>.</span></a><span>{portfolio.footer.copyright}</span><a href="#home">Back to the beginning</a></footer>
      </div>
      {activeProject && <ProjectDialog key={activeProject.project.slug} {...activeProject} onClose={() => setActiveProject(null)} />}
    </>
  );
}
