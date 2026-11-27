"use client";

import React from "react";
import { Puzzle, Repeat, Wrench } from "lucide-react";
import {
  CardTitleBar,
  GlassArchGroup,
  MONO_FONT,
  SectionHeading,
  SummaryCardsGrid,
  type SummaryCardItem,
  useRevealOnView,
} from "./HowItWorksPrimitives";

const SUMMARIES: SummaryCardItem[] = [
  {
    icon: <Puzzle className="w-4 h-4" />,
    category: "EXTENSIBILITY",
    title: "Extensible Agent",
    desc: "Drop a SKILL.md folder into your skills directory and RemoteDots AI discovers and loads it automatically — no rebuild required.",
  },
  {
    icon: <Repeat className="w-4 h-4" />,
    category: "AUTOMATION",
    title: "Deterministic Workflows",
    desc: "Define YAML sequences for repeatable shortcuts, IDE prompts, menu navigation, or form autofill that run identically every time.",
  },
  {
    icon: <Wrench className="w-4 h-4" />,
    category: "CUSTOMIZATION",
    title: "Create Your Own",
    desc: "Author prompt guides, YAML workflows, or async Python tool adapters, and manage enabled skills right from desktop settings.",
  },
];

export default function SkillsSection() {
  const { ref, visible } = useRevealOnView();

  const pythonTools = [
    { name: "fill_form", args: "fields" },
    { name: "extract_text", args: "region, element" },
    { name: "copy_between_apps", args: "source, target" },
    { name: "set_env_var", args: "name, value" },
    { name: "app_menu", args: "app, menu_path" },
    { name: "install_app", args: "name, method" },
  ];

  const lifecycle = [
    { n: "1", label: "Discovery", detail: "Scans local skills directory automatically" },
    { n: "2", label: "Registration", detail: "Tracks enabled skills in settings.json" },
    { n: "3", label: "Disclosure", detail: "Loads compact index, expands on demand" },
    { n: "4", label: "Validation", detail: "Prevents collisions with core system tools" },
    { n: "5", label: "Agent Tools", detail: "execute · load · create · edit" },
  ];

  return (
    <section
      id="skills"
      aria-label="Skills Architecture"
      className="relative z-10 py-20 px-6 md:px-10 border-t border-white/10"
    >
      <div ref={ref} className="mx-auto max-w-[1280px]">
        <SectionHeading
          tag="SKILL.md Standard"
          title="Skills"
          subtitle="Extensible desktop abilities using SKILL.md manifests, deterministic YAML workflows, and async Python adapters."
          visible={visible}
        />

        <div className="space-y-5 mb-6">
          {/* Row 1: Python Workflows, IDE Chat, Prompt Skills */}
          <GlassArchGroup visible={visible} delay={100}>
            <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              {/* Python Workflows */}
              <div className="flex flex-col gap-3.5 p-6">
                <CardTitleBar label="Advanced Workflows" sub="v1.0.0 · python" />
                <div
                  className="rounded-xl bg-black/70 border border-white/[0.08] p-3.5 text-xs leading-relaxed space-y-1"
                  style={{ fontFamily: MONO_FONT }}
                >
                  {pythonTools.map((t) => (
                    <div key={t.name} className="truncate">
                      <span className="text-white/45">async def </span>
                      <span className="text-[#C4B5FD]">{t.name}</span>
                      <span className="text-white/45">(</span>
                      <span className="text-white/75">{t.args}</span>
                      <span className="text-white/45">)</span>
                      <span className="text-cyan-300"> &#8594; dict</span>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between mt-auto">
                  <span className="text-xs text-white/55">Async Python tools</span>
                  <span
                    className="rounded-full bg-[#7C3AED]/20 border border-[#8B5CF6]/35 px-2.5 py-0.5 text-[11px] text-[#DDD6FE]"
                    style={{ fontFamily: MONO_FONT }}
                  >
                    python
                  </span>
                </div>
              </div>

              {/* IDE Chat Workflow */}
              <div className="flex flex-col gap-3.5 p-6">
                <CardTitleBar label="IDE Chat" sub="v2.0.0 · workflow" />
                <div
                  className="rounded-xl bg-black/70 border border-white/[0.08] p-3.5 text-xs leading-relaxed"
                  style={{ fontFamily: MONO_FONT }}
                >
                  <div className="text-white/45 mb-1"># vscode-agent-send</div>
                  <div>
                    <span className="text-white/45">- </span>
                    <span className="text-[#C4B5FD]">action</span>
                    <span className="text-white/45">: </span>
                    <span className="text-cyan-300">hotkey</span>
                  </div>
                  <div className="pl-3 text-white/70">keys: [ctrl, shift, p]</div>
                  <div>
                    <span className="text-white/45">- </span>
                    <span className="text-[#C4B5FD]">action</span>
                    <span className="text-white/45">: </span>
                    <span className="text-cyan-300">type_text</span>
                  </div>
                  <div className="pl-3 text-white/70">
                    text: &quot;&#123;prompt&#125;&quot;
                  </div>
                  <div>
                    <span className="text-white/45">- </span>
                    <span className="text-[#C4B5FD]">action</span>
                    <span className="text-white/45">: </span>
                    <span className="text-cyan-300">press_key</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-auto">
                  {["VS Code Claude", "VS Code Copilot", "Cursor"].map((ide) => (
                    <span
                      key={ide}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.03] border border-white/[0.06] px-2.5 py-1 text-xs text-white/75"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      {ide}
                    </span>
                  ))}
                </div>
              </div>

              {/* Prompt Skills */}
              <div className="flex flex-col gap-3.5 p-6">
                <CardTitleBar label="Prompt Skills" sub="SKILL.md Standard" />
                <div
                  className="rounded-xl bg-black/70 border border-white/[0.08] p-3.5 text-xs leading-relaxed"
                  style={{ fontFamily: MONO_FONT }}
                >
                  <div className="text-white/45">---</div>
                  <div>
                    <span className="text-[#C4B5FD]">name</span>
                    <span className="text-white/45">: </span>
                    <span className="text-white/80">web-research</span>
                  </div>
                  <div>
                    <span className="text-[#C4B5FD]">version</span>
                    <span className="text-white/45">: </span>
                    <span className="text-cyan-300">&quot;1.0.0&quot;</span>
                  </div>
                  <div className="text-white/45">---</div>
                  <div className="text-white/60 mt-1">
                    # Markdown guidance loaded on demand
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 mt-auto">
                  {[
                    "skill-authoring · custom creators",
                    "web-research · PinchTab + CDP flows",
                    "cli-patterns · PowerShell & Bash",
                  ].map((s) => (
                    <div
                      key={s}
                      className="rounded-lg bg-white/[0.025] border border-white/[0.05] px-3 py-1.5 text-xs text-white/75"
                    >
                      {s}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </GlassArchGroup>

          {/* Row 2: Skill Types + Lifecycle */}
          <GlassArchGroup visible={visible} delay={220}>
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
              {/* Skill Types */}
              <div className="flex flex-col gap-3.5 p-6">
                <CardTitleBar label="Skill Types" sub="4 Execution Models" />
                <div className="flex flex-col gap-2">
                  {[
                    { k: "prompt", v: "Context instructions injected on demand", c: "text-[#C4B5FD]" },
                    { k: "workflow", v: "Deterministic YAML action playback", c: "text-cyan-300" },
                    { k: "python", v: "Async Python helpers registered as agent tools", c: "text-sky-300" },
                    { k: "mixed", v: "Combines prompt + YAML + Python scripts", c: "text-amber-300" },
                  ].map((row) => (
                    <div
                      key={row.k}
                      className="flex items-center gap-3 rounded-lg bg-white/[0.03] border border-white/[0.06] px-3.5 py-2"
                    >
                      <span
                        className={`w-20 shrink-0 text-xs font-medium ${row.c}`}
                        style={{ fontFamily: MONO_FONT }}
                      >
                        {row.k}
                      </span>
                      <span className="text-xs text-white/75">{row.v}</span>
                    </div>
                  ))}
                </div>
                <div
                  className="rounded-xl bg-black/70 border border-white/[0.08] p-3.5 text-xs leading-relaxed mt-auto"
                  style={{ fontFamily: MONO_FONT }}
                >
                  <div className="text-white/50">~/.remotedots/skills/&#123;name&#125;/</div>
                  <div className="text-[#C4B5FD] pl-3">├── SKILL.md</div>
                  <div className="text-cyan-300 pl-3">└── scripts/ (*.yaml · *.py)</div>
                </div>
              </div>

              {/* Skill Lifecycle */}
              <div className="flex flex-col gap-3.5 p-6">
                <CardTitleBar label="Skill Lifecycle" sub="5-Stage Pipeline" />
                <div className="flex flex-col gap-2">
                  {lifecycle.map((stage) => (
                    <div
                      key={stage.n}
                      className="flex items-center gap-3 rounded-lg bg-white/[0.03] border border-white/[0.06] px-3.5 py-2"
                    >
                      <span
                        className="h-5 w-5 rounded-full bg-[#7C3AED]/25 text-[11px] text-[#DDD6FE] flex items-center justify-center shrink-0"
                        style={{ fontFamily: MONO_FONT }}
                      >
                        {stage.n}
                      </span>
                      <div className="min-w-0">
                        <span className="text-xs font-medium text-white mr-2">
                          {stage.label}:
                        </span>
                        <span className="text-xs text-white/65">{stage.detail}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div
                  className="rounded-xl bg-black/70 border border-white/[0.08] p-3 text-xs text-white/70 mt-auto"
                  style={{ fontFamily: MONO_FONT }}
                >
                  &lt;skill name=&quot;ide-chat&quot; type=&quot;workflow&quot;&gt;Control IDE chat...&lt;/skill&gt;
                </div>
              </div>
            </div>
          </GlassArchGroup>
        </div>

        <SummaryCardsGrid items={SUMMARIES} visible={visible} baseDelay={340} />
      </div>
    </section>
  );
}
