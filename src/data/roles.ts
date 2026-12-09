import { type JobCategory, matchJobCategory } from "./categories";

export interface CanonicalRole {
  title: string;
  category: JobCategory;
  aliases?: string[];
  popular?: boolean;
}

export const CANONICAL_ROLES: CanonicalRole[] = [
  // UI/UX & Product Design
  { title: "Product Designer", category: "UI/UX & Product Design", aliases: ["pd", "saas designer"], popular: true },
  { title: "UI/UX Designer", category: "UI/UX & Product Design", aliases: ["ui ux", "ux ui", "user interface", "user experience"], popular: true },
  { title: "UX Designer", category: "UI/UX & Product Design", aliases: ["user experience designer"] },
  { title: "UI Designer", category: "UI/UX & Product Design", aliases: ["user interface designer"] },
  { title: "UI/UX Engineer", category: "UI/UX & Product Design", aliases: ["ui ux engineer", "ux engineer"], popular: true },
  { title: "UI Engineer", category: "UI/UX & Product Design", aliases: ["interface engineer"] },
  { title: "UX Engineer", category: "UI/UX & Product Design", aliases: ["user experience engineer"] },
  { title: "UX Researcher", category: "UI/UX & Product Design", aliases: ["user research", "uxr"] },
  { title: "Interaction Designer", category: "UI/UX & Product Design", aliases: ["ixd"] },
  { title: "Design System Specialist", category: "UI/UX & Product Design", aliases: ["design systems", "tokens", "figma"] },
  { title: "UX Writer", category: "UI/UX & Product Design", aliases: ["content designer", "microcopy"] },

  // Graphic & Visual Design
  { title: "Graphic Designer", category: "Graphic & Visual Design", aliases: ["graphics", "photoshop", "illustrator", "canva", "print"], popular: true },
  { title: "Visual Designer", category: "Graphic & Visual Design", aliases: ["visual", "creative designer"] },
  { title: "Brand Designer", category: "Graphic & Visual Design", aliases: ["branding", "identity designer", "logo"] },
  { title: "Illustrator", category: "Graphic & Visual Design", aliases: ["digital illustration", "vector"] },

  // Motion & 3D Design
  { title: "Motion Designer", category: "Motion & 3D Design", aliases: ["motion graphics", "after effects", "animator"] },
  { title: "3D Artist", category: "Motion & 3D Design", aliases: ["blender", "cinema 4d", "3d modeler"] },
  { title: "Video Editor", category: "Motion & 3D Design", aliases: ["premiere", "davinci", "reels"] },

  // Frontend & UI Engineering
  { title: "Frontend Developer", category: "Frontend & UI Engineering", aliases: ["front end", "front-end", "fe", "web ui"], popular: true },
  { title: "HTML / CSS Developer", category: "Frontend & UI Engineering", aliases: ["html", "html5", "css", "css3", "html developer", "bootstrap", "tailwind"] },
  { title: "React Developer", category: "Frontend & UI Engineering", aliases: ["reactjs", "react.js", "react"], popular: true },
  { title: "Next.js Developer", category: "Frontend & UI Engineering", aliases: ["nextjs", "next", "ssr"] },
  { title: "Vue.js Developer", category: "Frontend & UI Engineering", aliases: ["vue", "vuejs", "nuxt"] },
  { title: "Angular Developer", category: "Frontend & UI Engineering", aliases: ["angular", "rxjs"] },
  { title: "TypeScript Developer", category: "Frontend & UI Engineering", aliases: ["ts", "typescript"] },
  { title: "JavaScript Developer", category: "Frontend & UI Engineering", aliases: ["js", "javascript", "es6"] },
  { title: "UI Developer", category: "Frontend & UI Engineering", aliases: ["ui dev", "markup"] },
  { title: "Design Engineer", category: "Frontend & UI Engineering", aliases: ["creative technologist", "design tech"], popular: true },
  { title: "Web Developer", category: "Frontend & UI Engineering", aliases: ["web dev", "website developer"] },
  { title: "Webflow Developer", category: "Frontend & UI Engineering", aliases: ["webflow", "nocode"] },
  { title: "WordPress Developer", category: "Frontend & UI Engineering", aliases: ["wordpress", "wp", "elementor"] },
  { title: "Shopify Developer", category: "Frontend & UI Engineering", aliases: ["shopify", "liquid", "ecommerce"] },
  { title: "Mobile App Developer", category: "Frontend & UI Engineering", aliases: ["mobile", "app developer"] },
  { title: "React Native Developer", category: "Frontend & UI Engineering", aliases: ["react native", "rn", "expo"] },
  { title: "Flutter Developer", category: "Frontend & UI Engineering", aliases: ["flutter", "dart"] },
  { title: "iOS Developer", category: "Frontend & UI Engineering", aliases: ["ios", "swift", "swiftui"] },
  { title: "Android Developer", category: "Frontend & UI Engineering", aliases: ["android", "kotlin", "jetpack compose"] },

  // Full Stack & Software Engineering
  { title: "Full Stack Developer", category: "Full Stack Development", aliases: ["fullstack", "full-stack", "sde"], popular: true },
  { title: "MERN Stack Developer", category: "Full Stack Development", aliases: ["mern", "mongodb", "express", "react", "node"] },
  { title: "Software Engineer", category: "Full Stack Development", aliases: ["swe", "sde", "programmer"] },
  { title: "Software Developer", category: "Full Stack Development", aliases: ["developer", "coder"] },
  { title: "Solutions Architect", category: "Full Stack Development", aliases: ["system architect", "enterprise architect"] },

  // Backend & Systems Engineering
  { title: "Backend Developer", category: "Backend & Systems Engineering", aliases: ["back end", "back-end", "server"], popular: true },
  { title: "Node.js Developer", category: "Backend & Systems Engineering", aliases: ["node", "nodejs", "express", "nestjs"] },
  { title: "Python Developer", category: "Backend & Systems Engineering", aliases: ["python", "flask", "fastapi", "django"] },
  { title: "Java Developer", category: "Backend & Systems Engineering", aliases: ["java", "spring", "spring boot"] },
  { title: "Go (Golang) Developer", category: "Backend & Systems Engineering", aliases: ["go", "golang"] },
  { title: "Rust Developer", category: "Backend & Systems Engineering", aliases: ["rust", "systems"] },
  { title: "PHP / Laravel Developer", category: "Backend & Systems Engineering", aliases: ["php", "laravel", "symfony"] },
  { title: ".NET / C# Developer", category: "Backend & Systems Engineering", aliases: ["dotnet", ".net", "c#", "csharp", "asp.net"] },
  { title: "Ruby on Rails Developer", category: "Backend & Systems Engineering", aliases: ["ruby", "rails", "ror"] },
  { title: "C++ Developer", category: "Backend & Systems Engineering", aliases: ["cpp", "c++"] },
  { title: "Database Administrator (DBA)", category: "Backend & Systems Engineering", aliases: ["dba", "postgres", "mysql", "sql"] },
  { title: "API Engineer", category: "Backend & Systems Engineering", aliases: ["rest", "graphql", "microservices"] },

  // DevOps, Cloud & Security
  { title: "DevOps Engineer", category: "DevOps, Cloud & Infrastructure", aliases: ["ci/cd", "jenkins", "github actions", "terraform"], popular: true },
  { title: "Cloud Engineer", category: "DevOps, Cloud & Infrastructure", aliases: ["aws", "azure", "gcp"] },
  { title: "Cloud Architect", category: "DevOps, Cloud & Infrastructure", aliases: ["aws architect", "cloud solutions"] },
  { title: "Site Reliability Engineer (SRE)", category: "DevOps, Cloud & Infrastructure", aliases: ["sre", "observability"] },
  { title: "Platform Engineer", category: "DevOps, Cloud & Infrastructure", aliases: ["kubernetes", "k8s", "docker"] },
  { title: "Cybersecurity Engineer", category: "DevOps, Cloud & Infrastructure", aliases: ["security", "infosec", "pentest", "appsec"] },
  { title: "Security Analyst", category: "DevOps, Cloud & Infrastructure", aliases: ["soc", "vulnerability"] },
  { title: "System Administrator", category: "DevOps, Cloud & Infrastructure", aliases: ["sysadmin", "linux", "it admin"] },

  // QA & Testing
  { title: "QA Engineer", category: "QA & Automation Testing", aliases: ["quality assurance", "tester", "testing"] },
  { title: "Automation Test Engineer", category: "QA & Automation Testing", aliases: ["selenium", "cypress", "playwright", "appium"] },
  { title: "SDET", category: "QA & Automation Testing", aliases: ["software development engineer in test"] },
  { title: "Manual QA Tester", category: "QA & Automation Testing", aliases: ["manual testing", "qa tester"] },

  // Data, AI & ML
  { title: "Data Scientist", category: "Data Science & AI / ML", aliases: ["ds", "statistics", "modeling"] },
  { title: "Data Analyst", category: "Data Science & AI / ML", aliases: ["analytics", "sql", "excel", "power bi", "tableau"] },
  { title: "Data Engineer", category: "Data Science & AI / ML", aliases: ["etl", "spark", "airflow", "snowflake"] },
  { title: "Business Intelligence (BI) Analyst", category: "Data Science & AI / ML", aliases: ["bi", "power bi", "tableau", "looker"] },
  { title: "Machine Learning Engineer", category: "Data Science & AI / ML", aliases: ["ml", "pytorch", "tensorflow"] },
  { title: "AI Engineer", category: "Data Science & AI / ML", aliases: ["artificial intelligence", "rag", "agents"], popular: true },
  { title: "GenAI / LLM Engineer", category: "Data Science & AI / ML", aliases: ["llm", "genai", "openai", "prompt"] },
  { title: "MLOps Engineer", category: "Data Science & AI / ML", aliases: ["mlops", "model deployment"] },

  // Product & Project Management
  { title: "Product Manager", category: "Product Management", aliases: ["pm", "product"], popular: true },
  { title: "Technical Product Manager", category: "Product Management", aliases: ["tpm"] },
  { title: "Product Owner", category: "Product Management", aliases: ["po", "agile"] },
  { title: "Project Manager", category: "Product Management", aliases: ["delivery manager"] },
  { title: "Scrum Master", category: "Product Management", aliases: ["scrum", "agile coach"] },

  // Marketing, SEO & Growth
  { title: "Digital Marketer", category: "Marketing, SEO & Growth", aliases: ["marketing", "ads", "social media"] },
  { title: "SEO Specialist", category: "Marketing, SEO & Growth", aliases: ["seo", "search engine"] },
  { title: "Performance Marketer", category: "Marketing, SEO & Growth", aliases: ["meta ads", "google ads", "ppc"] },
  { title: "Growth Marketer", category: "Marketing, SEO & Growth", aliases: ["growth", "cro"] },
  { title: "Content Writer", category: "Marketing, SEO & Growth", aliases: ["copywriter", "blog"] },
  { title: "Technical Writer", category: "Marketing, SEO & Growth", aliases: ["documentation", "api docs"] },

  // HR, Sales & Support
  { title: "HR / Talent Acquisition", category: "HR, Recruitment & Talent", aliases: ["hr", "people ops", "human resources"] },
  { title: "Technical Recruiter", category: "HR, Recruitment & Talent", aliases: ["recruiter", "tech hiring", "sourcer"] },
  { title: "Business Development Executive", category: "Sales & Business Development", aliases: ["bde", "sales", "b2b"] },
  { title: "Sales Engineer", category: "Sales & Business Development", aliases: ["presales", "solutions consultant"] },
  { title: "Customer Success Manager", category: "Customer Success & Support", aliases: ["csm", "account manager"] },
  { title: "Technical Support Engineer", category: "Customer Success & Support", aliases: ["support", "helpdesk", "l2 support"] },
];

