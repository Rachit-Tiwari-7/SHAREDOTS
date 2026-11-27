import { z } from "zod";
import { WorkerStatusEnumSchema } from "./common.js";

export const GpuInfoSchema = z.object({
  vendor: z.string().min(1),
  model: z.string().min(1),
  memoryTotal: z.number().nonnegative(),
  memoryAvailable: z.number().nonnegative(),
  utilization: z.number().min(0).max(100).optional(),
  supportedBackends: z.array(z.string()),
});

export const WorkerLimitsSchema = z.object({
  cpuLimitPercent: z.number().min(1).max(100).optional(),
  memoryLimitBytes: z.number().int().positive().optional(),
  gpuEnabled: z.boolean().default(false),
});

export const WorkerCapabilitiesSchema = z.object({
  workerId: z.string().min(1),
  hostname: z.string().min(1),
  operatingSystem: z.string().min(1),
  architecture: z.string().min(1),
  cpu: z.object({
    model: z.string().min(1),
    cores: z.number().int().positive(),
    utilization: z.number().min(0).max(100),
  }),
  memory: z.object({
    total: z.number().int().positive(),
    available: z.number().int().nonnegative(),
    utilization: z.number().min(0).max(100),
  }),
  gpus: z.array(GpuInfoSchema),
  supportedRuntimes: z.array(z.string()),
  status: WorkerStatusEnumSchema,
  limits: WorkerLimitsSchema.optional(),
});

export const WorkerRegisterPayloadSchema = z.object({
  roomId: z.string().min(1),
  capabilities: WorkerCapabilitiesSchema,
  daemonVersion: z.string().default("0.1.0"),
});

export const WorkerHeartbeatPayloadSchema = z.object({
  workerId: z.string().min(1),
  roomId: z.string().min(1),
  status: WorkerStatusEnumSchema,
  cpuUtilization: z.number().min(0).max(100),
  memoryAvailable: z.number().int().nonnegative(),
  memoryUtilization: z.number().min(0).max(100),
  gpuUtilizations: z.array(z.number().min(0).max(100)).default([]),
  activeTaskIds: z.array(z.string()).default([]),
});

export const WorkerStatusPayloadSchema = z.object({
  workerId: z.string().min(1),
  roomId: z.string().min(1),
  status: WorkerStatusEnumSchema,
  reason: z.string().optional(),
});
