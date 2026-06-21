import { describe, expect, it } from 'vitest';
import { getSplatAt } from '@/pop/bridge/BaseSplatTable';
import { parsePlyHeader, parsePlySplatTable } from '@/pop/bridge/parsers/PlySplatParser';

const encoder = new TextEncoder();

describe('PlySplatParser', () => {
  it('parses an ASCII PLY header', () => {
    const buffer = encoder.encode(`ply
format ascii 1.0
element vertex 1
property float x
property float y
property float z
end_header
0 0 0
`).buffer;

    expect(parsePlyHeader(buffer)).toMatchObject({
      format: 'ascii',
      vertexCount: 1,
    });
  });

  it('parses ASCII 3DGS properties into BaseSplatTable', () => {
    const buffer = encoder.encode(`ply
format ascii 1.0
element vertex 2
property float x
property float y
property float z
property float opacity
property float scale_0
property float scale_1
property float scale_2
property float rot_0
property float rot_1
property float rot_2
property float rot_3
property uchar red
property uchar green
property uchar blue
end_header
1 2 3 0.8 0.1 0.2 0.3 0 0 0 1 255 128 0
4 5 6 0.25 0.4 0.5 0.6 0 0 0 1 0 255 64
`).buffer;

    const table = parsePlySplatTable(buffer, 'fixture.ply');

    expect(table.count).toBe(2);
    expect(getSplatAt(table, 0)).toMatchObject({
      center: [1, 2, 3],
      opacity: 0.800000011920929,
    });
    expect([...table.colors.slice(0, 4)]).toEqual([1, 0.501960813999176, 0, 0.800000011920929]);
  });

  it('uses fallbacks for missing splat attributes', () => {
    const buffer = encoder.encode(`ply
format ascii 1.0
element vertex 1
property float x
property float y
property float z
end_header
1 2 3
`).buffer;

    const splat = getSplatAt(parsePlySplatTable(buffer), 0);

    expect(splat.scale[0]).toBeCloseTo(0.01);
    expect(splat.scale[1]).toBeCloseTo(0.01);
    expect(splat.scale[2]).toBeCloseTo(0.01);
    expect(splat.rotation).toEqual([0, 0, 0, 1]);
    expect(splat.opacity).toBe(1);
  });

  it('parses binary little endian PLY vertices', () => {
    const header = encoder.encode(`ply
format binary_little_endian 1.0
element vertex 1
property float x
property float y
property float z
property uchar red
property uchar green
property uchar blue
end_header
`);
    const body = new ArrayBuffer(15);
    const view = new DataView(body);
    view.setFloat32(0, 7, true);
    view.setFloat32(4, 8, true);
    view.setFloat32(8, 9, true);
    view.setUint8(12, 10);
    view.setUint8(13, 20);
    view.setUint8(14, 30);
    const combined = new Uint8Array(header.length + body.byteLength);
    combined.set(header, 0);
    combined.set(new Uint8Array(body), header.length);

    const splat = getSplatAt(parsePlySplatTable(combined.buffer), 0);

    expect(splat.center).toEqual([7, 8, 9]);
    expect(splat.color[0]).toBeCloseTo(10 / 255);
  });
});
