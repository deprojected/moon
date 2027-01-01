/**
 * downloads that report their progress
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class FetchUtil {

    /**
     * bytes of a file without downloading it, 0 if unknown
     */
    static async fetchSize(url: string): Promise<number> {
        try {
            const response = await fetch(url, { method: 'HEAD' });
            return response.ok ? Number(response.headers.get('content-length')) || 0 : 0;
        } catch {
            return 0;
        }
    }

    static async fetchBlob(url: string, onProgress: (loaded: number, total: number) => void): Promise<Blob> {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`${url}: ${response.status}`);
        }
        return FetchUtil.readBlob(response, onProgress);
    }

    /**
     * @param onProgress called with the bytes read and those to come in all, 0 if the server does not tell
     */
    static async readBlob(response: Response, onProgress: (loaded: number, total: number) => void): Promise<Blob> {
        const total = Number(response.headers.get('content-length')) || 0;
        const reader = response.body!.getReader();
        const chunks: BlobPart[] = [];
        let loaded = 0;
        for (let result = await reader.read(); !result.done; result = await reader.read()) {
            chunks.push(result.value as BlobPart);
            loaded += result.value.length;
            onProgress(loaded, total);
        }
        return new Blob(chunks, { type: response.headers.get('content-type') ?? '' });
    }

}
