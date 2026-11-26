import { StatItem, BentoCardData, HIWPhaseData, TestimonialData, CodeSnippet } from '@/types/landing';

export const STATS_TABS: StatItem[] = [
  {
    id: 'speed',
    label: 'Control Plane',
    value: '≤ 256 KB',
    sub: 'binary MessagePack WebSocket dispatch & 5s heartbeats',
    color: '#947afc',
    rgb: { r: 140, g: 40, b: 255 },
    dotSpeed: 1.0,
    angleOff: Math.PI / 4
  },
  {
    id: 'accuracy',
    label: 'Matrix Accuracy',
    value: '100%',
    sub: 'np.allclose verified .npy row-block aggregation',
    color: '#FF630F',
    rgb: { r: 255, g: 120, b: 20 },
    dotSpeed: 2.5,
    angleOff: Math.PI / 4 + 0.35
  },
  {
    id: 'scale',
    label: 'Remote Desktop',
    value: '60 fps',
    sub: 'hardware-accelerated P2P Remote-Dots streaming',
    color: '#008CFF',
    rgb: { r: 20, g: 140, b: 255 },
    dotSpeed: 2.0,
    angleOff: Math.PI / 4 + 0.7
  }
];

export const BENTO_CARDS: BentoCardData[] = [
  {
    id: 'languages',
    title: 'Multi-runtime execution out of the box',
    subtitle: 'Python/NumPy, Wasmtime WASI & OCI containers',
    icon: '/icons/AI & Magic/IconSparkle.svg',
    size: 'sm',
    stat: '3 Runtimes',
    statLabel: 'active engines',
    description: 'Execute cloudpickle Python closures, fuel-metered WASI WebAssembly modules, or OCI containers across heterogeneous hosts.'
  },
  {
    id: 'accuracy',
    title: 'Fault tolerance that recovers automatically',
    subtitle: '15s heartbeat watchdog & SIGKILL re-queuing',
    icon: '/icons/Statistics & Charts/IconLineChart1.svg',
    size: 'lg',
    stat: 'Auto-Retry',
    statLabel: 'on node drop',
    description: 'Atomic CPU/RAM reservations, SQLite persistence, and automatic sibling task recovery keep distributed batches running cleanly.'
  },
  {
    id: 'intelligence',
    title: 'Chunked artifact plane & SHA-256 cache',
    subtitle: 'Range resume & worker-side LRU disk cache',
    icon: '/icons/AI & Magic/IconBrain1.svg',
    size: 'sm',
    stat: 'SHA-256',
    statLabel: 'deduplicated',
    description: 'Large arrays stream via chunked HTTP with Range resume so WebSockets stay lean and identical artifacts are cached locally.'
  },
  {
    id: 'security',
    title: 'Zero-trust rooms & strict host guards',
    subtitle: 'HMAC-SHA256 signing, RLIMIT_AS & scrubbed envs',
    icon: '/icons/Security/IconShield.svg',
    size: 'sm',
    stat: 'HMAC-SHA256',
    statLabel: 'verified',
    description: 'Enforce --cpu-limit and --memory-limit on every Rust daemon with signed manifests and isolated subprocess execution.'
  }
];

export const HIW_PHASES: HIWPhaseData[] = [
  {
    stepNumber: 1,
    title: 'Connect',
    description: 'Create an isolated compute room and join laptops, workstations, or servers with one command or QR code.',
    features: [
      'One-command join via sharedots up or sd_join_ invite token',
      'Automatic sysinfo CPU/RAM, nvidia-smi GPU, & Python/NumPy probing',
      'HMAC-SHA256 room secrets with scoped worker authentication',
      'Rust tokio daemon with --cpu-limit and --memory-limit guards'
    ],
    type: 'capture'
  },
  {
    stepNumber: 2,
    title: 'Schedule',
    description: 'Submit Python @remote functions, WASM binaries, or job specs and let the Coordinator reserve capacity.',
    features: [
      'Resource scheduler filters eligible workers and scores capacity',
      'Automatic row-block partitioning for NumPy matrices & .map() batches',
      'Official Python @client.remote SDK, TypeScript SDK, CLI, & Ink TUI',
      'SQLite (better-sqlite3) state store survives Coordinator restarts'
    ],
    type: 'transcribe'
  },
  {
    stepNumber: 3,
    title: 'Execute',
    description: 'Dispatch tasks over binary MsgPack WebSockets while workers stream SHA-256 verified artifacts.',
    features: [
      'Binary MessagePack control plane (<= 256 KB frames)',
      'Chunked HTTP artifact transfer with Range resume & LRU cache',
      'Isolated Python/NumPy, Wasmtime WASI, and OCI container execution',
      'Scrubbed subprocess envs, RLIMIT_AS watchdog, & SIGKILL recovery'
    ],
    type: 'enrich'
  },
  {
    stepNumber: 4,
    title: 'Aggregate',
    description: 'Collect verified results in your SDK while observing live topology—and access hosts via Remote-Dots.',
    features: [
      'Automatic .npy row-block merging and SHA-256 verification',
      'Real-time cluster telemetry in the Next.js Dashboard & Ink TUI',
      'Hardware-accelerated 60fps P2P Remote-Dots desktop & Android access',
      'Apache-2.0 open-source compute mesh built with Rust, TS & Python'
    ],
    type: 'integrate'
  }
];

