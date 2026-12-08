"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Play, Pause } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const blobCache = new Map<string, string>();

const NAME_PARTS: { text: string; muted?: boolean; accent?: boolean }[] = [
  { text: "Gowni" },
  { text: " " },
  { text: "Vamshi", muted: true },
  { text: ".", accent: true },
];

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default function Entrance({ darkVideo, lightVideo, darkPoster, lightPoster, light, entered, heroIntro }: { darkVideo: string | null; lightVideo: string | null; darkPoster?: string | null; lightPoster?: string | null; light: boolean; entered: boolean; heroIntro: string }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const trigger = useRef<ScrollTrigger>(null);
  const progressBar = useRef<HTMLDivElement>(null);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [playing, setPlaying] = useState(false);
  const source = light ? lightVideo : darkVideo;
  const otherSource = light ? darkVideo : lightVideo;
  const poster = light ? lightPoster : darkPoster;

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useLayoutEffect(() => {
    if (source && blobCache.has(source)) {
      setResolvedSrc(blobCache.get(source) ?? null);
    } else {
      setResolvedSrc(null);
    }
  }, [source]);

  useEffect(() => {
    setReady(false);
    setFailed(false);
    setPlaying(false);
    if (!source) { setResolvedSrc(null); return; }
    const cached = blobCache.get(source);
    if (cached) { setResolvedSrc(cached); return; }

    let cancelled = false;
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const bail = window.setTimeout(() => {
      if (!cancelled) { ctrl?.abort(); setResolvedSrc(source); }
    }, 12000);

    fetch(source, { signal: ctrl?.signal })
      .then(async res => {
        if (!res.ok) throw new Error("Video fetch failed");
        return await res.blob();
      })
      .then(blob => {
        window.clearTimeout(bail);
        const url = URL.createObjectURL(blob);
        blobCache.set(source, url);
        if (!cancelled) setResolvedSrc(url);
      })
      .catch(() => {
        window.clearTimeout(bail);
        if (!cancelled) setResolvedSrc(source);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(bail);
      ctrl?.abort();
    };
  }, [source]);

  useEffect(() => {
    if (!entered || !otherSource || blobCache.has(otherSource)) return;
    let cancelled = false;
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = window.setTimeout(() => {
      fetch(otherSource, { signal: ctrl?.signal })
        .then(async res => (res.ok ? await res.blob() : null))
        .then(blob => {
          if (blob && !cancelled && !blobCache.has(otherSource)) {
            blobCache.set(otherSource, URL.createObjectURL(blob));
          }
        })
        .catch(() => {});
    }, 2000);
    return () => { cancelled = true; window.clearTimeout(timer); ctrl?.abort(); };
  }, [entered, otherSource]);

  useEffect(() => {
    const el = video.current;
    if (el && resolvedSrc && el.readyState >= 2) setReady(true);
  }, [resolvedSrc]);

  useEffect(() => {
    if (!entered || reduced || !section.current || !stage.current) return;
    let targetTime = 0;
    let smoothTime = 0;
    let frame = 0;
    let lastFrame = 0;
    const el = video.current;
    const canScrub = !!resolvedSrc && ready && !failed && el && Number.isFinite(el.duration);
    const tick = (now: number) => {
      const delta = lastFrame ? Math.min(now - lastFrame, 50) : 16;
      lastFrame = now;
      smoothTime += (targetTime - smoothTime) * (1 - Math.exp(-delta / 65));
      if (el && !el.seeking && Math.abs(el.currentTime - smoothTime) > 0.008) el.currentTime = smoothTime;
      if (el && (Math.abs(smoothTime - targetTime) > 0.004 || Math.abs(el.currentTime - targetTime) > 0.02 || el.seeking)) frame = requestAnimationFrame(tick);
      else { frame = 0; lastFrame = 0; }
    };
    const update = (self: ScrollTrigger) => {
      const p = self.progress;
      const slide = smoothstep(0.02, 0.28, p);
      const introFade = 1 - smoothstep(0.03, 0.18, p);
      const storyFade = smoothstep(0.3, 0.44, p) * (1 - smoothstep(0.84, 0.96, p));
      const nameFade = 1 - smoothstep(0.86, 0.98, p);
      const cueFade = 1 - smoothstep(0.35, 0.65, p);
      if (progressBar.current) progressBar.current.style.transform = "scaleX(" + p + ")";
      const st = stage.current;
      if (st) {
        st.style.setProperty("--scene-progress", String(p));
        st.style.setProperty("--name-slide", String(slide));
        st.style.setProperty("--intro-opacity", String(introFade));
        st.style.setProperty("--story-opacity", String(storyFade));
        st.style.setProperty("--name-opacity", String(nameFade));
        st.style.setProperty("--cue-opacity", String(cueFade));
        st.dataset.phase = introFade >= 0.4 ? "intro" : storyFade >= 0.2 ? "story" : "exit";
      }
      if (canScrub && el) {
        targetTime = p * Math.max(0, el.duration - 0.06);
        if (!frame) frame = requestAnimationFrame(tick);
      }
    };
    const ctx = gsap.context(() => {
      trigger.current = ScrollTrigger.create({
        trigger: section.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: update,
      });
    }, section);
    if (trigger.current) {
      const p0 = trigger.current.progress;
      if (canScrub && el) {
        smoothTime = p0 * Math.max(0, el.duration - 0.06);
        targetTime = smoothTime;
        if (!el.seeking && Math.abs(el.currentTime - smoothTime) > 0.01) el.currentTime = smoothTime;
      }
      update(trigger.current);
    }
    ScrollTrigger.refresh();
    return () => { cancelAnimationFrame(frame); ctx.revert(); trigger.current = null; };
  }, [entered, ready, reduced, resolvedSrc, failed]);

  const togglePlayback = async () => {
    const el = video.current;
    if (!el) return;
    if (playing) { el.pause(); setPlaying(false); }
    else {
      try { await el.play(); setPlaying(true); } catch { setFailed(true); }
    }
  };
  return (
    <section ref={section} id="home" className={"entrance-section" + (reduced ? " reduced-motion" : "")} aria-label="Gowni Vamshi — Hero and cinematic introduction">
      <div ref={stage} data-phase="intro" className={"entrance-stage" + ((!source || failed) ? " entrance-fallback" : "")}>
        {source && !failed ? (
          <video ref={video} key={source} className="entrance-video" src={resolvedSrc ?? undefined} poster={poster ?? undefined} muted playsInline preload="auto"
            onLoadedData={() => setReady(true)} onCanPlayThrough={() => setReady(true)} onError={() => { if (resolvedSrc) setFailed(true); }} onEnded={() => setPlaying(false)} aria-label="Gowni Vamshi's cinematic character entrance" />
        ) : (
          <div className="door-composition" aria-hidden="true">
            <div className="door-frame"><div className="door-panel door-left"><i /><i /><b /></div><div className="door-panel door-right"><i /><i /><b /></div></div>
            <div className="door-backlight" />
            <Image src={light ? "/assets/character-light.png" : "/assets/character-dark.png"} alt="" width={1024} height={1536} className="entrance-character" sizes="(max-width: 700px) 65vw, 34vw" />
          </div>
        )}
        <div className="entrance-vignette" />
        <div className="hero-stage-shell section-wrap">
          <div className="hero-top hero-reveal"><span className="eyebrow">FULL-STACK &amp; AI SYSTEMS ENGINEER</span><span className="hero-availability">Open to opportunities</span></div>

          <div className="hero-stage-center">
            <div className="hero-name-track hero-reveal">
              <h1 className="hero-title-slide" aria-label="Gowni Vamshi.">
                {NAME_PARTS.map((part, pIdx) => (
                  <span key={pIdx} className={part.muted ? "hero-name-second" : part.accent ? "hero-name-dot" : undefined} aria-hidden="true">
                    {Array.from(part.text).map((ch, cIdx) =>
                      ch === " " ? (
                        <span key={cIdx} className="hero-letter-space">&nbsp;</span>
                      ) : (
                        <span key={cIdx} className="hero-letter" data-char={ch}>{ch}</span>
                      ),
                    )}
                  </span>
                ))}
                <span className="hero-name-rule" aria-hidden="true" />
              </h1>
            </div>

            <div className="hero-copy-stage">
              <div className="hero-beat hero-beat-intro">
                <p className="hero-statement hero-reveal">Secure backends. Reliable AI.<br /><span>A human behind both.</span></p>
                <p className="hero-description hero-reveal">{heroIntro}</p>
                <div className="hero-actions hero-reveal"><a className="button button-primary" href="#projects">Explore my work</a><a className="button button-text" href="#contact">Let&apos;s talk</a></div>
              </div>

              <div className="hero-beat hero-beat-story">
                <span className="eyebrow">MEET THE BUILDER</span>
                <h2 className="hero-story-heading">Good systems.<br /><em>Human intent.</em></h2>
                <p className="hero-story-sub">Resilient backends, grounded AI workflows, and interfaces engineered to hold up under pressure.</p>
                <div className="hero-actions"><a className="button button-primary" href="#projects">Explore my work</a><a className="button button-text" href="#about">About me</a></div>
              </div>
            </div>
          </div>

          <div className="hero-bottom hero-reveal">
            <div><span className="micro-label">BASED IN</span><span>Bengaluru, India</span></div>
            <a className="scroll-cue" href="#about"><span>{reduced ? "Explore the story" : "Scroll to open the door"}</span><span className="scroll-track"><i /></span></a>
            <div className="hero-bottom-right"><span className="micro-label">CURRENTLY</span><span>IIIT Manipur · IIT Madras</span></div>
          </div>
        </div>
        {reduced && source && !failed && <button className="video-play" onClick={togglePlayback} aria-label={playing ? "Pause entrance video" : "Play entrance video"}>{playing ? <Pause size={18} /> : <Play size={18} />}{playing ? "Pause film" : "Play film"}</button>}
        {!reduced && <div className="scene-progress" aria-hidden="true"><div ref={progressBar} /></div>}
      </div>
    </section>
  );
}
