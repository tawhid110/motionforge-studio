import { validateProjectPayload } from '../../shared/storage/projectValidation';
import type { Project } from '../../shared/types/project';

type ShareTransformStream = {
  readable: ReadableStream<Uint8Array>;
  writable: WritableStream<BufferSource>;
};

async function transformBytes(bytes: Uint8Array, stream: ShareTransformStream): Promise<Uint8Array> {
  const output = new Response(stream.readable).arrayBuffer();
  const writer = stream.writable.getWriter();
  const input = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(input).set(bytes);
  await writer.write(input);
  await writer.close();
  return new Uint8Array(await output);
}

export function encodeBytesBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 8192;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeBytesBase64Url(encoded: string): Uint8Array {
  if (!encoded || !/^[A-Za-z0-9_-]+$/.test(encoded)) {
    throw new Error('Shared project data is malformed or truncated.');
  }
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error('Shared project data is malformed or truncated.');
  }
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export async function encodeProjectShare(project: Project): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(project));
  if (typeof CompressionStream === 'function' && typeof DecompressionStream === 'function') {
    const compressed = await transformBytes(bytes, new CompressionStream('gzip'));
    return `#share=gz.${encodeBytesBase64Url(compressed)}`;
  }
  return `#share=b64.${encodeBytesBase64Url(bytes)}`;
}

export async function decodeProjectShare(hash: string): Promise<Project> {
  const encoded = new URLSearchParams(hash.replace(/^#/, '')).get('share');
  if (!encoded) {
    throw new Error('This link does not contain a shared MotionForge project.');
  }

  const separator = encoded.indexOf('.');
  if (separator < 1) {
    throw new Error('Shared project link has an unsupported format.');
  }
  const format = encoded.slice(0, separator);
  const data = decodeBytesBase64Url(encoded.slice(separator + 1));
  let jsonBytes: Uint8Array;
  if (format === 'b64') {
    jsonBytes = data;
  } else if (format === 'gz') {
    if (typeof DecompressionStream !== 'function') {
      throw new Error('This browser cannot open compressed project links. Try a current browser.');
    }
    jsonBytes = await transformBytes(data, new DecompressionStream('gzip'));
  } else {
    throw new Error('Shared project link has an unsupported format.');
  }

  let payload: unknown;
  try {
    payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(jsonBytes));
  } catch {
    throw new Error('Shared project data is not valid JSON.');
  }

  let validation: ReturnType<typeof validateProjectPayload>;
  try {
    validation = validateProjectPayload(payload);
  } catch {
    throw new Error('Shared project data does not match the MotionForge schema.');
  }
  if (!validation.ok || !validation.data) {
    throw new Error(`Shared project failed validation: ${validation.errors.join(' ')}`);
  }
  return validation.data;
}
