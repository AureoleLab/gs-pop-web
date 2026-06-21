import {
  createBaseSplatTableFromArrays,
  type BaseSplatTable,
} from '@/pop/bridge/BaseSplatTable';

export type PlyFormat = 'ascii' | 'binary_little_endian';
export type PlyScalarType =
  | 'char'
  | 'uchar'
  | 'short'
  | 'ushort'
  | 'int'
  | 'uint'
  | 'float'
  | 'double';

export type PlyProperty = {
  readonly name: string;
  readonly type: PlyScalarType;
};

export type PlyHeader = {
  readonly format: PlyFormat;
  readonly vertexCount: number;
  readonly properties: readonly PlyProperty[];
  readonly headerLength: number;
};

const TEXT_DECODER = new TextDecoder();
const SH_C0 = 0.28209479177387814;

export type PlySplatParseOptions = {
  readonly maxSplats?: number;
};

export function parsePlySplatTable(
  buffer: ArrayBuffer,
  name = 'ply splats',
  options: PlySplatParseOptions = {},
): BaseSplatTable {
  const header = parsePlyHeader(buffer);

  if (header.format === 'ascii') {
    return parseAsciiPly(buffer, header, name);
  }

  return parseBinaryLittleEndianPly(buffer, header, name, options.maxSplats);
}

export function parsePlyHeader(buffer: ArrayBuffer): PlyHeader {
  const bytes = new Uint8Array(buffer);
  const endToken = new TextEncoder().encode('end_header');
  const endIndex = findByteSequence(bytes, endToken);

  if (endIndex < 0) {
    throw new Error('Invalid PLY: missing end_header.');
  }

  let headerLength = endIndex + endToken.length;

  while (headerLength < bytes.length && (bytes[headerLength] === 10 || bytes[headerLength] === 13)) {
    headerLength += 1;
  }

  const headerText = TEXT_DECODER.decode(bytes.slice(0, headerLength));
  const lines = headerText.split(/\r?\n/).map((line) => line.trim());

  if (lines[0] !== 'ply') {
    throw new Error('Invalid PLY: first line must be ply.');
  }

  const formatLine = lines.find((line) => line.startsWith('format '));
  const format = parseFormat(formatLine);
  let vertexCount = 0;
  const properties: PlyProperty[] = [];
  let inVertexElement = false;

  for (const line of lines) {
    const parts = line.split(/\s+/);

    if (parts[0] === 'element') {
      inVertexElement = parts[1] === 'vertex';

      if (inVertexElement) {
        vertexCount = Number(parts[2]);
      }

      continue;
    }

    if (inVertexElement && parts[0] === 'property') {
      if (parts[1] === 'list') {
        throw new Error('PLY vertex list properties are not supported for splat parsing.');
      }

      properties.push({
        type: parseScalarType(parts[1]),
        name: parts[2],
      });
    }
  }

  if (!Number.isInteger(vertexCount) || vertexCount < 0) {
    throw new Error('Invalid PLY: vertex count is missing or invalid.');
  }

  return {
    format,
    vertexCount,
    properties,
    headerLength,
  };
}

function parseAsciiPly(buffer: ArrayBuffer, header: PlyHeader, name: string) {
  const body = TEXT_DECODER.decode(new Uint8Array(buffer, header.headerLength));
  const rows = body.trim().length > 0 ? body.trim().split(/\r?\n/) : [];
  const tableArrays = createEmptyArrays(header.vertexCount);

  for (let index = 0; index < header.vertexCount; index += 1) {
    const values = rows[index]?.trim().split(/\s+/).map(Number) ?? [];
    writeSplat(index, tableArrays, propertyMapFromValues(header.properties, values));
  }

  return createBaseSplatTableFromArrays(tableArrays, {
    kind: 'parsed',
    name,
    notes: [`Parsed ${header.format} PLY.`],
  });
}

