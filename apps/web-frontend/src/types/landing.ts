export interface NavSubItem {
  title: string;
  desc: string;
  href: string;
  icon: string;
  badge?: string;
}

export interface NavSection {
  title: string;
  items: NavSubItem[];
}

export interface NavSpotlight {
  tag: string;
  title: string;
  desc: string;
  href: string;
  cta: string;
  variant?: 'product' | 'solutions' | 'developers' | 'resources' | 'company' | 'flow';
}

export interface MegaPanelData {
  id: string;
  label: string;
  sections: NavSection[];
  spotlight: NavSpotlight;
  footerNotice?: {
    tag: string;
    text: string;
    href: string;
  };
}

export interface StatItem {
  id: string;
  label: string;
  value: string;
  sub: string;
  color: string;
  rgb: { r: number; g: number; b: number };
  dotSpeed: number;
  angleOff: number;
}

export interface BentoCardData {
  id: string;
  title: string;
  subtitle?: string;
  icon: string;
  size: 'sm' | 'md' | 'lg';
  stat?: string;
  statLabel?: string;
  badge?: string;
  description: string;
  tags?: string[];
}

export interface HIWPhaseData {
  stepNumber: number;
  title: string;
  description: string;
  features: string[];
  type: 'capture' | 'transcribe' | 'enrich' | 'integrate';
}

export interface TestimonialData {
  id: string;
  name: string;
  role: string;
  company: string;
  logo: string;
  photo?: string;
  quote: string;
  category: string;
  caseStudyUrl?: string;
  caseStudyLabel?: string;
  caseStudyType?: 'article' | 'youtube';
}

export interface CodeSnippet {
  language: 'python' | 'javascript' | 'curl' | 'go';
  label: string;
  filename: string;
  code: string;
}
