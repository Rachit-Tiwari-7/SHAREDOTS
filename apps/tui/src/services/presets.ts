import {
  AVAILABLE_PRESETS,
  buildCustomPythonJobSpec,
  buildPresetMatrixMultSpec,
  buildPresetMlTrainSpec,
  buildPresetMonteCarloSpec,
  buildPresetStressTestSpec,
  buildPresetWasmSpec,
  type PresetConfig,
} from "@sharedots/presets";

export { AVAILABLE_PRESETS, buildCustomPythonJobSpec, type PresetConfig };

export function buildMatrixMultJobSpec(
  options: Parameters<typeof buildPresetMatrixMultSpec>[0],
) {
  return buildPresetMatrixMultSpec({
    ...options,
    aggregationType: options.aggregationType ?? "concat-npy-rows",
  });
}

export const buildMlTrainJobSpec = buildPresetMlTrainSpec;
export const buildMonteCarloJobSpec = buildPresetMonteCarloSpec;
export const buildStressTestJobSpec = buildPresetStressTestSpec;
export const buildWasmJobSpec = buildPresetWasmSpec;
