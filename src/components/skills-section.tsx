"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { BrainCircuit, ChevronLeft, ChevronRight, Code2, Container, Layout, Pin, RotateCcw, Server, Sparkles } from "lucide-react";

const SkillsScene = dynamic(() => import("./skills-scene"), {
  ssr: false,
  loading: () => <div className="skills-orb-placeholder" />,
});

const SKILL_GROUPS: {
  name: string;
  tagline: string;
  Icon: typeof Code2;
  items: string[];
}[] = [
  {
    name: "Languages",
    tagline: "Core systems & scripting",
    Icon: Code2,
    items: ["Python", "JavaScript", "C++"],
  },
  {
    name: "Frontend",
    tagline: "Reactive UI & motion",
    Icon: Layout,
    items: ["React", "Tailwind CSS", "Vite"],
  },
  {
    name: "Backend",
    tagline: "APIs, auth & persistence",
    Icon: Server,
    items: ["Node.js", "Express", "FastAPI", "MongoDB", "Supabase / PostgreSQL", "REST APIs", "Microservices", "WebSockets", "JWT", "2FA", "RBAC / ABAC"],
  },
  {
    name: "AI & ML",
    tagline: "Agents, retrieval & models",
    Icon: BrainCircuit,
    items: ["Gemini API", "RAG", "LangGraph", "Qdrant", "Prompt engineering", "TensorFlow", "Keras"],
  },
  {
    name: "DevOps",
    tagline: "Containers, CI & caching",
    Icon: Container,
    items: ["Docker", "Nginx", "Redis", "Git", "GitHub Actions", "n8n"],
  },
];

