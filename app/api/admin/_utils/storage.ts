import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { readDocument, writeDocument } from '../../../lib/database';
import { requireAdmin } from './authorize';
import {
  BlobVersionConflictError,
  getBlobEtag,
  isBlobConditionalWriteConflict,
  withBlobWriteLock,
} from './blobConcurrency';

const requiredR2Envs = [
  'R2_BUCKET_NAME',
  'R2_ENDPOINT',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
];

export function getR2Env() {
  if (process.env.CONTENT_STORE === 'spaces' && process.env.STORAGE_PROVIDER !== 'spaces') {
    throw new Error('CONTENT_STORE=spaces requires STORAGE_PROVIDER=spaces');
  }
  if (process.env.STORAGE_PROVIDER === 'spaces') {
    return {
      bucket: process.env.SPACES_BUCKET,
      endpoint: process.env.SPACES_ENDPOINT,
      accessKeyId: process.env.SPACES_ACCESS_KEY_ID,
      secretAccessKey: process.env.SPACES_SECRET_ACCESS_KEY,
      publicUrl: process.env.SPACES_PUBLIC_URL,
      sessionToken: undefined,
    };
  }
  const endpoint = process.env.R2_ENDPOINT || process.env.R2_URL;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
  const publicUrl =
    process.env.R2_PUBLIC_URL ||
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
    process.env.R2_CUSTOM_DOMAIN;

  return {
    bucket: process.env.R2_BUCKET_NAME,
    endpoint,
    accessKeyId,
    secretAccessKey,
    publicUrl,
    sessionToken: process.env.R2_SESSION_TOKEN,
  };
}

export function getMissingR2EnvVars() {
  const { bucket, endpoint, accessKeyId, secretAccessKey } = getR2Env();
  if (process.env.STORAGE_PROVIDER === 'spaces') {
    return [!bucket && 'SPACES_BUCKET', !endpoint && 'SPACES_ENDPOINT', !accessKeyId && 'SPACES_ACCESS_KEY_ID', !secretAccessKey && 'SPACES_SECRET_ACCESS_KEY'].filter(Boolean) as string[];
  }

  return requiredR2Envs.filter((name) => {
    if (name === 'R2_BUCKET_NAME') return !bucket;
    if (name === 'R2_ENDPOINT') return !endpoint;
    if (name === 'R2_ACCESS_KEY_ID') return !accessKeyId;
    if (name === 'R2_SECRET_ACCESS_KEY') return !secretAccessKey;
    return false;
  });
}

export function buildPublicObjectUrl(pathname: string) {
  const { publicUrl, bucket, endpoint } = getR2Env();
  const cleanPathname = pathname.replace(/^\/+/, '');
  if (process.env.STORAGE_PROVIDER === 'spaces' && !publicUrl) {
    return `/media/${cleanPathname.split('/').map(encodeURIComponent).join('/')}`;
  }

  if (publicUrl) {
    return `${publicUrl.replace(/\/$/, '')}/${cleanPathname}`;
  }

  if (!endpoint) {
    return cleanPathname;
  }

  try {
    const url = new URL(endpoint);
    const hostname = url.hostname;
    if (hostname.endsWith('.r2.cloudflarestorage.com')) {
      if (bucket && hostname.startsWith(`${bucket}.`)) {
        return `${url.origin}/${cleanPathname}`;
      }
      if (bucket) {
        return `${url.protocol}//${bucket}.${hostname}/${cleanPathname}`;
      }
    }
  } catch {
    // ignore malformed endpoint and fall back to base URL
  }

  return `${endpoint.replace(/\/$/, '')}/${cleanPathname}`;
}

function hasR2() {
  return getMissingR2EnvVars().length === 0;
}

export function normalizeS3ConditionalEtag(etag: string) {
  return etag.startsWith('"') && etag.endsWith('"') ? etag.slice(1, -1) : etag;
}

export function getS3Client() {
  if (process.env.NODE_ENV !== 'production' && process.env.ALLOW_REMOTE_STORAGE_IN_DEVELOPMENT !== 'true') return null;
  const { bucket, endpoint, accessKeyId, secretAccessKey, sessionToken } = getR2Env();
  if (!bucket || !endpoint || !accessKeyId || !secretAccessKey) return null;
  return new S3Client({
    endpoint,
    region: process.env.STORAGE_PROVIDER === 'spaces' ? (process.env.SPACES_REGION || 'sgp1') : 'auto',
    credentials: { accessKeyId, secretAccessKey, sessionToken },
    forcePathStyle: true,
  });
}

function isMissingObjectError(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as {
    name?: unknown;
    Code?: unknown;
    code?: unknown;
    $metadata?: { httpStatusCode?: unknown };
  };

  if (candidate.name === 'NoSuchBucket' || candidate.Code === 'NoSuchBucket' || candidate.code === 'NoSuchBucket') {
    return false;
  }

  return (
    candidate.name === 'NoSuchKey' ||
    candidate.Code === 'NoSuchKey' ||
    candidate.code === 'NoSuchKey' ||
    (candidate.name === 'NotFound' &&
      candidate.$metadata?.httpStatusCode === 404)
  );
}

