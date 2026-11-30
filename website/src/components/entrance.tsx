"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Play, Pause } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

export default function Entrance({ darkVideo, lightVideo, darkPoster, lightPoster, light, entered }: { darkVideo: string | null; lightVideo: string | null; darkPoster?: string | null; lightPoster?: string | null; light: boolean; entered: boolean }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const trigger = useRef<ScrollTrigger>(null);
  const progressBar = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [playing, setPlaying] = useState(false);
  const source = light ? lightVideo : darkVideo;
  const poster = light ? lightPoster : darkPoster;

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => { setReady(false); setFailed(false); setPlaying(false); }, [source]);
  useEffect(() => {
    if (!entered || reduced || !section.current || !stage.current) return;
    let targetTime = 0;
    let smoothTime = 0;
    let frame = 0;
    let lastFrame = 0;
    const el = video.current;
    const canScrub = !!source && ready && !failed && el && Number.isFinite(el.duration);
    const tick = (now: number) => {
      const delta = lastFrame ? Math.min(now - lastFrame, 50) : 16;
      lastFrame = now;
      smoothTime += (targetTime - smoothTime) * (1 - Math.exp(-delta / 75));
      if (el && !el.seeking && Math.abs(el.currentTime - smoothTime) > 1 / 35) el.currentTime = smoothTime;
      if (el && (Math.abs(el.currentTime - targetTime) > 0.04 || el.seeking)) frame = requestAnimationFrame(tick);
      else { frame = 0; lastFrame = 0; }
    };
    const update = (self: ScrollTrigger) => {
      if (progressBar.current) progressBar.current.style.transform = "scaleX(" + self.progress + ")";
      stage.current?.style.setProperty("--scene-progress", String(self.progress));
      if (canScrub && el) {
        targetTime = self.progress * Math.max(0, el.duration - 0.06);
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
    if (trigger.current) update(trigger.current);
    ScrollTrigger.refresh();
    return () => { cancelAnimationFrame(frame); ctx.revert(); trigger.current = null; };
  }, [entered, ready, reduced, source, failed]);

  const togglePlayback = async () => {
    const el = video.current;
    if (!el) return;
    if (playing) { el.pause(); setPlaying(false); }
    else {
      try { await el.play(); setPlaying(true); } catch { setFailed(true); }
    }
  };
  return (
    <section ref={section} className={"entrance-section" + (reduced ? " reduced-motion" : "")} aria-label="A cinematic introduction to Gowni Vamshi">
      <div ref={stage} className={"entrance-stage" + ((!source || failed) ? " entrance-fallback" : "")}>
        {source && !failed ? (
          <video ref={video} key={source} className="entrance-video" src={source} poster={poster ?? undefined} muted playsInline preload={entered ? "auto" : "metadata"}
            onLoadedData={() => setReady(true)} onError={() => setFailed(true)} onEnded={() => setPlaying(false)} aria-label="Gowni Vamshi's cinematic character entrance" />
        ) : (
          <div className="door-composition" aria-hidden="true">
            <div className="door-frame"><div className="door-panel door-left"><i /><i /><b /></div><div className="door-panel door-right"><i /><i /><b /></div></div>
            <div className="door-backlight" />
            <Image src={light ? "/assets/character-light.png" : "/assets/character-dark.png"} alt="" width={1024} height={1536} className="entrance-character" sizes="(max-width: 700px) 65vw, 34vw" />
          </div>
        )}
        <div className="entrance-vignette" />
        <div className="entrance-topline"><span>A LITTLE INTRODUCTION</span><span>THE PERSON BEHIND THE CODE</span></div>
        <div className="entrance-caption"><span className="eyebrow">MEET THE BUILDER</span><h2>Good systems.<br /><em>Human intent.</em></h2></div>
        <div className="entrance-bottomline"><span>{reduced ? "A cinematic introduction" : "Your scroll sets the pace"}</span><span>GOWNI VAMSHI</span></div>
        {reduced && source && !failed && <button className="video-play" onClick={togglePlayback} aria-label={playing ? "Pause entrance video" : "Play entrance video"}>{playing ? <Pause size={18} /> : <Play size={18} />}{playing ? "Pause film" : "Play film"}</button>}
        {!reduced && <div className="scene-progress" aria-hidden="true"><div ref={progressBar} /></div>}
      </div>
    </section>
  );
}
