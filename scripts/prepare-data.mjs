import fs from 'node:fs';
import path from 'node:path';

const SOURCE_JSON =
  'C:/Users/Administrator/.gemini/antigravity/brain/7bc26446-ccba-4cd9-a47f-9a3138cddb6e/scratch/extracted/apnacollege-scraper/data/complete-data.json';

const PUBLIC_DIR = path.resolve('public');
const DATA_DIR = path.join(PUBLIC_DIR, 'data');
const BATCHES_DIR = path.join(DATA_DIR, 'batches');
const THUMBS_DIR = path.join(PUBLIC_DIR, 'thumbnails');

fs.mkdirSync(BATCHES_DIR, { recursive: true });
fs.mkdirSync(THUMBS_DIR, { recursive: true });

console.log('Reading complete-data.json...');
const raw = JSON.parse(fs.readFileSync(SOURCE_JSON, 'utf8'));

const catalogBatches = [];
const searchIndex = [];

let totalBytesBatches = 0;

for (const batch of raw.batches || []) {
  let thumbnail = batch.thumbnail || null;

  // Extract inline base64 data URI thumbnails to static files
  if (typeof thumbnail === 'string' && thumbnail.startsWith('data:image/')) {
    const match = thumbnail.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (match) {
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const fileName = `${batch.batchId}.${ext}`;
      fs.writeFileSync(path.join(THUMBS_DIR, fileName), Buffer.from(match[2], 'base64'));
      thumbnail = `./thumbnails/${fileName}`;
    }
  }

  catalogBatches.push({
    batchId: batch.batchId,
    batchName: batch.batchName,
    category: batch.category || 'Uncategorized',
    learningTrack: batch.learningTrack || 'General',
    batchUrl: batch.batchUrl || null,
    thumbnail,
    accessStatus: batch.accessStatus || 'public',
    displayedTotalModules: batch.displayedTotalModules ?? batch.totalModules,
    displayedTotalLessons: batch.displayedTotalLessons ?? batch.totalLessons,
    totalModules: batch.totalModules,
    totalLessons: batch.totalLessons,
    totalVideos: batch.totalVideos,
    totalPDFs: batch.totalPDFs,
  });

  // Compact per-batch JSON
  const compactModules = (batch.modules || []).map((mod, mIdx) => {
    const compactLessons = (mod.lessons || []).map((les) => {
      searchIndex.push([
        batch.batchId,
        mIdx,
        les.lessonId,
        les.title,
        les.type === 'pdf' ? 1 : 0,
      ]);

      if (les.type === 'pdf') {
        return {
          id: les.lessonId,
          t: les.title,
          o: les.order,
          k: 'pdf',
          s: les.availabilityStatus,
          u: les.lessonUrl || null,
          doc: les.document
            ? {
                id: les.document.id || null,
                url: les.document.url || null,
                preview: les.document.previewUrl || les.document.url || null,
                dl: les.document.downloadUrl || null,
                file: les.document.fileName || null,
                reason: les.document.status === 'unavailable' ? les.document.reason : null,
              }
            : null,
        };
      }

      return {
        id: les.lessonId,
        t: les.title,
        o: les.order,
        k: 'video',
        s: les.availabilityStatus,
        u: les.lessonUrl || null,
        vid: les.video
          ? {
              src: les.video.src || null,
              reason: les.video.status === 'unavailable' ? les.video.reason : null,
            }
          : null,
      };
    });

    return {
      id: mod.moduleId,
      name: mod.moduleName,
      order: mod.order,
      total: mod.totalLessons,
      videos: mod.totalVideos,
      pdfs: mod.totalPDFs,
      lessons: compactLessons,
    };
  });

  const batchPayload = {
    batchId: batch.batchId,
    batchName: batch.batchName,
    category: batch.category || 'Uncategorized',
    learningTrack: batch.learningTrack || 'General',
    thumbnail,
    totalModules: batch.totalModules,
    totalLessons: batch.totalLessons,
    totalVideos: batch.totalVideos,
    totalPDFs: batch.totalPDFs,
    modules: compactModules,
  };

  const outFile = path.join(BATCHES_DIR, `${batch.batchId}.json`);
  const jsonStr = JSON.stringify(batchPayload);
  fs.writeFileSync(outFile, jsonStr);
  totalBytesBatches += jsonStr.length;
}

const categories = [...new Set(catalogBatches.map((b) => b.category))];
const tracks = [...new Set(catalogBatches.map((b) => b.learningTrack))];

const catalog = {
  source: raw.source,
  scrapedAt: raw.scrapedAt,
  summary: raw.summary,
  displayedCounters: raw.displayedCounters || null,
  categories,
  tracks,
  discrepancies: raw.discrepancies || [],
  batches: catalogBatches,
};

const catalogStr = JSON.stringify(catalog);
fs.writeFileSync(path.join(DATA_DIR, 'catalog.json'), catalogStr);

const searchStr = JSON.stringify(searchIndex);
fs.writeFileSync(path.join(DATA_DIR, 'search-index.json'), searchStr);

console.log('Done!');
console.log(`catalog.json: ${(catalogStr.length / 1024).toFixed(1)} KB`);
console.log(`search-index.json: ${(searchStr.length / 1024 / 1024).toFixed(2)} MB (${searchIndex.length} lessons)`);
console.log(`batches/*.json (${catalogBatches.length} files): ${(totalBytesBatches / 1024 / 1024).toFixed(2)} MB total`);
