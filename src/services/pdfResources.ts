import { PdfResource } from '../types/article';

interface ArchiveSearchResponse {
  response?: {
    docs?: Array<{
      identifier?: string;
      title?: string;
    }>;
  };
}

interface ArchiveFilesResponse {
  result?: Array<{
    name?: string;
    format?: string;
  }>;
}

function getHostnameLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'External PDF';
  }
}

function getFilenameFromUrl(url: string): string {
  try {
    const pathname = new URL(url).pathname;
    const raw = pathname.split('/').pop() || 'Document.pdf';
    return decodeURIComponent(raw).replace(/[-_]+/g, ' ');
  } catch {
    return 'Reference PDF Document';
  }
}

export async function fetchVerifiedPdfResources(
  articleTitle: string,
  externalPdfUrls: string[],
  signal?: AbortSignal,
): Promise<PdfResource[]> {
  const resources: PdfResource[] = [];
  const seenUrls = new Set<string>();

  const wikiPdfUrl = `https://en.wikipedia.org/api/rest_v1/page/pdf/${encodeURIComponent(
    articleTitle.replace(/\s+/g, '_'),
  )}`;
  resources.push({
    title: `${articleTitle} (Wikipedia PDF)`,
    subtitle: 'Official downloadable PDF edition from Wikipedia',
    url: wikiPdfUrl,
    sourceLabel: 'en.wikipedia.org',
  });
  seenUrls.add(wikiPdfUrl);

  for (const pdfUrl of externalPdfUrls) {
    if (seenUrls.has(pdfUrl)) continue;
    seenUrls.add(pdfUrl);
    resources.push({
      title: getFilenameFromUrl(pdfUrl),
      subtitle: 'Referenced PDF source from Wikipedia article',
      url: pdfUrl,
      sourceLabel: getHostnameLabel(pdfUrl),
    });
  }

  try {
    const safeTitle = articleTitle.replace(/["()]/g, '').trim();
    if (safeTitle) {
      const searchUrl = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(
        `title:(${safeTitle}) AND format:(Text PDF)`,
      )}&fl[]=identifier,title&rows=2&output=json`;
      const searchRes = await fetch(searchUrl, { signal });
      if (searchRes.ok) {
        const data = (await searchRes.json()) as ArchiveSearchResponse;
        const docs = data.response?.docs || [];

        const fileChecks = await Promise.all(
          docs.map(async (doc) => {
            if (!doc.identifier) return null;
            try {
              const filesRes = await fetch(
                `https://archive.org/metadata/${encodeURIComponent(
                  doc.identifier,
                )}/files`,
                { signal },
              );
              if (!filesRes.ok) return null;
              const filesData = (await filesRes.json()) as ArchiveFilesResponse;
              const pdfFile = (filesData.result || []).find(
                (file) =>
                  file.name &&
                  file.name.toLowerCase().endsWith('.pdf') &&
                  !file.name.toLowerCase().includes('_text.pdf'),
              );
              if (!pdfFile?.name) return null;
              const downloadUrl = `https://archive.org/download/${encodeURIComponent(
                doc.identifier,
              )}/${encodeURIComponent(pdfFile.name)}`;
              return {
                title: doc.title || `${articleTitle} Document`,
                subtitle: 'Open-access PDF on Internet Archive',
                url: downloadUrl,
                sourceLabel: 'archive.org',
              };
            } catch {
              return null;
            }
          }),
        );

        for (const item of fileChecks) {
          if (item && !seenUrls.has(item.url)) {
            seenUrls.add(item.url);
            resources.push(item);
          }
        }
      }
    }
  } catch {
  }

  return resources;
}
