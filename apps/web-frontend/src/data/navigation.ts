import { APP_ROUTES } from '@/lib/routes';
import { MegaPanelData } from '@/types/landing';

export const MEGA_MENUS: Record<string, MegaPanelData> = {
  product: {
    id: 'product',
    label: 'Product',
    sections: [
      {
        title: 'CORE INFRASTRUCTURE',
        items: [
          {
            title: 'Coordinator Control Plane',
            desc: 'Resource scheduling, room management & SQLite persistence',
            href: '#hiwSection',
            icon: '/icons/Weather/IconLightning.svg'
          },
          {
            title: 'Rust Worker Daemon',
            desc: 'Hardware discovery, resource guards & LRU artifact caching',
            href: '#features',
            icon: '/icons/Interface General/IconMagnifyingGlass.svg'
          },
          {
            title: 'Remote-Dots P2P',
            desc: '60fps hardware-accelerated Windows & Android remote desktop',
            href: '#download',
            icon: '/icons/AI & Magic/IconBrain1.svg'
          }
        ]
      },
      {
        title: 'EXECUTION ENGINES',
        items: [
          {
            title: 'Python / NumPy Engine',
            desc: 'cloudpickle closures & .npy row-block matrix aggregation',
            href: '#features',
            icon: '/icons/AI & Magic/IconSparkle.svg'
          },
          {
            title: 'Wasmtime & OCI',
            desc: 'Fuel-metered WASI sandboxes & isolated container workloads',
            href: '#features',
            icon: '/icons/AI & Magic/IconSparkle.svg'
          }
        ]
      },
      {
        title: 'INTERFACES',
        items: [
          {
            title: 'Ink v5 Terminal UI',
            desc: 'QR onboarding, live worker gauges & Job Studio in your shell',
            href: '#platform',
            icon: '/icons/Statistics & Charts/IconChart1.svg'
          },
          {
            title: 'Web Control Dashboard',
            desc: 'Live mesh topology, job logs & node metrics',
            href: '#platform',
            icon: '/icons/Statistics & Charts/IconChart1.svg'
          }
        ]
      }
    ],
    spotlight: {
      tag: 'REMOTE ACCESS',
      title: 'Remote-Dots Desktop & APK',
      desc: '60fps P2P remote desktop built on RustDesk with MPIN + biometric lock.',
      href: '#download',
      cta: 'Download Now →',
      variant: 'product'
    },
    footerNotice: {
      tag: 'BENCHMARK',
      text: '2048×2048 float32 Matrix Multiplication — Verified np.allclose across distributed worker partitions',
      href: '#features'
    }
  },
  solutions: {
    id: 'solutions',
    label: 'Solutions',
    sections: [
      {
        title: 'BY WORKLOAD',
        items: [
          {
            title: 'Distributed NumPy & Math',
            desc: 'Row-block partitioned matrix math & Monte Carlo simulations',
            href: '#features',
            icon: '/icons/Interface General/IconMagnifyingGlass.svg'
          },
          {
            title: 'Sharded Python Batches',
            desc: 'Parallel @client.remote & .map() execution across your LAN',
            href: '#features',
            icon: '/icons/Shopping & Payment/IconShoppingBag1.svg'
          },
          {
            title: 'Sandboxed WASM Compute',
            desc: 'Deterministic fuel-metered WebAssembly workloads on untrusted hosts',
            href: '#features',
            icon: '/icons/Security/IconShieldCheck.svg'
          },
          {
            title: 'Remote Workstation Control',
            desc: 'Low-latency P2P desktop streaming from Windows & Android',
            href: '#download',
            icon: '/icons/Code/IconApiConnection.svg'
          }
        ]
      }
    ],
    spotlight: {
      tag: 'MESH TOPOLOGY',
      title: 'Pool Idle Compute Across Every Device',
      desc: 'Combine laptops, desktops, and cloud servers into one fault-tolerant mesh.',
      href: '#hiwSection',
      cta: 'See how it works →',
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
            desc: 'Start a Coordinator, join a worker, and run a job in 60 seconds',
            href: '#hiwSection',
            icon: '/icons/Code/IconCode.svg'
          },
          {
            title: 'SDK Reference',
            desc: 'Official Python @remote SDK, TypeScript SDK & @sharedots/cli',
            href: '#platform',
            icon: '/icons/Code/IconSandbox.svg'
          },
          {
            title: 'Protocol & Schemas',
            desc: 'Zod schemas, binary MessagePack frames & HMAC-SHA256 signing',
            href: '#features',
            icon: '/icons/Interface General/IconMagnifyingGlass.svg'
          }
        ]
      }
    ],
    spotlight: {
      tag: 'DEVELOPER HUB',
      title: 'Python & TypeScript SDKs',
      desc: 'Submit partitioned compute jobs and stream progress with zero boilerplate.',
      href: '#platform',
      cta: 'Get started →',
      variant: 'developers'
    }
  },
  resources: {
    id: 'resources',
    label: 'Resources',
    sections: [
      {
        title: 'ECOSYSTEM',
        items: [
          {
            title: 'Architecture Guide',
            desc: 'Control plane, chunked artifact plane & worker lifecycle',
            href: '#hiwSection',
            icon: '/icons/Communication/IconNewspaper.svg'
          },
          {
            title: 'Remote-Dots Downloads',
            desc: 'Windows (.exe) host & Android (.apk) mobile controller',
            href: '#download',
            icon: '/icons/Communication/IconBook.svg'
          }
        ]
      }
    ],
    spotlight: {
      tag: 'OPEN SOURCE',
      title: 'Sharedots Monorepo',
      desc: 'Built with Rust, TypeScript, Python, Wasmtime, SQLite & Next.js under Apache-2.0.',
      href: 'https://github.com/Rachit-Tiwari-7/SHAREDOTS',
      cta: 'View on GitHub →',
      variant: 'resources'
    }
  },
  company: {
    id: 'company',
    label: 'Project',
    sections: [
      {
        title: 'ABOUT',
        items: [
          {
            title: 'About Sharedots',
            desc: 'Universal distributed compute network & P2P remote mesh',
            href: '#features',
            icon: '/icons/AI & Magic/IconBrain1.svg'
          },
          {
            title: 'Sign Up / Log In',
            desc: 'Access the Sharedots Web Control Plane & Live Dashboard',
            href: APP_ROUTES.login,
            icon: '/icons/Building/IconBuildings.svg'
          }
        ]
      }
    ],
    spotlight: {
      tag: 'OUR MISSION',
      title: 'Universal Distributed Compute Network',
      desc: 'Unlock idle CPU, RAM, and GPU across every machine you own.',
      href: '#features',
      cta: 'Learn more →',
      variant: 'company'
    }
  }
};

