import { JobSpecSchema } from "@sharedots/protocol";
import { describe, expect, it } from "vitest";
import {
  buildWorkspaceExecutionScript,
  buildWorkspaceJobSpec,
  exportIpynb,
  extractMetricFromLogLine,
  parseCellDirectives,
  parseIpynb,
} from "./colabParser";
import { instantiateTemplateCells, WORKSPACE_TEMPLATES } from "./notebookTemplates";

describe("Colab Workspace Parser & Distributed Spec Builder", () => {
  it("extracts !pip, !kaggle, and %%writefile directives from Colab cells", () => {
    const src = `!pip install -q torch numpy
!kaggle datasets download -d uciml/iris
import os
print("ready")`;
    const parsed = parseCellDirectives(src);
    expect(parsed.pipPackages).toEqual(["torch", "numpy"]);
    expect(parsed.kaggleDatasets).toEqual(["uciml/iris"]);
    expect(parsed.pythonLines).toEqual(['import os', 'print("ready")']);

    const wf = parseCellDirectives("%%writefile helper.py\nx = 42\n");
    expect(wf.writeFiles).toEqual([{ filename: "helper.py", content: "x = 42\n" }]);
  });

  it("roundtrips nbformat v4 .ipynb import and export cleanly", () => {
    const cells = instantiateTemplateCells(WORKSPACE_TEMPLATES[0]!);
    cells[1]!.executionCount = 1;
    cells[1]!.outputLines = ["Worker ready"];

    const rawIpynb = exportIpynb({
      title: "Mesh_GPU_Test.ipynb",
      cells,
    });

    const restored = parseIpynb(rawIpynb);
    expect(restored.title).toBe("Mesh_GPU_Test.ipynb");
    expect(restored.cells).toHaveLength(cells.length);
    expect(restored.cells[0]!.kind).toBe("markdown");
    expect(restored.cells[1]!.outputLines).toContain("Worker ready");
  });

  it("builds valid FedAvg JobSpec distributing across multiple connected GPU shards", () => {
    const cells = instantiateTemplateCells(WORKSPACE_TEMPLATES[0]!);
    const { filename, code } = buildWorkspaceExecutionScript({
      cells,
      kaggleDataset: "uciml/iris",
      distributionMode: "fedavg",
    });

    expect(filename).toBe("workspace_run.py");
    expect(code).toContain("sd_detect_device");
    expect(code).toContain("uciml/iris");

    const fakeArtifact = {
      artifactId: "art_123",
      filename,
      sha256: "a".repeat(64),
      sizeBytes: code.length,
      shared: true,
    };

    const spec = buildWorkspaceJobSpec({
      notebookTitle: "Mesh_Classifier.ipynb",
      scriptFilename: filename,
      artifact: fakeArtifact,
      partitions: 2,
      distributionMode: "fedavg",
      accelerator: "mesh-gpu",
      kaggleUsername: "tester",
      kaggleKey: "secret_should_pass_in_task_env",
    });

    const validated = JobSpecSchema.safeParse(spec);
    expect(validated.success).toBe(true);
    if (validated.success) {
      expect(validated.data.tasks).toHaveLength(2);
      expect(validated.data.aggregation?.type).toBe("fedavg-json");
      expect(validated.data.tasks![0]!.args).toEqual(["--shard", "0", "--total-shards", "2"]);
      expect(validated.data.tasks![1]!.args).toEqual(["--shard", "1", "--total-shards", "2"]);
    }
  });

  it("extracts structured __SD_METRIC__ JSON points from streaming logs", () => {
    const line = '__SD_METRIC__:{"shard": 1, "epoch": 4, "loss": 0.215, "accuracy": 0.91, "device": "cuda:RTX 4070"}';
    const metric = extractMetricFromLogLine(line);
    expect(metric).toEqual({
      shard: 1,
      epoch: 4,
      step: 4,
      loss: 0.215,
      accuracy: 0.91,
      device: "cuda:RTX 4070",
    });
    expect(extractMetricFromLogLine("regular stdout line")).toBeNull();
  });
});
