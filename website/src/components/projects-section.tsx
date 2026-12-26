"use client";

import dynamic from "next/dynamic";
import { MouseEvent, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Code2,
  Cuboid,
  Fingerprint,
  Github,
  Mic,
  Plus,
  Radar,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";

const ProjectStageScene = dynamic(() => import("./project-stage-scene"), {
  ssr: false,
  loading: () => <div className="skills-orb-placeholder" />,
});

export type ProjectLogEntry = {
  id: string;
  date: string;
  title: string;
  tags: string[];
  paragraphs: string[];
  code_blocks?: { language: string; code: string }[];
  closing_paragraphs?: string[];
};

export type ProjectItem = {
  slug: string;
  name: string;
  period: string;
  role: string;
  featured: boolean;
  summary: string;
  stack: string[];
  links: { code: string; live?: string; source_build_log: string };
  build_log: ProjectLogEntry[];
};

const ART_LABELS: Record<string, string[]> = {
  "agentic-rag": ["RETRIEVE", "REASON", "RESPOND"],
  "secure-digital-evidence": ["EVIDENCE", "INTEGRITY", "TRUST"],
  "job-radar": ["DISCOVER", "MATCH", "TAILOR"],
  jarvis: ["LISTEN", "THINK", "SPEAK"],
  "seizure-detection": ["SIGNAL", "MODEL", "PREDICT"],
  "biosecure-access": ["FACE", "VOICE", "VERIFY"],
};

const DOMAIN_LABELS: Record<string, string> = {
  "agentic-rag": "AGENTIC AI",
  "secure-digital-evidence": "FORENSIC SECURITY",
  "job-radar": "AUTOMATION",
  jarvis: "LOCAL VOICE AI",
  "seizure-detection": "BIOSIGNAL ML",
  "biosecure-access": "BIOMETRICS",
};

const ART_ICONS = {
  "agentic-rag": Workflow,
  "secure-digital-evidence": ShieldCheck,
  "job-radar": Radar,
  jarvis: Mic,
  "seizure-detection": Activity,
  "biosecure-access": Fingerprint,
} as const;

const PROJECT_CATEGORIES = [
  { id: "all", label: "All Builds" },
  { id: "featured", label: "Featured" },
  { id: "ai", label: "AI & ML" },
  { id: "security", label: "Security & Systems" },
] as const;

const AI_SLUGS = new Set(["agentic-rag", "job-radar", "jarvis", "seizure-detection"]);
const SEC_SLUGS = new Set(["secure-digital-evidence", "biosecure-access"]);

function ProjectArtwork({ slug, index }: { slug: string; index: number }) {
  const Icon = ART_ICONS[slug as keyof typeof ART_ICONS] ?? Code2;
  const labels = ART_LABELS[slug] ?? [];
  return (
    <div className={"project-art art-" + slug} aria-hidden="true">
      <div className="art-plane" />
      <div className="art-scan" />
      <div className="art-orbit orbit-one" />
      <div className="art-orbit orbit-two" />
      <span className="art-index">#{String(index + 1).padStart(2, "0")}</span>
      <div className="art-symbol">
        <Icon strokeWidth={1.15} />
      </div>
      <div className="art-labels">
        {labels.map((label, idx) => (
          <span key={label} className="art-step">
            {label}
            {idx < labels.length - 1 && <ArrowRight size={10} className="art-step-arrow" />}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function ProjectsSection({
  projects,
  light,
  onOpenProject,
}: {
  projects: ProjectItem[];
  light: boolean;
  onOpenProject: (slug: string, entryId?: string) => void;
}) {
  const [category, setCategory] = useState<(typeof PROJECT_CATEGORIES)[number]["id"]>("all");
  const [selectedSlug, setSelectedSlug] = useState<string>(projects[0]?.slug ?? "agentic-rag");
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [showStage, setShowStage] = useState(false);
  const section = useRef<HTMLElement>(null);
  const tiltFrame = useRef<number>(0);

  const visible = projects.filter(p => {
    if (category === "featured") return p.featured;
    if (category === "ai") return AI_SLUGS.has(p.slug);
    if (category === "security") return SEC_SLUGS.has(p.slug);
    return true;
  });

  const spotlightSlug = hoveredSlug ?? selectedSlug;
  const spotlightProject = projects.find(p => p.slug === spotlightSlug) ?? projects[0];
  const spotlightIndex = Math.max(0, projects.findIndex(p => p.slug === spotlightProject?.slug));
  const latestLog = spotlightProject?.build_log[0];
  const pipeline = spotlightProject ? (ART_LABELS[spotlightProject.slug] ?? []) : [];

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShowStage(false);
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        setShowStage(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: "140px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => cancelAnimationFrame(tiltFrame.current), []);

  const stepSpotlight = (dir: -1 | 1) => {
    if (projects.length === 0) return;
    const next = (spotlightIndex + dir + projects.length) % projects.length;
    setSelectedSlug(projects[next].slug);
    setHoveredSlug(null);
  };

  const handleCardMove = (e: MouseEvent<HTMLElement>) => {
    if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const ox = e.clientX - rect.left;
    const oy = e.clientY - rect.top;
    const px = ox / rect.width;
    const py = oy / rect.height;
    const rx = (0.5 - py) * 8;
    const ry = (px - 0.5) * 9;
    cancelAnimationFrame(tiltFrame.current);
    tiltFrame.current = requestAnimationFrame(() => {
      card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      card.style.setProperty("--mx", `${ox.toFixed(1)}px`);
      card.style.setProperty("--my", `${oy.toFixed(1)}px`);
    });
  };

  const handleCardLeave = (e: MouseEvent<HTMLElement>) => {
    cancelAnimationFrame(tiltFrame.current);
    const card = e.currentTarget;
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
  };

  return (
    <MotionConfig reducedMotion="user">
      <section id="projects" ref={section} className="projects-section section-wrap section-space">
        <div className="section-heading" data-reveal>
          <div>
            <div className="section-label">
              <span className="label-line" />
              SELECTED WORK
            </div>
            <h2>
              Ideas, made real.
              <br />
              <em>Details, thought through.</em>
            </h2>
          </div>
          <p>
            Six builds. Different problems.
            <br />
            The same care beneath the surface.
          </p>
        </div>

        {/* Widescreen 3D Holo-Theatre */}
        {spotlightProject && (
          <div className="projects-theatre glass-card" data-slug={spotlightProject.slug} data-reveal>
            <div className="projects-theatre-main">
              <div className="projects-theatre-copy">
                <span className="projects-watermark" aria-hidden="true">
                  {String(spotlightIndex + 1).padStart(2, "0")}
                </span>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={spotlightProject.slug}
                    className="projects-theatre-inner"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="projects-theatre-kicker">
                      <span className="projects-domain-badge">
                        {DOMAIN_LABELS[spotlightProject.slug] ?? spotlightProject.role}
                      </span>
                      <span className="projects-period-text">{spotlightProject.period}</span>
                    </div>

                    <h3>{spotlightProject.name}</h3>
                    <p className="projects-spotlight-summary">{spotlightProject.summary}</p>

                    {pipeline.length > 0 && (
                      <div className="projects-pipeline" aria-label="Architecture pipeline">
                        {pipeline.map((step, sIdx) => (
                          <span key={step} className="projects-pipeline-node">
                            <span>{step}</span>
                            {sIdx < pipeline.length - 1 && <ArrowRight size={12} aria-hidden="true" />}
                          </span>
                        ))}
                      </div>
                    )}

                    {latestLog && (
                      <button
                        type="button"
                        className="projects-log-preview"
                        onClick={() => onOpenProject(spotlightProject.slug, latestLog.id)}
                      >
                        <div>
                          <span className="projects-log-kicker">LATEST BUILD LOG</span>
                          <strong>{latestLog.title}</strong>
                        </div>
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </button>
                    )}

                    <div className="tag-list">
                      {spotlightProject.stack.map(tag => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>

                    <div className="projects-spotlight-actions">
                      <button
                        type="button"
                        className="button button-primary"
                        onClick={() => onOpenProject(spotlightProject.slug)}
                      >
                        <Plus size={16} />
                        Read build log
                      </button>
                      {spotlightProject.links.live && (
                        <a
                          className="button button-text"
                          href={spotlightProject.links.live}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Live demo
                          <ArrowUpRight size={15} />
                        </a>
                      )}
                      <a
                        className="button button-text"
                        href={spotlightProject.links.code}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Github size={16} />
                        Code
                      </a>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="projects-theatre-stage">
                <div className="projects-stage-hud">
                  <span className="skills-stage-badge">
                    <span className="timeline-live-dot" aria-hidden="true" />
                    3D HOLOGRAM
                  </span>
                  <div className="projects-stage-controls">
                    <span className="projects-stage-hint">Drag to spin</span>
                    <div className="skills-stepper" aria-label="Cycle 3D project spotlight">
                      <button type="button" onClick={() => stepSpotlight(-1)} aria-label="Previous project">
                        <ChevronLeft size={15} />
                      </button>
                      <button type="button" onClick={() => stepSpotlight(1)} aria-label="Next project">
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="projects-stage-viewport">
                  <div className="projects-stage-reticle" aria-hidden="true" />
                  {showStage ? (
                    <ProjectStageScene slug={spotlightProject.slug} light={light} />
                  ) : (
                    <div className="skills-orb-placeholder" />
                  )}
                </div>
              </div>
            </div>

            {/* 6-Project Command Dock */}
            <div className="projects-dock" role="tablist" aria-label="Switch active project in 3D Holo-Theatre">
              {projects.map((p, idx) => {
                const active = p.slug === spotlightProject.slug;
                const Icon = ART_ICONS[p.slug as keyof typeof ART_ICONS] ?? Code2;
                return (
                  <button
                    key={p.slug}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={"projects-dock-btn" + (active ? " is-active" : "")}
                    onMouseEnter={() => setHoveredSlug(p.slug)}
                    onMouseLeave={() => setHoveredSlug(null)}
                    onClick={() => {
                      setSelectedSlug(p.slug);
                      setHoveredSlug(null);
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="projects-dock-glow"
                        className="projects-dock-glow"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                    <span className="dock-idx">{String(idx + 1).padStart(2, "0")}</span>
                    <Icon size={15} className="dock-icon" aria-hidden="true" />
                    <span className="dock-name">{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="projects-toolbar">
          <div className="projects-filters" role="tablist" aria-label="Filter projects by domain">
            {PROJECT_CATEGORIES.map(tab => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={active ? "is-active" : ""}
                  onClick={() => setCategory(tab.id)}
                >
                  {active && (
                    <motion.span
                      layoutId="projects-tab-pill"
                      className="projects-tab-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    />
                  )}
                  {tab.id === "featured" && <Sparkles size={13} aria-hidden="true" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
          <span className="projects-count-label">
            {String(visible.length).padStart(2, "0")} OF {String(projects.length).padStart(2, "0")} BUILDS
          </span>
        </div>

        {/* 3D Depth Bento Grid */}
        <motion.div
          key={category}
          className="project-grid"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          {visible.map(project => {
            const globalIdx = Math.max(0, projects.findIndex(p => p.slug === project.slug));
            const isSpotlight = project.slug === spotlightProject?.slug;
            return (
              <article
                className={
                  "project-card project-card-3d" +
                  (isSpotlight ? " is-spotlight" : "") +
                  (project.featured && category === "all" ? " is-featured-card" : "")
                }
                data-slug={project.slug}
                key={project.slug}
                onMouseMove={handleCardMove}
                onMouseLeave={handleCardLeave}
              >
                <button
                  type="button"
                  className="project-art-button"
                  onClick={() => onOpenProject(project.slug)}
                  aria-label={"Read the " + project.name + " build log"}
                >
                  <ProjectArtwork slug={project.slug} index={globalIdx} />
                  {project.featured && <span className="featured-label">FEATURED BUILD</span>}
                </button>
                <div className="project-card-body">
                  <span className="project-period">
                    {project.period} · {project.role}
                  </span>
                  <h3>
                    <button type="button" onClick={() => onOpenProject(project.slug)}>
                      {project.name}
                    </button>
                  </h3>
                  <p>{project.summary}</p>
                  <div className="tag-list">
                    {project.stack.map(tag => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                  <div className="project-links">
                    <button type="button" onClick={() => onOpenProject(project.slug)}>
                      Read build log <Plus size={16} />
                    </button>
                    <div>
                      <button
                        type="button"
                        className="project-3d-focus-btn"
                        onClick={() => {
                          setSelectedSlug(project.slug);
                          setHoveredSlug(null);
                          document.getElementById("projects")?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }}
                        aria-label={"Load " + project.name + " into 3D Holo-Theatre"}
                      >
                        <Cuboid size={14} />
                        Load 3D
                      </button>
                      {project.links.live && (
                        <a href={project.links.live} target="_blank" rel="noreferrer">
                          Live
                        </a>
                      )}
                      <a
                        href={project.links.code}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={"View " + project.name + " source code"}
                      >
                        <Github size={17} />
                        Code
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </motion.div>
      </section>
    </MotionConfig>
  );
}