export default function SkillsSection({ items, light }: { items: string[]; light: boolean }) {
  const [skillGroup, setSkillGroup] = useState("All");
  const [hoveredSkill, setHoveredSkill] = useState(-1);
  const [pinnedSkill, setPinnedSkill] = useState(-1);
  const [showScene, setShowScene] = useState(false);
  const section = useRef<HTMLElement>(null);

  const indexMap = useMemo(() => new Map(items.map((name, idx) => [name, idx])), [items]);

  const groupMetaBySkill = useMemo(() => {
    const map = new Map<string, (typeof SKILL_GROUPS)[number]>();
    for (const group of SKILL_GROUPS) {
      for (const skill of group.items) map.set(skill, group);
    }
    return map;
  }, []);

  const selectedGroupObj = SKILL_GROUPS.find(g => g.name === skillGroup);
  const visibleSkills = selectedGroupObj ? selectedGroupObj.items : items;
  const filteredIndices = useMemo(
    () => visibleSkills.map(s => indexMap.get(s) ?? -1).filter(i => i >= 0),
    [indexMap, visibleSkills],
  );

  const activeSkill = hoveredSkill >= 0 ? hoveredSkill : pinnedSkill;
  const activeName = activeSkill >= 0 ? items[activeSkill] : null;
  const activeGroup = activeName ? groupMetaBySkill.get(activeName) : selectedGroupObj;
  const hudQuickLinks = useMemo(() => {
    if (activeName && activeGroup) return activeGroup.items.filter(s => s !== activeName).slice(0, 3);
    if (selectedGroupObj) return selectedGroupObj.items.slice(0, 3);
    return ["React", "LangGraph", "Docker"].filter(s => indexMap.has(s));
  }, [activeGroup, activeName, indexMap, selectedGroupObj]);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShowScene(false);
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        setShowScene(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: "120px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const togglePin = useCallback((idx: number) => {
    if (idx < 0) return;
    setPinnedSkill(prev => (prev === idx ? -1 : idx));
  }, []);

  const stepNode = (dir: -1 | 1) => {
    const pool = filteredIndices.length > 0 ? filteredIndices : items.map((_, i) => i);
    if (pool.length === 0) return;
    const currentPos = pool.indexOf(pinnedSkill);
    const nextPos = currentPos < 0 ? (dir > 0 ? 0 : pool.length - 1) : (currentPos + dir + pool.length) % pool.length;
    setPinnedSkill(pool[nextPos]);
    setHoveredSkill(-1);
  };

  return (
    <MotionConfig reducedMotion="user">
      <section id="skills" ref={section} className="skills-section section-wrap section-space">
        <div className="section-heading" data-reveal>
          <div>
            <div className="section-label">
              <span className="label-line" />
              THE TOOLKIT
            </div>
            <h2>
              Different tools.
              <br />
              <em>Connected thinking.</em>
            </h2>
          </div>
          <p>
            From the first interface
            <br />
            to the system underneath.
          </p>
        </div>

        <div className="skills-layout">
          <div className="skills-content">
            <div className="skill-filters" role="tablist" aria-label="Filter skills by category">
              <button
                type="button"
                role="tab"
                aria-selected={skillGroup === "All"}
                className={skillGroup === "All" ? "active" : ""}
                onClick={() => setSkillGroup("All")}
              >
                {skillGroup === "All" && (
                  <motion.span
                    layoutId="skills-tab-pill"
                    className="skill-tab-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  />
                )}
                <Sparkles size={14} aria-hidden="true" />
                <span>All</span>
                <span className="skill-tab-count">{items.length}</span>
              </button>

              {SKILL_GROUPS.map(({ name, Icon, items: groupItems }) => {
                const active = skillGroup === name;
                return (
                  <button
                    key={name}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={active ? "active" : ""}
                    onClick={() => setSkillGroup(name)}
                  >
                    {active && (
                      <motion.span
                        layoutId="skills-tab-pill"
                        className="skill-tab-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      />
                    )}
                    <Icon size={14} aria-hidden="true" />
                    <span>{name}</span>
                    <span className="skill-tab-count">{groupItems.length}</span>
                  </button>
                );
              })}
            </div>

            <div className="skills-cluster-bar">
              <span className="skills-cluster-dot" aria-hidden="true" />
              <span>
                {selectedGroupObj
                  ? `${selectedGroupObj.name} — ${selectedGroupObj.tagline}`
                  : "All 30 tools mapped across 5 interconnected engineering clusters"}
              </span>
            </div>

            <motion.div
              key={skillGroup}
              className="skill-chips"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onMouseLeave={() => setHoveredSkill(-1)}
            >
              {visibleSkills.map(skill => {
                const globalIdx = indexMap.get(skill) ?? -1;
                const isActive = globalIdx === activeSkill;
                const isPinned = globalIdx === pinnedSkill;
                return (
                  <button
                    key={skill}
                    type="button"
                    className={
                      "skill-chip" +
                      (isActive ? " is-active" : "") +
                      (isPinned ? " is-pinned" : "")
                    }
                    aria-pressed={isPinned}
                    onMouseEnter={() => setHoveredSkill(globalIdx)}
                    onFocus={() => setHoveredSkill(globalIdx)}
                    onBlur={() => setHoveredSkill(-1)}
                    onClick={() => togglePin(globalIdx)}
                  >
                    <span className="skill-mini-mark" aria-hidden="true" />
                    <span className="skill-chip-name">{skill}</span>
                    <span className="skill-chip-idx">#{String(globalIdx + 1).padStart(2, "0")}</span>
                    {isPinned && <Pin size={11} className="skill-pin-icon" aria-hidden="true" />}
                  </button>
                );
              })}
            </motion.div>

            <p className="skills-note">
              Hover any card or 3D node to aim the core beam. Click a skill to pin it while spinning the sphere.
            </p>
          </div>

          <div className="skills-stage glass-card">
            <div className="skills-stage-top">
              <span className="skills-stage-badge">
                <span className="timeline-live-dot" aria-hidden="true" />
                3D CONSTELLATION
              </span>
              <div className="skills-stage-hints">
                <span>Drag to orbit</span>
                {pinnedSkill >= 0 && (
                  <button
                    type="button"
                    className="skills-reset-btn"
                    onClick={() => setPinnedSkill(-1)}
                    aria-label="Clear pinned skill"
                  >
                    <RotateCcw size={12} aria-hidden="true" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="skills-visual">
              {showScene ? (
                <SkillsScene
                  light={light}
                  items={items}
                  active={activeSkill}
                  filteredIndices={filteredIndices}
                  onHoverNode={setHoveredSkill}
                  onSelectNode={togglePin}
                />
              ) : (
                <div className="skills-orb-placeholder" />
              )}
            </div>

            <div className="skills-hud-footer">
              <div className="skills-hud-main">
                <span className="skills-hud-kicker">
                  {activeName
                    ? `${activeGroup?.name ?? "Tool"} · Node #${String(activeSkill + 1).padStart(2, "0")}${pinnedSkill === activeSkill ? " · Pinned" : ""}`
                    : selectedGroupObj
                      ? `${selectedGroupObj.name} cluster`
                      : "One connected toolkit"}
                </span>
                <strong className="skills-hud-title">
                  {activeName ?? (selectedGroupObj ? `${selectedGroupObj.items.length} active nodes` : "30 interconnected tools")}
                </strong>
                <div className="skills-neighbors">
                  {hudQuickLinks.map(neighbor => {
                    const nIdx = indexMap.get(neighbor) ?? -1;
                    return (
                      <button
                        key={neighbor}
                        type="button"
                        onMouseEnter={() => setHoveredSkill(nIdx)}
                        onMouseLeave={() => setHoveredSkill(-1)}
                        onClick={() => setPinnedSkill(nIdx)}
                      >
                        {neighbor}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="skills-stepper" aria-label="Step through skill nodes">
                <button type="button" onClick={() => stepNode(-1)} aria-label="Previous skill node">
                  <ChevronLeft size={16} />
                </button>
                <button type="button" onClick={() => stepNode(1)} aria-label="Next skill node">
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