const SENIORITY_PREFIXES = new Set([
  "junior",
  "jr",
  "senior",
  "sr",
  "lead",
  "principal",
  "staff",
  "associate",
  "intern",
  "trainee",
  "entry",
  "mid",
]);

function stripSeniorityWords(q: string): string {
  const words = q
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w && !SENIORITY_PREFIXES.has(w));
  return words.join(" ");
}

/**
 * Extracts a leading seniority word (e.g. "Senior", "Junior", "Lead") in Title Case, if present.
 */
export function extractLeadingSeniority(query: string): string | null {
  const firstWord = query.trim().split(/\s+/)[0]?.toLowerCase() || "";
  if (!firstWord || !SENIORITY_PREFIXES.has(firstWord)) return null;
  return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
}

function scoreQueryMatch(role: CanonicalRole, q: string): number {
  const titleLower = role.title.toLowerCase();
  const aliases = role.aliases || [];

  if (titleLower === q) return 100;
  if (titleLower.startsWith(q)) return 85;
  if (titleLower.includes(q)) return 70;
  if (aliases.some((a) => a.toLowerCase() === q)) return 65;
  if (aliases.some((a) => a.toLowerCase().includes(q))) return 50;
  return 0;
}

/**
 * Search canonical roles by title or alias, ranking prefix/exact matches first.
 */