export const TESTIMONIALS: TestimonialData[] = [
  {
    id: 'attention',
    name: 'Distributed Compute Mesh',
    role: 'Rust Daemon + Node.js Coordinator',
    company: 'Sharedots Core',
    logo: '/logos/testimonials/Clients/photos/matthias-wickenburg.png',
    photo: '/logos/testimonials/Clients/photos/matthias-wickenburg.png',
    quote: 'Pool idle CPU, RAM, and GPU across heterogeneous machines with binary MsgPack WebSockets and chunked SHA-256 artifact streaming.',
    category: 'Compute Mesh',
    caseStudyUrl: '#features',
    caseStudyLabel: 'Explore Architecture'
  },
  {
    id: 'aircall',
    name: 'Python @remote SDK',
    role: 'cloudpickle + NumPy Row Partitioning',
    company: 'Sharedots Python',
    logo: '/logos/testimonials/Clients/photos/farid-issabhai.png',
    photo: '/logos/testimonials/Clients/photos/farid-issabhai.png',
    quote: 'Decorate any Python function with @client.remote, shard batches with .map(), and gather verified .npy results with zero boilerplate.',
    category: 'Python SDK',
    caseStudyUrl: '#features',
    caseStudyLabel: 'Explore Python SDK'
  },
  {
    id: 'recall',
    name: 'Ink v5 Terminal UI',
    role: 'Job Studio + Daemon Tuner + QR Join',
    company: 'Sharedots TUI',
    logo: '/logos/testimonials/Clients/photos/amanda-zhu.png',
    photo: '/logos/testimonials/Clients/photos/amanda-zhu.png',
    quote: 'Onboard workers via terminal QR codes, tune CPU/RAM limits live, launch preset jobs, and stream cluster logs right from your shell.',
    category: 'Terminal UI',
    caseStudyUrl: '#features',
    caseStudyLabel: 'Explore TUI'
  },
  {
    id: 'veed',
    name: 'Remote-Dots P2P',
    role: '60fps Windows Host + Android Client',
    company: 'Remote-Dots',
    logo: '/logos/testimonials/Clients/photos/robin-lambert.png',
    photo: '/logos/testimonials/Clients/photos/robin-lambert.png',
    quote: 'Control your Windows workstation from Android with NVENC/AMF/QSV hardware streaming, biometric MPIN lock, and trackpad gestures.',
    category: 'Remote Desktop',
    caseStudyUrl: '#download',
    caseStudyLabel: 'Download Remote-Dots'
  }
];

export const CODE_SNIPPETS: CodeSnippet[] = [
  {
    language: 'python',
    label: 'Python',
    filename: 'remote_matmul.py',
    code: `import numpy as np
import sharedots as sd

client = sd.Client(
    coordinator="http://localhost:4000",
    room_id="room-abc-123",
    token="secret",
)

@client.remote(cpu=4, memory="2GB")
def matmul(a, b):
    return np.dot(a, b)

result = matmul(np.eye(512), np.eye(512)).result(timeout=60)
print("Result shape:", result.shape)`
  },
  {
    language: 'javascript',
    label: 'TypeScript / Node.js',
    filename: 'submit_job.ts',
    code: `import { Sharedots } from "sharedots";

const client = new Sharedots({
  coordinator: "http://localhost:4000",
  token: "secret",
});

const room = await client.connect("room-abc-123");

const job = await room.submit({
  name: "matrix-multiply",
  runtime: "python",
  strategy: "row_partition",
  spec: { matrixSize: 2048, partitions: 4 },
});

job.on("progress", ({ percent }) => console.log(\`\${percent}%\`));
const result = await job.result();`
  },
  {
    language: 'curl',
    label: 'CLI',
    filename: 'mesh.sh',
    code: `# 1. Create a compute room
sharedots room create --name my-mesh

# 2. Join a worker node with resource limits
sharedots worker join <ROOM_ID> --token <ROOM_SECRET>
sharedots worker start --cpu-limit 50 --memory-limit 4096

# 3. Launch the interactive Terminal UI
sharedots tui`
  },
  {
    language: 'go',
    label: 'Job Spec',
    filename: 'job.json',
    code: `{
  "name": "wasm-compute-batch",
  "runtime": "wasm",
  "strategy": "parallel",
  "resources": {
    "cpuCores": 2,
    "memoryMb": 512
  },
  "partitions": 4,
  "maxAttempts": 3
}`
  }
];