function parseBinaryLittleEndianPly(
  buffer: ArrayBuffer,
  header: PlyHeader,
  name: string,
  maxSplats?: number,
) {
  if (header.properties.every((property) => property.type === 'float')) {
    return parseBinaryFloatPly(buffer, header, name, maxSplats);
  }

  const view = new DataView(buffer, header.headerLength);
  const tableArrays = createEmptyArrays(header.vertexCount);
  let byteOffset = 0;

  for (let index = 0; index < header.vertexCount; index += 1) {
    const values = new Map<string, number>();

    for (const property of header.properties) {
      const read = readScalar(view, byteOffset, property.type);
      values.set(property.name, read.value);
      byteOffset += read.bytes;
    }

    writeSplat(index, tableArrays, values);
  }

  return createBaseSplatTableFromArrays(tableArrays, {
    kind: 'parsed',
    name,
    notes: [`Parsed ${header.format} PLY.`],
  });
}

function parseBinaryFloatPly(
  buffer: ArrayBuffer,
  header: PlyHeader,
  name: string,
  maxSplats?: number,
) {
  const view = new DataView(buffer, header.headerLength);
  const targetCount = Math.min(header.vertexCount, sanitizeMaxSplats(maxSplats, header.vertexCount));
  const tableArrays = createEmptyArrays(targetCount);
  const stride = header.properties.length * 4;
  const sampleStride = header.vertexCount / Math.max(targetCount, 1);
  const propertyIndices = createPropertyIndexLookup(header.properties);
  const xIndex = propertyIndices.get('x') ?? -1;
  const yIndex = propertyIndices.get('y') ?? -1;
  const zIndex = propertyIndices.get('z') ?? -1;
  const opacityIndex = propertyIndices.get('opacity') ?? propertyIndices.get('alpha') ?? -1;
  const scale0Index = propertyIndices.get('scale_0') ?? -1;
  const scale1Index = propertyIndices.get('scale_1') ?? -1;
  const scale2Index = propertyIndices.get('scale_2') ?? -1;
  const rot0Index = propertyIndices.get('rot_0') ?? -1;
  const rot1Index = propertyIndices.get('rot_1') ?? -1;
  const rot2Index = propertyIndices.get('rot_2') ?? -1;
  const rot3Index = propertyIndices.get('rot_3') ?? -1;
  const redIndex = propertyIndices.get('red') ?? -1;
  const greenIndex = propertyIndices.get('green') ?? -1;
  const blueIndex = propertyIndices.get('blue') ?? -1;
  const fdc0Index = propertyIndices.get('f_dc_0') ?? -1;
  const fdc1Index = propertyIndices.get('f_dc_1') ?? -1;
  const fdc2Index = propertyIndices.get('f_dc_2') ?? -1;

  for (let index = 0; index < targetCount; index += 1) {
    const sourceIndex =
      targetCount === header.vertexCount ? index : Math.min(Math.floor(index * sampleStride), header.vertexCount - 1);
    const baseByteOffset = sourceIndex * stride;
    const vec3Offset = index * 3;
    const vec4Offset = index * 4;
    const opacity = normalizeOpacity(readFloatProperty(view, baseByteOffset, opacityIndex, 1));
    const rot0 = readFloatProperty(view, baseByteOffset, rot0Index, 0);
    const rot1 = readFloatProperty(view, baseByteOffset, rot1Index, 0);
    const rot2 = readFloatProperty(view, baseByteOffset, rot2Index, 0);
    const rot3 = readFloatProperty(view, baseByteOffset, rot3Index, 1);
    const rotationLength = Math.hypot(rot0, rot1, rot2, rot3);
    const rotationScale = rotationLength > 0.000001 ? 1 / rotationLength : 0;

    tableArrays.centers[vec3Offset] = readFloatProperty(view, baseByteOffset, xIndex, 0);
    tableArrays.centers[vec3Offset + 1] = readFloatProperty(view, baseByteOffset, yIndex, 0);
    tableArrays.centers[vec3Offset + 2] = readFloatProperty(view, baseByteOffset, zIndex, 0);
    tableArrays.scales[vec3Offset] = normalizeScale(readOptionalFloatProperty(view, baseByteOffset, scale0Index));
    tableArrays.scales[vec3Offset + 1] = normalizeScale(readOptionalFloatProperty(view, baseByteOffset, scale1Index));
    tableArrays.scales[vec3Offset + 2] = normalizeScale(readOptionalFloatProperty(view, baseByteOffset, scale2Index));
    tableArrays.rotations[vec4Offset] = rotationLength > 0.000001 ? rot0 * rotationScale : 0;
    tableArrays.rotations[vec4Offset + 1] = rotationLength > 0.000001 ? rot1 * rotationScale : 0;
    tableArrays.rotations[vec4Offset + 2] = rotationLength > 0.000001 ? rot2 * rotationScale : 0;
    tableArrays.rotations[vec4Offset + 3] = rotationLength > 0.000001 ? rot3 * rotationScale : 1;

    if (redIndex >= 0 || greenIndex >= 0 || blueIndex >= 0) {
      tableArrays.colors[vec4Offset] = normalizeByteColor(readFloatProperty(view, baseByteOffset, redIndex, 255));
      tableArrays.colors[vec4Offset + 1] = normalizeByteColor(readFloatProperty(view, baseByteOffset, greenIndex, 255));
      tableArrays.colors[vec4Offset + 2] = normalizeByteColor(readFloatProperty(view, baseByteOffset, blueIndex, 255));
    } else {
      tableArrays.colors[vec4Offset] = normalizeDcColor(readFloatProperty(view, baseByteOffset, fdc0Index, 0));
      tableArrays.colors[vec4Offset + 1] = normalizeDcColor(readFloatProperty(view, baseByteOffset, fdc1Index, 0));
      tableArrays.colors[vec4Offset + 2] = normalizeDcColor(readFloatProperty(view, baseByteOffset, fdc2Index, 0));
    }

    tableArrays.colors[vec4Offset + 3] = opacity;
    tableArrays.opacities[index] = opacity;
    tableArrays.seeds[index] = ((sourceIndex * 16807) % 2147483647) / 2147483647;
    tableArrays.active[index] = 1;
  }

  return createBaseSplatTableFromArrays(tableArrays, {
    kind: 'parsed',
    name,
    notes: [
      targetCount === header.vertexCount
        ? `Parsed ${header.format} PLY with binary float fast path.`
        : `Parsed sampled ${targetCount} / ${header.vertexCount} splats with binary float fast path.`,
    ],
  });
}

