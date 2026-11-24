import { StatItem, BentoCardData, HIWPhaseData, TestimonialData, CodeSnippet } from '@/types/landing';

export const STATS_TABS: StatItem[] = [
  {
    id: 'speed',
    label: 'Actuation Latency',
    value: '< 120ms',
    sub: 'sub-second browser reasoning & click execution',
    color: '#947afc',
    rgb: { r: 140, g: 40, b: 255 },
    dotSpeed: 1.0,
    angleOff: Math.PI / 4
  },
  {
    id: 'accuracy',
    label: 'Trajectory Success',
    value: '99.4%',
    sub: 'self-healing execution across complex web workflows',
    color: '#FF630F',
    rgb: { r: 255, g: 120, b: 20 },
    dotSpeed: 2.5,
    angleOff: Math.PI / 4 + 0.35
  },
  {
    id: 'scale',
    label: 'Enterprise Scale',
    value: '48.2M+',
    sub: 'autonomous browser sessions executed',
    color: '#008CFF',
    rgb: { r: 20, g: 140, b: 255 },
    dotSpeed: 2.0,
    angleOff: Math.PI / 4 + 0.7
  }
];

export const BENTO_CARDS: BentoCardData[] = [
  {
    id: 'languages',
    title: 'Built for dynamic SPAs, not static HTML',
    subtitle: 'Full shadow DOM, iframe & canvas execution',
    icon: '/icons/AI & Magic/IconSparkle.svg',
    size: 'sm',
    stat: '100%',
    statLabel: 'DOM fidelity',
    description: 'Handles complex React/Vue hydration, dynamic canvas components, and client-side routing without missing interactive elements.'
  },
  {
    id: 'accuracy',
    title: 'Reliability that compounds',
    subtitle: '99.4% task completion across live apps',
    icon: '/icons/Statistics & Charts/IconLineChart1.svg',
    size: 'lg',
    stat: '99.4%',
    statLabel: 'success rate',
    description: 'Proprietary vision-language grounding models fine-tuned on real-world checkouts, multi-step portals, and anti-bot challenges.'
  },
  {
    id: 'intelligence',
    title: 'Self-learning trajectory engine',
    subtitle: 'Self-healing selectors & memory caching',
    icon: '/icons/AI & Magic/IconBrain1.svg',
    size: 'sm',
    stat: 'Zero',
    statLabel: 'maintenance',
    description: 'When UI layouts change or A/B tests shift buttons, SLAB automatically discovers alternative pathways and repairs the trajectory.'
  },
  {
    id: 'security',
    title: 'Enterprise browser infrastructure',
    subtitle: 'SOC 2 compliant sandboxes & stealth proxies',
    icon: '/icons/Security/IconShield.svg',
    size: 'sm',
    stat: 'SOC 2 & GDPR',
    statLabel: 'certified',
    description: 'Isolated ephemeral Chromium instances with residential IP rotation, captcha bypass, and zero credential retention.'
  }
];

export const HIW_PHASES: HIWPhaseData[] = [
  {
    stepNumber: 1,
    title: 'Perceive',
    description: 'Stream live DOM trees, visual screenshots, and accessibility nodes into unified agent context.',
    features: [
      'Sub-50ms viewport capture and accessibility tree serialization',
      'Pixel-level bounding box grounding with OCR overlay',
      'Handles complex iframes, shadow DOM, and nested canvas elements',
      'Stealth fingerprinting and automated captcha detection'
    ],
    type: 'capture'
  },
  {
    stepNumber: 2,
    title: 'Reason',
    description: 'Multi-modal planner translates natural language goals into validated browser action graphs.',
    features: [
      'High-speed SLAB Core-1 decision loop (< 100ms per step)',
      'Deterministic validation checks before destructive actions',
      'Dynamic error recovery when popups or modals appear',
      'Multi-tab planning for comparative research and checkout flows'
    ],
    type: 'transcribe'
  },
  {
    stepNumber: 3,
    title: 'Actuate',
    description: 'Execute native browser interactions with human-like timing and precision.',
    features: [
      'Native mouse movements, clicks, typing, and drag-and-drop',
      'Automated 2FA and OTP handling via secure webhooks',
      'Parallel multi-session execution across global edge nodes',
      'Live WebRTC session debugger with interactive takeover'
    ],
    type: 'enrich'
  },
  {
    stepNumber: 4,
    title: 'Self-Learn',
    description: 'Index successful trajectories and deliver structured JSON directly into your data pipelines.',
    features: [
      'Self-healing trajectory cache speeds up repeat runs by 5x',
      'Structured JSON schema extraction from unstructured web content',
      'Native webhooks, vector database sync, and REST callbacks',
      'Enterprise SLA with 99.99% cloud execution uptime'
    ],
    type: 'integrate'
  }
];

