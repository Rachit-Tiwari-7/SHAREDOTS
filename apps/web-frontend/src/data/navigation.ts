import { MegaPanelData } from '@/types/landing';

export const MEGA_MENUS: Record<string, MegaPanelData> = {
  product: {
    id: 'product',
    label: 'Product',
    sections: [
      {
        title: 'CORE APIS',
        items: [
          {
            title: 'Live Browser Execution',
            desc: 'Sub-100ms multi-tab actuation & headless session control',
            href: '#features',
            icon: '/icons/Weather/IconLightning.svg'
          },
          {
            title: 'Visual DOM Perception',
            desc: 'Unified accessibility tree & coordinate grounding',
            href: '#how-it-works',
            icon: '/icons/Interface General/IconMagnifyingGlass.svg'
          },
          {
            title: 'Self-Learning Engine',
            desc: 'Self-healing trajectory caching across live websites',
            href: '#features',
            icon: '/icons/AI & Magic/IconBrain1.svg'
          }
        ]
      },
      {
        title: 'AGENT MODELS',
        items: [
          {
            title: 'SLAB Core-1',
            desc: 'High-speed reasoning engine for multi-step browser tasks',
            href: '#features',
            icon: '/icons/AI & Magic/IconSparkle.svg'
          },
          {
            title: 'SLAB Vision-3',
            desc: 'Pixel-perfect visual grounding on dynamic SPAs & checkouts',
            href: '#features',
            icon: '/icons/AI & Magic/IconSparkle.svg'
          }
        ]
      },
      {
        title: 'COMPARE',
        items: [
          {
            title: 'SLAB vs Playwright',
            desc: 'Autonomous reasoning vs brittle hardcoded scripts',
            href: '#comparison',
            icon: '/icons/Statistics & Charts/IconChart1.svg'
          },
          {
            title: 'SLAB vs Legacy RPA',
            desc: 'Self-healing selectors vs fragile manual maintenance',
            href: '#comparison',
            icon: '/icons/Statistics & Charts/IconChart1.svg'
          }
        ]
      }
    ],
    spotlight: {
      tag: 'NEW',
      title: 'SLAB Studio',
      desc: 'Live browser session debugger and visual agent trajectory inspector.',
      href: '#features',
      cta: 'Explore Studio →',
      variant: 'product'
    },
    footerNotice: {
      tag: 'BENCHMARK',
      text: 'Autonomous Web Agents Benchmark 2026 — See 99.4% task completion across live e-commerce and booking flows',
      href: '#comparison'
    }
  },
  solutions: {
    id: 'solutions',
    label: 'Solutions',
    sections: [
      {
        title: 'BY USE CASE',
        items: [
          {
            title: 'Autonomous Web Research',
            desc: 'Deep multi-tab crawl, price comparison & market intelligence',
            href: '#features',
            icon: '/icons/Interface General/IconMagnifyingGlass.svg'
          },
          {
            title: 'E-Commerce & Booking',
            desc: 'Automate flight reservations, hotel checkouts & cart flows',
            href: '#features',
            icon: '/icons/Shopping & Payment/IconShoppingBag1.svg'
          },
          {
            title: 'Synthetic QA & Testing',
            desc: 'Autonomous end-to-end regression validation 24/7',
            href: '#features',
            icon: '/icons/Security/IconShieldCheck.svg'
          },
          {
            title: 'RPA 2.0 & Data Pipelines',
            desc: 'Convert any live website into a real-time JSON API',
            href: '#features',
            icon: '/icons/Code/IconApiConnection.svg'
          }
        ]
      }
    ],
    spotlight: {
      tag: 'CASE STUDY',
      title: 'How Leading Teams Scale with SLAB',
      desc: 'Discover why high-growth AI startups choose SLAB for resilient web execution.',
      href: '#testimonials',
      cta: 'Read case study →',
      variant: 'solutions'
    }
  },
  developers: {
    id: 'developers',
    label: 'Developers',
    sections: [
      {
        title: 'DOCUMENTATION',
        items: [
          {
            title: 'Quickstart Guide',
            desc: 'Launch your first browser agent in under 5 minutes',
            href: '#how-it-works',
            icon: '/icons/Code/IconCode.svg'
          },
          {
            title: 'SDK Reference',
            desc: 'Official packages for Python, TypeScript & REST API',
            href: '#how-it-works',
            icon: '/icons/Code/IconSandbox.svg'
          },
          {
            title: 'Live Playground',
            desc: 'Test autonomous agent prompts live in your browser',
            href: '#hero',
            icon: '/icons/Interface General/IconMagnifyingGlass.svg'
          }
        ]
      }
    ],
    spotlight: {
      tag: 'DEVELOPER HUB',
      title: 'Python & TypeScript SDKs',
      desc: 'Control Chromium browsers with natural language goals and self-learning trajectory cache.',
      href: '#how-it-works',
      cta: 'Get API Key →',
      variant: 'developers'
    }
  },
  resources: {
    id: 'resources',
    label: 'Resources',
    sections: [
      {
        title: 'LEARNING',
        items: [
          {
            title: 'Engineering Blog',
            desc: 'Latest breakthroughs in browser agents & visual grounding',
            href: '#features',
            icon: '/icons/Communication/IconNewspaper.svg'
          },
          {
            title: 'Architecture Guide',
            desc: 'Designing self-learning feedback loops for live web tasks',
            href: '#how-it-works',
            icon: '/icons/Communication/IconBook.svg'
          }
        ]
      }
    ],
    spotlight: {
      tag: 'REPORT 2026',
      title: 'State of Browser Agents 2026',
      desc: 'Comparative benchmark across 50,000 real-world web workflow executions.',
      href: '#comparison',
      cta: 'Download report →',
      variant: 'resources'
    }
  },
  company: {
    id: 'company',
    label: 'Company',
    sections: [
      {
        title: 'ABOUT',
        items: [
          {
            title: 'About SLAB',
            desc: 'Our mission to build the universal browser execution infrastructure',
            href: '#features',
            icon: '/icons/AI & Magic/IconBrain1.svg'
          },
          {
            title: 'Careers',
            desc: "We're hiring systems engineers and AI researchers",
            href: '#contact',
            icon: '/icons/Building/IconBuildings.svg'
          }
        ]
      }
    ],
    spotlight: {
      tag: 'OUR VISION',
      title: 'The AI Browser Infrastructure for Web Agents',
      desc: 'Transforming how software interacts with the live web across every domain.',
      href: '#features',
      cta: 'Learn more →',
      variant: 'company'
    }
  }
};

