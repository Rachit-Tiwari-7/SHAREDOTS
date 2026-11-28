"use client";

import { CheckCircle2, Download, FlaskConical, Play, Sparkles } from "lucide-react";
import React, { useState } from "react";

export interface ExportedFedAvgModel {
  artifactId: string;
  filename: string;
  strategy?: string;
  shardsMerged?: number;
  totalSamples?: number;
  meanTrainLoss?: number;
  meanValLoss?: number;
  meanValAccuracy?: number;
  backends?: string[];
  modelSchema?: { type?: string; input_dim?: number; hidden_dim?: number };
  weights?: {
    fc1_weight?: number[][];
    fc1_bias?: number[];
    fc2_weight?: number[][];
    fc2_bias?: number[];
  };
}

interface Props {
  model: ExportedFedAvgModel | null;
  onDownloadModelJson: (model: ExportedFedAvgModel) => void;
  onDispatchRemoteTest?: (sampleVector: number[], model: ExportedFedAvgModel) => void;
}

function runMlpForward(
  vec: number[],
  weights: NonNullable<ExportedFedAvgModel["weights"]>,
): { probability: number; label: number } | null {
  const { fc1_weight, fc1_bias, fc2_weight, fc2_bias } = weights;
  if (!fc1_weight || !fc1_bias || !fc2_weight || !fc2_bias) return null;

  const h = fc1_weight.map((row, hi) => {
    let sum = fc1_bias[hi] ?? 0;
    for (let j = 0; j < row.length; j++) {
      sum += (row[j] ?? 0) * (vec[j] ?? 0);
    }
    return Math.max(0, sum); // ReLU
  });

  const rowOut = fc2_weight[0] ?? [];
  let logit = fc2_bias[0] ?? 0;
  for (let i = 0; i < rowOut.length; i++) {
    logit += (rowOut[i] ?? 0) * (h[i] ?? 0);
  }
  const clamped = Math.max(-24, Math.min(24, logit));
  const prob = 1 / (1 + Math.exp(-clamped));
  return { probability: prob, label: prob >= 0.5 ? 1 : 0 };
}

/** Displays exported FedAvg merged model metrics, export downloads, and live inference testing. */
export function ModelExportTestPanel({
  model,
  onDownloadModelJson,
  onDispatchRemoteTest,
}: Props) {
  const inputDim = model?.modelSchema?.input_dim ?? 8;
  const [featureInput, setFeatureInput] = useState<string>(
    Array.from({ length: inputDim }, (_, i) => (i % 2 === 0 ? "0.75" : "-0.45")).join(", "),
  );
  const [prediction, setPrediction] = useState<{
    probability: number;
    label: number;
    latencyMs: number;
  } | null>(null);

  if (!model) return null;

  const handleLocalTest = () => {
    const t0 = performance.now();
    const vec = featureInput
      .split(",")
      .map((s) => Number(s.trim()))
      .map((n) => (Number.isFinite(n) ? n : 0));

    if (!model.weights) return;
    const res = runMlpForward(vec, model.weights);
    if (res) {
      setPrediction({
        ...res,
        latencyMs: Number((performance.now() - t0).toFixed(2)),
      });
    }
  };

  const handleRandomVector = () => {
    const vec = Array.from({ length: inputDim }, () => (Math.random() * 2 - 1).toFixed(2)).join(
      ", ",
    );
    setFeatureInput(vec);
  };

  const handleDownloadPythonInference = () => {
    const py = `"""Standalone exported Sharedots Mesh Model (${model.filename})."""
import json, math

MODEL = ${JSON.stringify(model.weights ?? {}, null, 2)}

def predict(features):
    w1, b1 = MODEL["fc1_weight"], MODEL["fc1_bias"]
    w2, b2 = MODEL["fc2_weight"][0], MODEL["fc2_bias"][0]
    h = [max(0.0, sum(w1[i][j] * features[j] for j in range(len(w1[i]))) + b1[i]) for i in range(len(w1))]
    logit = sum(w2[i] * h[i] for i in range(len(w2))) + b2
    prob = 1.0 / (1.0 + math.exp(-max(-24.0, min(24.0, logit))))
    return {"label": int(prob >= 0.5), "probability": round(prob, 4)}

if __name__ == "__main__":
    print(predict([0.5] * ${inputDim}))
`;
    const blob = new Blob([py], { type: "text/x-python" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sharedots_exported_inference.py";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-emerald-200 bg-white p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#153026] text-[#B9F046]">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#101828]">
              Unified Exported Mesh Model ({model.filename})
            </h3>
            <p className="text-xs text-[#64748B]">
              Merged {model.shardsMerged ?? 1} GPU shard(s) · {model.totalSamples ?? 0} total samples · Backends:{" "}
              <span className="font-mono font-semibold text-[#101828]">
                {(model.backends ?? ["python"]).join(", ")}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-900 font-mono">
            Val Acc: {((model.meanValAccuracy ?? 0) * 100).toFixed(2)}%
          </div>
          <button
            type="button"
            onClick={() => onDownloadModelJson(model)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#101828] hover:bg-[#EEF2F6] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Weights (.json)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPythonInference}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#153026] px-3 py-1.5 text-xs font-bold text-[#B9F046] hover:bg-[#1E4235] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Export Python Runner (.py)</span>
          </button>
        </div>
      </div>

      {/* Live Inference Test Harness */}
      <div className="flex flex-col md:flex-row md:items-end gap-3">
        <label className="flex-1 block text-xs font-bold text-[#334155]">
          Test Model Input Feature Vector ({inputDim} numeric features, comma-separated)
          <input
            type="text"
            value={featureInput}
            onChange={(e) => setFeatureInput(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#D0D5DD] bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#101828] focus:border-[#153026] focus:bg-white focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRandomVector}
            className="rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-bold text-[#475467] hover:bg-[#F8FAFC] cursor-pointer"
          >
            Random Sample
          </button>
          <button
            type="button"
            onClick={handleLocalTest}
            disabled={!model.weights?.fc1_weight}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#B9F046] px-3.5 py-2 text-xs font-extrabold text-[#0A0B0D] hover:bg-[#A3E635] disabled:opacity-40 cursor-pointer"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span>Test Exported Model</span>
          </button>
          {onDispatchRemoteTest && (
            <button
              type="button"
              onClick={() => {
                const vec = featureInput
                  .split(",")
                  .map((s) => Number(s.trim()))
                  .map((n) => (Number.isFinite(n) ? n : 0));
                onDispatchRemoteTest(vec, model);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#153026] bg-white px-3 py-2 text-xs font-bold text-[#153026] hover:bg-[#ECFDF5] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Verify on Mesh GPU</span>
            </button>
          )}
        </div>
      </div>

      {prediction && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#0F172A] px-3.5 py-2.5 font-mono text-xs text-white">
          <span>
            Prediction Class: <b className="text-[#B9F046]">{prediction.label}</b> · Confidence:{" "}
            <b>{(prediction.probability * 100).toFixed(2)}%</b>
          </span>
          <span className="text-[#94A3B8]">Forward pass: {prediction.latencyMs}ms</span>
        </div>
      )}
    </div>
  );
}