async function streamToString(body: unknown): Promise<string> {
  if (!body) throw new Error('R2 returned an empty object body');
  if (typeof body === 'string') return body;
  if (typeof (body as any).text === 'function') return await (body as any).text();
  if (typeof (body as any).arrayBuffer === 'function') {
    const buffer = await (body as any).arrayBuffer();
    return new TextDecoder().decode(buffer);
  }
  if (typeof (body as any).getReader === 'function') {
    const reader = (body as any).getReader();
    const chunks: Uint8Array[] = [];
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const merged = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    return new TextDecoder().decode(merged);
  }
  if (body && typeof (body as any).on === 'function') {
    return await new Promise<string>((resolve, reject) => {
      const chunks: Uint8Array[] = [];
      const stream = body as any;
      stream.on('data', (chunk: Uint8Array | string) => {
        if (typeof chunk === 'string') chunks.push(new TextEncoder().encode(chunk));
        else chunks.push(chunk);
      });
      stream.on('end', () => {
        const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
        const merged = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of chunks) {
          merged.set(chunk, offset);
          offset += chunk.length;
        }
        resolve(new TextDecoder().decode(merged));
      });
      stream.on('error', reject);
    });
  }
  throw new Error('Unsupported response body type');
}

export async function readBlobJsonWithVersion(
  blobName: string,
  localJsonPath: string,
): Promise<{ value: unknown; etag: string; storageEtag?: string; objectExists?: boolean }> {
  if (process.env.CONTENT_STORE === 'postgres' && (process.env.NODE_ENV === 'production' || process.env.ALLOW_REMOTE_STORAGE_IN_DEVELOPMENT === 'true')) {
    const value = await readDocument(blobName);
    return { value, etag: getBlobEtag(value) };
  }
  const client = getS3Client();
  if (client) {
    const { bucket } = getR2Env();
    try {
      const result = await client.send(
        new GetObjectCommand({
          Bucket: bucket!,
          Key: `config/${blobName}.json`,
        }),
      );
      const raw = await streamToString(result.Body);
      if (!raw.trim()) throw new Error(`R2 object config/${blobName}.json is empty`);
      const value = JSON.parse(raw);
      return { value, etag: getBlobEtag(value), storageEtag: result.ETag, objectExists: true };
    } catch (error) {
      if (isMissingObjectError(error)) return { value: null, etag: getBlobEtag(null), objectExists: false };
      throw error;
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    const { promises: fs } = await import('fs');
    const path = await import('path');
    let raw: string;
    try {
      raw = await fs.readFile(path.join(process.cwd(), localJsonPath), 'utf8');
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        return { value: null, etag: getBlobEtag(null) };
      }
      throw error;
    }
    if (!raw.trim()) throw new Error(`Local JSON file ${localJsonPath} is empty`);
    const value = JSON.parse(raw);
    return { value, etag: getBlobEtag(value) };
  }

  throw new Error(
    'Object storage is not configured. Set the required storage provider, bucket, endpoint, and credentials.',
  );
}

export async function readBlobJson(blobName: string, localJsonPath: string): Promise<unknown> {
  return (await readBlobJsonWithVersion(blobName, localJsonPath)).value;
}

export async function writeBlobJson(
  blobName: string,
  localJsonPath: string,
  body: unknown,
  expectedEtag: string | null,
): Promise<string> {
  await requireAdmin();
  return withBlobWriteLock(
    `config/${blobName}.json`,
    expectedEtag,
    async () => {
      const current = await readBlobJsonWithVersion(blobName, localJsonPath);
      return {
        etag: current.etag,
        objectExists: current.objectExists,
        storageEtag: current.storageEtag,
      };
    },
    async (version) => {
      if (process.env.CONTENT_STORE === 'postgres' && (process.env.NODE_ENV === 'production' || process.env.ALLOW_REMOTE_STORAGE_IN_DEVELOPMENT === 'true')) {
        await writeDocument(blobName, body);
        return getBlobEtag(body);
      }

      const client = getS3Client();
      if (client) {
        const { bucket } = getR2Env();
        if (process.env.CONTENT_STORE === 'spaces') {
          try {
            const previous = await client.send(new GetObjectCommand({ Bucket: bucket!, Key: `config/${blobName}.json` }));
            await client.send(new PutObjectCommand({
              Bucket: bucket!, Key: `revisions/${blobName}/${Date.now()}-${crypto.randomUUID()}.json`,
              Body: await streamToString(previous.Body), ContentType: 'application/json', ACL: 'private',
            }));
          } catch (error) { if (!isMissingObjectError(error)) throw error; }
        }
        const conditions: { IfMatch?: string; IfNoneMatch?: string } = {};
        if (process.env.CONTENT_STORE === 'spaces') {
          if (version.objectExists === true) {
            if (!version.storageEtag) throw new Error('Spaces did not return an object version; refusing an unsafe content save.');
            conditions.IfMatch = normalizeS3ConditionalEtag(version.storageEtag);
          } else if (version.objectExists === false) {
            conditions.IfNoneMatch = '*';
          } else {
            throw new Error('Spaces object existence could not be verified; refusing an unsafe content save.');
          }
        }
        try {
          await client.send(
            new PutObjectCommand({
              Bucket: bucket!,
              Key: `config/${blobName}.json`,
              Body: JSON.stringify(body),
              ContentType: 'application/json; charset=utf-8',
              ACL: 'private',
              ...conditions,
            }),
          );
        } catch (error) {
          if (process.env.CONTENT_STORE === 'spaces' && isBlobConditionalWriteConflict(error)) {
            throw new BlobVersionConflictError();
          }
          throw error;
        }
        return getBlobEtag(body);
      }

      if (process.env.NODE_ENV !== 'production') {
        const { promises: fs } = await import('fs');
        const path = await import('path');
        await fs.writeFile(path.join(process.cwd(), localJsonPath), JSON.stringify(body, null, 2));
        return getBlobEtag(body);
      }

      throw new Error(
        'Object storage is not configured. Set the required storage provider, bucket, endpoint, and credentials.',
      );
    },
  );
}
