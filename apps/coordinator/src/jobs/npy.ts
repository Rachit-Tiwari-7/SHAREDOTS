/**
 * Pure TypeScript NumPy .npy (v1.0 / v2.0) parser and vertical (row-axis) concatenator.
 * Enables bit-exact row-block matrix aggregation directly on the Coordinator without spawning Python.
 */

export interface ParsedNpy {
  descr: string;
  fortranOrder: boolean;
  shape: number[];
  data: Buffer;
}

const NPY_MAGIC = Buffer.from([0x93, 0x4e, 0x55, 0x4d, 0x50, 0x59]); // \x93NUMPY

export function parseNpy(buf: Buffer): ParsedNpy {
  if (buf.byteLength < 10 || !buf.subarray(0, 6).equals(NPY_MAGIC)) {
    throw new Error("Invalid .npy file: missing NUMPY magic header");
  }
  const major = buf.readUInt8(6);
  let headerLen: number;
  let headerOffset: number;
  if (major === 1) {
    headerLen = buf.readUInt16LE(8);
    headerOffset = 10;
  } else if (major === 2 || major === 3) {
    headerLen = buf.readUInt32LE(8);
    headerOffset = 12;
  } else {
    throw new Error(`Unsupported .npy major version: ${major}`);
  }

  const headerStr = buf.subarray(headerOffset, headerOffset + headerLen).toString("latin1");
  const descrMatch = /'descr'\s*:\s*'([^']+)'/.exec(headerStr);
  const fortranMatch = /'fortran_order'\s*:\s*(True|False)/.exec(headerStr);
  const shapeMatch = /'shape'\s*:\s*\(([^)]*)\)/.exec(headerStr);

  if (!descrMatch || !fortranMatch || !shapeMatch) {
    throw new Error(`Unable to parse .npy header: ${headerStr}`);
  }

  const shape = shapeMatch[1]!
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => Number.parseInt(s, 10));

  return {
    descr: descrMatch[1]!,
    fortranOrder: fortranMatch[1] === "True",
    shape,
    data: buf.subarray(headerOffset + headerLen),
  };
}

export function encodeNpy(descr: string, shape: number[], data: Buffer, fortranOrder = false): Buffer {
  const shapeTuple =
    shape.length === 1 ? `(${shape[0]},)` : `(${shape.join(", ")})`;
  const headerBase = `{'descr': '${descr}', 'fortran_order': ${fortranOrder ? "True" : "False"}, 'shape': ${shapeTuple}, }`;

  // Pad header so total preamble (10 + headerLen) is a multiple of 64 bytes
  const preambleLen = 10;
  const unpaddedLen = preambleLen + headerBase.length + 1; // +1 for trailing '\n'
  const padLen = (64 - (unpaddedLen % 64)) % 64;
  const header = `${headerBase}${" ".repeat(padLen)}\n`;
  const headerBuf = Buffer.from(header, "latin1");

  const prefix = Buffer.alloc(10);
  NPY_MAGIC.copy(prefix, 0);
  prefix.writeUInt8(1, 6); // v1.0
  prefix.writeUInt8(0, 7);
  prefix.writeUInt16LE(headerBuf.byteLength, 8);

  return Buffer.concat([prefix, headerBuf, data]);
}

export function concatNpyRows(blocks: Buffer[]): { buffer: Buffer; shape: number[]; descr: string } {
  if (blocks.length === 0) {
    throw new Error("Cannot concatenate zero .npy blocks");
  }
  const parsed = blocks.map(parseNpy);
  const first = parsed[0]!;
  if (first.fortranOrder) {
    throw new Error("Fortran-ordered .npy blocks are not supported for row concatenation");
  }
  if (first.shape.length < 1) {
    throw new Error("Cannot concatenate scalar .npy values along rows");
  }

  const trailingDims = first.shape.slice(1);
  let totalRows = 0;

  for (const item of parsed) {
    if (item.descr !== first.descr) {
      throw new Error(`Mismatched .npy dtype: ${item.descr} vs ${first.descr}`);
    }
    if (item.fortranOrder) {
      throw new Error("Fortran-ordered .npy block encountered");
    }
    if (
      item.shape.length !== first.shape.length ||
      item.shape.slice(1).some((dim, i) => dim !== trailingDims[i])
    ) {
      throw new Error(
        `Mismatched .npy trailing shape: (${item.shape.join(",")}) vs (${first.shape.join(",")})`,
      );
    }
    totalRows += item.shape[0]!;
  }

  const combinedShape = [totalRows, ...trailingDims];
  const combinedData = Buffer.concat(parsed.map((p) => p.data));
  return {
    buffer: encodeNpy(first.descr, combinedShape, combinedData, false),
    shape: combinedShape,
    descr: first.descr,
  };
}