export const TESTIMONIALS: TestimonialData[] = [
  {
    id: 'attention',
    name: 'Matthias Wickenburg',
    role: 'Co-founder & CTO at Attention',
    company: 'Attention',
    logo: '/logos/testimonials/Clients/photos/matthias-wickenburg.png',
    photo: '/logos/testimonials/Clients/photos/matthias-wickenburg.png',
    quote: 'SLAB transformed our automated web intelligence. Its visual grounding and ability to handle unpredictable modal changes without breaking is completely unmatched.',
    category: 'Web Intelligence',
    caseStudyUrl: '#features',
    caseStudyLabel: 'Read Case Study'
  },
  {
    id: 'aircall',
    name: 'Farid Issabhaï',
    role: 'Staff Engineer at Aircall',
    company: 'Aircall',
    logo: '/logos/testimonials/Clients/photos/farid-issabhai.png',
    photo: '/logos/testimonials/Clients/photos/farid-issabhai.png',
    quote: 'We replaced thousands of brittle Puppeteer scripts with SLAB agents. Our maintenance overhead dropped by 90% while reliability hit 99.4%.',
    category: 'Enterprise Automation',
    caseStudyUrl: '#features',
    caseStudyLabel: 'Read Case Study'
  },
  {
    id: 'recall',
    name: 'Amanda Zhu',
    role: 'Head of Product at Recall.ai',
    company: 'Recall.ai',
    logo: '/logos/testimonials/Clients/photos/amanda-zhu.png',
    photo: '/logos/testimonials/Clients/photos/amanda-zhu.png',
    quote: 'SLAB’s sub-100ms browser actuation and self-learning trajectory engine make it the premier execution layer for autonomous web agents.',
    category: 'Agent Infrastructure',
    caseStudyUrl: '#features',
    caseStudyLabel: 'Read Case Study'
  },
  {
    id: 'veed',
    name: 'Robin Lambert',
    role: 'Co-founder & CPTO at VEED.IO',
    company: 'VEED.IO',
    logo: '/logos/testimonials/Clients/photos/robin-lambert.png',
    photo: '/logos/testimonials/Clients/photos/robin-lambert.png',
    quote: 'We are 100% benchmark driven. SLAB was the only agent framework capable of flawlessly completing multi-step creative asset workflows on live SPAs.',
    category: 'Workflow Automation',
    caseStudyUrl: '#features',
    caseStudyLabel: 'Read Case Study'
  }
];

export const CODE_SNIPPETS: CodeSnippet[] = [
  {
    language: 'python',
    label: 'Python',
    filename: 'agent_runner.py',
    code: `from slab import BrowserAgent

# Initialize autonomous browser agent
agent = BrowserAgent(api_key="slab_live_secret_key")

# Execute multi-step web task with self-learning trajectory
task = agent.run(
    goal="Find lowest round-trip flight from SFO to TYO next month and extract pricing options.",
    start_url="https://booking.example.com",
    self_learning=True,
    anti_bot=True
)

print("Status:", task.status)
print("Extracted Data:", task.data)
print("Execution Trajectory:", task.trajectory_steps)`
  },
  {
    language: 'javascript',
    label: 'TypeScript / Node.js',
    filename: 'agent.ts',
    code: `import { SlabBrowser } from "@slab/agent";

const slab = new SlabBrowser({ apiKey: process.env.SLAB_API_KEY });

const session = await slab.createSession({
  startUrl: "https://marketplace.example.com",
  stealth: true,
  headless: true
});

const result = await session.execute({
  goal: "Search for high-performance GPUs, add lowest price in-stock item to cart, and return summary.",
  schema: { price: "number", model: "string", shipping_days: "number" }
});

console.log("Agent Output:", result.data);`
  },
  {
    language: 'curl',
    label: 'cURL',
    filename: 'curl.sh',
    code: `curl --request POST \\
  --url https://api.slab.dev/v1/agent/run \\
  --header 'Authorization: Bearer YOUR_SLAB_KEY' \\
  --header 'Content-Type: application/json' \\
  --data '{
    "goal": "Login to billing portal, export latest statement PDF and parse total amount due",
    "start_url": "https://billing.example.com",
    "self_learning": true
  }'`
  },
  {
    language: 'go',
    label: 'Go',
    filename: 'main.go',
    code: `package main

import (
	"context"
	"fmt"
	"github.com/slab-dev/slab-go-sdk"
)

func main() {
	client := slab.NewClient("YOUR_SLAB_KEY")
	res, err := client.RunTask(context.Background(), &slab.TaskOptions{
		Goal:         "Extract pricing tiers and enterprise feature matrix into structured JSON",
		StartURL:     "https://example.com/pricing",
		SelfLearning: true,
	})
	if err != nil {
		panic(err)
	}
	fmt.Println("Result Payload:", res.Data)
}`
  }
];