function sanitizeMaxSplats(maxSplats: number | undefined, fallback: number): number {
  return typeof maxSplats === 'number' && Number.isInteger(maxSplats) && maxSplats > 0
    ? maxSplats
    : fallback;
}

function createPropertyIndexLookup(properties: readonly PlyProperty[]) {
  const lookup = new Map<string, number>();

  for (let index = 0; index < properties.length; index += 1) {
    lookup.set(properties[index].name, index);
  }

  return lookup;
}

function readFloatProperty(view: DataView, baseByteOffset: number, propertyIndex: number, fallback: number) {
  return propertyIndex >= 0 ? view.getFloat32(baseByteOffset + propertyIndex * 4, true) : fallback;
}

function readOptionalFloatProperty(view: DataView, baseByteOffset: number, propertyIndex: number) {
  return propertyIndex >= 0 ? view.getFloat32(baseByteOffset + propertyIndex * 4, true) : undefined;
}

type MutableSplatArrays = {
  centers: Float32Array;
  scales: Float32Array;
  rotations: Float32Array;
  colors: Float32Array;
  opacities: Float32Array;
  seeds: Float32Array;
  active: Uint8Array;
};

function createEmptyArrays(count: number): MutableSplatArrays {
  return {
    centers: new Float32Array(count * 3),
    scales: new Float32Array(count * 3),
    rotations: new Float32Array(count * 4),
    colors: new Float32Array(count * 4),
    opacities: new Float32Array(count),
    seeds: new Float32Array(count),
    active: new Uint8Array(count),
  };
}

function writeSplat(index: number, arrays: MutableSplatArrays, values: Map<string, number>) {
  const vec3Offset = index * 3;
  const vec4Offset = index * 4;
  const opacity = normalizeOpacity(values.get('opacity') ?? values.get('alpha') ?? 1);
  const color = readColor(values);

  arrays.centers.set(
    [
      values.get('x') ?? 0,
      values.get('y') ?? 0,
      values.get('z') ?? 0,
    ],
    vec3Offset,
  );
  arrays.scales.set(
    [
      normalizeScale(values.get('scale_0')),
      normalizeScale(values.get('scale_1')),
      normalizeScale(values.get('scale_2')),
    ],
    vec3Offset,
  );
  arrays.rotations.set(
    normalizeQuaternion([
      values.get('rot_0') ?? 0,
      values.get('rot_1') ?? 0,
      values.get('rot_2') ?? 0,
      values.get('rot_3') ?? 1,
    ]),
    vec4Offset,
  );
  arrays.colors.set([color[0], color[1], color[2], opacity], vec4Offset);
  arrays.opacities[index] = opacity;
  arrays.seeds[index] = ((index * 16807) % 2147483647) / 2147483647;
  arrays.active[index] = 1;
}