export function searchCanonicalRoles(
  query: string,
  excludeTitles: string[] = [],
  limit = 15
): CanonicalRole[] {
  const excluded = new Set(excludeTitles.map((t) => t.trim().toLowerCase()));
  const q = query.trim().toLowerCase();

  const available = CANONICAL_ROLES.filter(
    (role) => !excluded.has(role.title.toLowerCase())
  );

  if (!q) {
    // Return popular roles first when query is empty
    const popular = available.filter((r) => r.popular);
    const rest = available.filter((r) => !r.popular);
    return [...popular, ...rest].slice(0, limit);
  }

  const strippedQ = stripSeniorityWords(q);

  const scored: Array<{ role: CanonicalRole; score: number }> = [];
  for (const role of available) {
    let score = scoreQueryMatch(role, q);
    if (score === 0 && strippedQ && strippedQ !== q) {
      const strippedScore = scoreQueryMatch(role, strippedQ);
      if (strippedScore > 0) {
        score = strippedScore - 5;
      }
    }
    if (score > 0) {
      scored.push({ role, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.role.title.localeCompare(b.role.title));
  return scored.slice(0, limit).map((s) => s.role);
}

/**
 * Resolve the canonical JobCategory for a role title (checks CANONICAL_ROLES first, then matchJobCategory).
 */
export function getCategoryForRole(roleTitle: string): JobCategory {
  const normalized = roleTitle.trim().toLowerCase();
  const exact = CANONICAL_ROLES.find((r) => r.title.toLowerCase() === normalized);
  if (exact) return exact.category;

  const stripped = stripSeniorityWords(normalized);
  if (stripped) {
    const strippedMatch = CANONICAL_ROLES.find((r) => r.title.toLowerCase() === stripped);
    if (strippedMatch) return strippedMatch.category;
  }

  return matchJobCategory(roleTitle);
}
