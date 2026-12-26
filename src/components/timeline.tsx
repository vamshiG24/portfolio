"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Award, Briefcase, ChevronDown, FlaskConical, GraduationCap, MapPin, Sparkles } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

export type TimelineEntry = {
  id: string;
  type: string;
  period: string;
  title: string;
  organization: string;
  location?: string;
  advisor?: string;
  source?: string;
  description?: string;
  highlights?: string[];
  cpi?: string;
  score?: string;
};

const TYPE_META: Record<string, { label: string; Icon: typeof GraduationCap }> = {
  research: { label: "Research", Icon: FlaskConical },
  work: { label: "Experience", Icon: Briefcase },
  education: { label: "Education", Icon: GraduationCap },
  milestone: { label: "Milestone", Icon: Award },
};

const FILTER_ORDER = ["all", "research", "work", "education", "milestone"] as const;

export default function Timeline({ entries, entered }: { entries: TimelineEntry[]; entered: boolean }) {
  const [filter, setFilter] = useState<string>("all");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const section = useRef<HTMLElement>(null);
  const beam = useRef<HTMLDivElement>(null);

  const counts = entries.reduce<Record<string, number>>((acc, entry) => {
    acc[entry.type] = (acc[entry.type] ?? 0) + 1;
    return acc;
  }, {});

  const tabs = FILTER_ORDER.filter(key => key === "all" || (counts[key] ?? 0) > 0);
  const visible = filter === "all" ? entries : entries.filter(entry => entry.type === filter);

  const toggleExpanded = (id: string) => {
    setCollapsed(prev => ({ ...prev, [id]: !prev[id] }));
  };

  useLayoutEffect(() => {
    if (!entered || !section.current || !beam.current) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = section.current;
    const beamEl = beam.current;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        beamEl,
        { scaleY: 0.04 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: ".timeline-rail-wrap",
            start: "top 72%",
            end: "bottom 68%",
            scrub: 0.35,
          },
        },
      );

      gsap.utils.toArray<HTMLElement>(".timeline-item").forEach(item => {
        ScrollTrigger.create({
          trigger: item,
          start: "top 74%",
          end: "bottom 26%",
          onEnter: () => {
            item.dataset.lit = "true";
            setActiveId(item.dataset.id ?? null);
          },
          onEnterBack: () => {
            item.dataset.lit = "true";
            setActiveId(item.dataset.id ?? null);
          },
          onLeaveBack: () => {
            delete item.dataset.lit;
          },
        });
      });
    }, el);

    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    const settleTimer = window.setTimeout(() => ScrollTrigger.refresh(), 380);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
      ctx.revert();
    };
  }, [entered, filter, visible.length]);

  useEffect(() => {
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 320);
    return () => window.clearTimeout(t);
  }, [collapsed]);

  return (
    <MotionConfig reducedMotion="user">
      <section id="timeline" ref={section} className="timeline-section section-wrap section-space">
        <div className="section-heading" data-reveal>
          <div>
            <div className="section-label">
              <span className="label-line" />
              THE JOURNEY
            </div>
            <h2>
              Where I&apos;ve been.
              <br />
              <em>What I&apos;m building on.</em>
            </h2>
          </div>
          <p>
            Education, research, and the steps
            <br />
            that shaped how I think.
          </p>
        </div>

        <div className="timeline-toolbar" data-reveal>
          <div className="timeline-filters" role="tablist" aria-label="Filter journey by category">
            {tabs.map(key => {
              const active = filter === key;
              const label = key === "all" ? "All" : (TYPE_META[key]?.label ?? key);
              const count = key === "all" ? entries.length : (counts[key] ?? 0);
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={"timeline-filter-btn" + (active ? " is-active" : "")}
                  onClick={() => setFilter(key)}
                >
                  {active && (
                    <motion.span
                      layoutId="timeline-filter-pill"
                      className="timeline-filter-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="timeline-filter-label">{label}</span>
                  <span className="timeline-filter-count">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="timeline-telemetry" aria-live="polite">
            <span className="timeline-live-dot" aria-hidden="true" />
            <span>
              {String(visible.length).padStart(2, "0")} {visible.length === 1 ? "MILESTONE" : "MILESTONES"} · 2021 — 2027
            </span>
          </div>
        </div>

        <div className="timeline-rail-wrap">
          <div className="timeline-spine" aria-hidden="true">
            <div className="timeline-spine-track" />
            <div ref={beam} className="timeline-beam" />
          </div>

          <div className="timeline-list">
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((entry, idx) => {
                const meta = TYPE_META[entry.type] ?? { label: entry.type, Icon: Sparkles };
                const Icon = meta.Icon;
                const isResearch = entry.id === "permuted-codes-research";
                const hasHighlights = Boolean(entry.highlights && entry.highlights.length > 0);
                const isExpanded = hasHighlights && !collapsed[entry.id];
                const isFocused = activeId === entry.id;

                return (
                  <motion.article
                    key={entry.id}
                    layout
                    data-id={entry.id}
                    initial={{ opacity: 0, y: 28, scale: 0.985 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -16, scale: 0.98 }}
                    viewport={{ once: true, amount: 0.14 }}
                    transition={{
                      duration: 0.55,
                      delay: Math.min(idx * 0.055, 0.28),
                      ease: [0.22, 1, 0.36, 1],
                      layout: { type: "spring", stiffness: 320, damping: 30 },
                    }}
                    className={
                      "timeline-item" +
                      (isResearch ? " is-featured" : "") +
                      (isFocused ? " is-current" : "")
                    }
                  >
                    <div className="timeline-meta-col">
                      <span className="timeline-index" aria-hidden="true">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div className="timeline-period-pill">{entry.period}</div>
                      {entry.location && (
                        <span className="timeline-location">
                          <MapPin size={12} aria-hidden="true" />
                          {entry.location}
                        </span>
                      )}
                    </div>

                    <div className="timeline-node-col" aria-hidden="true">
                      <div className="timeline-node">
                        <span className="timeline-node-ring" />
                        <span className="timeline-node-core">
                          <Icon size={14} strokeWidth={2} />
                        </span>
                      </div>
                    </div>

                    <div className="timeline-entry timeline-card glass-card">
                      <div className="timeline-card-top">
                        <div className="timeline-badges">
                          <span className={"timeline-type-badge type-" + entry.type}>
                            <Icon size={13} aria-hidden="true" />
                            {meta.label}
                          </span>
                          {isResearch && (
                            <span className="timeline-featured-badge">
                              <Sparkles size={11} aria-hidden="true" />
                              Featured Research
                            </span>
                          )}
                          {entry.cpi && <span className="timeline-metric-pill">CPI {entry.cpi}</span>}
                          {entry.score && <span className="timeline-metric-pill">{entry.score}</span>}
                        </div>

                        <span className="timeline-mobile-period">{entry.period}</span>
                      </div>

                      <h3>{entry.title}</h3>
                      <p className="timeline-organization">
                        {entry.organization}
                        {entry.location ? " · " + entry.location : ""}
                      </p>

                      {entry.advisor && (
                        <div className="timeline-advisor-pill">
                          <span className="advisor-dot" aria-hidden="true" />
                          Advisor: {entry.advisor}
                        </div>
                      )}

                      {entry.description && <p className="timeline-desc">{entry.description}</p>}

                      {hasHighlights && (
                        <div className="timeline-highlights-wrap">
                          <button
                            type="button"
                            className={"timeline-expand-btn" + (isExpanded ? " is-open" : "")}
                            onClick={() => toggleExpanded(entry.id)}
                            aria-expanded={isExpanded}
                          >
                            <span>Key contributions ({entry.highlights?.length})</span>
                            <ChevronDown size={15} aria-hidden="true" />
                          </button>

                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.ul
                                className="timeline-highlights"
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                              >
                                {entry.highlights?.map((item, hIdx) => (
                                  <motion.li
                                    key={item}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: hIdx * 0.06, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                                  >
                                    {item}
                                  </motion.li>
                                ))}
                              </motion.ul>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