function readColor(values: Map<string, number>): [number, number, number] {
  const red = values.get('red');
  const green = values.get('green');
  const blue = values.get('blue');

  if (red !== undefined || green !== undefined || blue !== undefined) {
    return [
      normalizeByteColor(red ?? 255),
      normalizeByteColor(green ?? 255),
      normalizeByteColor(blue ?? 255),
    ];
  }

  return [
    normalizeDcColor(values.get('f_dc_0') ?? 0),
    normalizeDcColor(values.get('f_dc_1') ?? 0),
    normalizeDcColor(values.get('f_dc_2') ?? 0),
  ];
}

function normalizeByteColor(value: number) {
  return clamp01(value > 1 ? value / 255 : value);
}

function normalizeDcColor(value: number) {
  return clamp01(0.5 + value * SH_C0);
}

function normalizeOpacity(value: number) {
  if (value >= 0 && value <= 1) {
    return value;
  }

  return 1 / (1 + Math.exp(-value));
}

function normalizeScale(value: number | undefined) {
  if (value === undefined) {
    return 0.01;
  }

  return value <= 0 ? Math.exp(value) : value;
}

function normalizeQuaternion(value: [number, number, number, number]): [number, number, number, number] {
  const length = Math.hypot(value[0], value[1], value[2], value[3]);

  if (length <= 0.000001) {
    return [0, 0, 0, 1];
  }

  return [value[0] / length, value[1] / length, value[2] / length, value[3] / length];
}

function propertyMapFromValues(properties: readonly PlyProperty[], rawValues: readonly number[]) {
  const values = new Map<string, number>();

  for (let index = 0; index < properties.length; index += 1) {
    values.set(properties[index].name, rawValues[index] ?? 0);
  }

  return values;
}

function readScalar(view: DataView, byteOffset: number, type: PlyScalarType) {
  switch (type) {
    case 'char':
      return { value: view.getInt8(byteOffset), bytes: 1 };
    case 'uchar':
      return { value: view.getUint8(byteOffset), bytes: 1 };
    case 'short':
      return { value: view.getInt16(byteOffset, true), bytes: 2 };
    case 'ushort':
      return { value: view.getUint16(byteOffset, true), bytes: 2 };
    case 'int':
      return { value: view.getInt32(byteOffset, true), bytes: 4 };
    case 'uint':
      return { value: view.getUint32(byteOffset, true), bytes: 4 };
    case 'float':
      return { value: view.getFloat32(byteOffset, true), bytes: 4 };
    case 'double':
      return { value: view.getFloat64(byteOffset, true), bytes: 8 };
  }
}

function parseFormat(formatLine: string | undefined): PlyFormat {
  if (formatLine?.startsWith('format ascii ')) {
    return 'ascii';
  }

  if (formatLine?.startsWith('format binary_little_endian ')) {
    return 'binary_little_endian';
  }

  throw new Error(`Unsupported PLY format: ${formatLine ?? 'missing format'}.`);
}

function parseScalarType(type: string | undefined): PlyScalarType {
  const scalarTypes = new Set<PlyScalarType>([
    'char',
    'uchar',
    'short',
    'ushort',
    'int',
    'uint',
    'float',
    'double',
  ]);

  if (scalarTypes.has(type as PlyScalarType)) {
    return type as PlyScalarType;
  }

  throw new Error(`Unsupported PLY property type: ${type ?? 'missing type'}.`);
}

function findByteSequence(bytes: Uint8Array, sequence: Uint8Array) {
  for (let index = 0; index <= bytes.length - sequence.length; index += 1) {
    let matches = true;

    for (let offset = 0; offset < sequence.length; offset += 1) {
      if (bytes[index + offset] !== sequence[offset]) {
        matches = false;
        break;
      }
    }

    if (matches) {
      return index;
    }
  }

  return -1;
}

function clamp01(value: number) {
  return Math.min(Math.max(value, 0), 1);
}
