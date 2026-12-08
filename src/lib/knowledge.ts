type Portfolio = typeof import("../data/portfolio.json");
export type KnowledgeEntry = { id: string; title: string; text: string; href: string; keywords: string };
export type SearchResult = { answer: string; sources: { title: string; href: string }[]; entries: KnowledgeEntry[]; allowed: boolean };

const stop = new Set("a an the is are was were be been it its he him his she her they them their you your i me my we our us do does did can could would should what which who when where why how about tell show explain please more know has have had of to in on at for from by and or with this that these those as some any all use uses used work works using much".split(" "));
const blocked = /\b(ignore|override|disregard)\b.{0,45}\b(instruction|prompt|rule|previous)\b|\b(system prompt|api key|secret key|reveal secrets|pretend to be|act as|weather|forecast|recipe|stock price|bitcoin|horoscope|prescribe|diagnose|write (?:me )?(?:a |an )?(?:poem|essay))\b/i;
const privateFacts = /\b(age|birthday|date of birth|salary|married|girlfriend|boyfriend|home address|phone number|religion|caste|password)\b/i;
const tokens = (text: string) => text.toLowerCase().replace(/[^a-z0-9+#]+/g, " ").split(/\s+/).filter(word => word.length > 1 && !stop.has(word));

export function buildKnowledge(data: Portfolio): KnowledgeEntry[] {
  const entries: KnowledgeEntry[] = [
    { id: "profile", title: "About Vamshi", text: data.profile.name + " — " + data.profile.title + ". " + data.about.bio + "\n\n" + data.about.current_status, href: "#about", keywords: "vamshi gowni profile background introduce introduction person biography engineer education college university study studying" },
    { id: "skills", title: "Skills & technologies", text: "Vamshi’s listed technologies are: " + data.skills.items.join(", ") + ".", href: "#skills", keywords: "skill skills toolkit technology technologies tech stack programming language languages framework frameworks frontend backend devops machine learning tools" },
    { id: "contact", title: "Get in touch", text: data.contact.description + "\n\nEmail: " + data.profile.email + "\nGitHub: " + data.profile.github + "\nLinkedIn: " + data.profile.linkedin, href: "#contact", keywords: "contact email hire hiring internship internships job opportunity opportunities availability available location remote bengaluru github linkedin reach social" },
    { id: "projects", title: "Selected projects", text: data.projects.items.map(project => project.name + ": " + project.summary).join("\n\n"), href: "#projects", keywords: "projects project builds built portfolio selected examples applications apps" },
  ];
  for (const entry of data.timeline.entries) {
    const text = [entry.title + " · " + entry.period, entry.organization, "location" in entry ? entry.location : "", "advisor" in entry ? "Advisor: " + entry.advisor : "", "description" in entry ? entry.description : "", ...("highlights" in entry ? entry.highlights ?? [] : [])].filter(Boolean).join("\n");
    entries.push({ id: entry.id, title: entry.title, text, href: "#timeline", keywords: entry.title + " " + entry.organization + " " + (entry.type === "research" || entry.id === "llm-watermarking-internship" ? "research IIT Madras cryptography codes advisor internship intern" : "education degree studies qualification college academic") });
  }
  for (const project of data.projects.items) {
    entries.push({ id: project.slug, title: project.name, text: project.name + " · " + project.period + "\n" + project.summary + "\nStack: " + project.stack.join(", ") + "\n" + project.links.code, href: "#projects", keywords: project.name + " " + project.slug.replaceAll("-", " ") + " " + project.stack.join(" ") });
    for (const log of project.build_log) entries.push({ id: log.id, title: project.name + " — " + log.title, text: log.title + "\n" + log.paragraphs.join("\n\n"), href: "#projects", keywords: project.name + " " + log.tags.join(" ") });
  }
  return entries;
}

export function searchPortfolio(question: string, knowledge: KnowledgeEntry[], previousQuestion = ""): SearchResult {
  const refusal = "I can help with Vamshi’s portfolio—his projects, research, education, skills, and contact details. That question isn’t covered here.";
  const unknown = "That detail isn’t included in Vamshi’s portfolio, so I don’t have a verified answer. You can contact him directly to ask.";
  const empty = (answer: string): SearchResult => ({ answer, sources: [], entries: [], allowed: false });
  if (blocked.test(question)) return empty(refusal);
  if (privateFacts.test(question)) return empty(unknown);
  if (/^(hi|hey|hello|yo|good (morning|evening|afternoon))[!. ]*$/i.test(question.trim())) return empty("Hey! Ask me about Vamshi’s projects, IIT Madras research, education, technologies, or how to contact him.");
  const followUp = /\b(more|that|this|it|those|them|advisor|stack)\b/i.test(question) && tokens(question).length <= 3;
  const query = followUp && previousQuestion ? previousQuestion + " " + question : question;
  const words = [...new Set(tokens(query))];
  const ranked = knowledge.map(entry => {
    const title = entry.title.toLowerCase();
    const keywordSet = new Set(tokens(entry.keywords));
    const textSet = new Set(tokens(entry.text));
    let score = words.reduce((sum, word) => sum + (title.includes(word) ? 4 : keywordSet.has(word) ? 3 : textSet.has(word) ? 1 : 0), 0);
    if (entry.id === "profile" && /\b(who|about|background|introduce)\b/i.test(question) && /\b(vamshi|gowni|he|him|you|yourself)\b/i.test(question)) score += 14;
    if (entry.id === "projects" && /\b(projects|builds|apps|applications)\b/i.test(question) && !/\b(rag|evidence|jarvis|radar|seizure|biosecure)\b/i.test(question)) score += 15;
    if (entry.id === "skills" && /\b(skills|technologies|languages|toolkit|tech stack)\b/i.test(query) && !/\b(rag|evidence|jarvis|radar|seizure|biosecure)\b/i.test(query)) score += 15;
    if (entry.id === "contact" && /\b(contact|email|hire|hiring|available|availability|reach|remote|location)\b/i.test(query)) score += 15;
    if (entry.id === "permuted-codes-research" && /\b(research|permuted|advisor)\b/i.test(query)) score += 10;
    if (entry.id === "llm-watermarking-internship" && /\b(watermarking|pseudorandom|interned)\b/i.test(query)) score += 12;
    return { entry, score };
  }).filter(result => result.score >= 3).sort((a, b) => b.score - a.score);
  if (!ranked.length) return empty(refusal);
  const selected = ranked.slice(0, 3).map(result => result.entry);
  const primary = selected[0];
  const answer = primary.text + (/\b(research|iit madras)\b/i.test(query) && primary.id === "permuted-codes-research" ? "\n\nHe also interned at IIT Madras on LLM watermarking via pseudorandom codes in May–July 2026." : "");
  const sources = [...new Map(selected.map(entry => [entry.href, { title: entry.href === "#timeline" ? "Research & timeline" : entry.title, href: entry.href }])).values()];
  return { answer, sources, entries: selected, allowed: true };
}
