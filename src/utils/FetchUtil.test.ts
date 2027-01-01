import { FetchUtil } from "./FetchUtil";
import { LoadProgress } from "./LoadProgress";

describe('FetchUtil', () => {

    const toResponse = (headers: Record<string, string>) => new Response(new ReadableStream({
        start: controller => {
            controller.enqueue(new Uint8Array([1, 2, 3]));
            controller.enqueue(new Uint8Array([4, 5]));
            controller.close();
        }
    }), { headers });

    it('keeps the bytes and the type, and reports the progress', async () => {
        const reports: number[][] = [];
        const blob = await FetchUtil.readBlob(toResponse({ 'content-length': '5', 'content-type': 'image/jpeg' }), (...report) => reports.push(report));
        expect([...new Uint8Array(await blob.arrayBuffer())]).toEqual([1, 2, 3, 4, 5]);
        expect(blob.type).toBe('image/jpeg');
        expect(reports).toEqual([[3, 5], [5, 5]]);
    });

    it('reports an unknown size as 0', async () => {
        const reports: number[][] = [];
        await FetchUtil.readBlob(toResponse({}), (...report) => reports.push(report));
        expect(reports).toEqual([[3, 0], [5, 0]]);
    });

});

describe('LoadProgress', () => {

    it('reports stages and the last byte at once, bytes in between now and then', () => {
        const progress = new LoadProgress();
        const listener = vi.fn();
        progress.subscribe(listener);
        progress.setBytes(1, 10);
        progress.setBytes(2, 10);
        expect(listener).toHaveBeenCalledTimes(1);
        progress.setBytes(10, 10);
        expect(progress.getState()).toEqual({ stage: 'color', loaded: 10, total: 10 });
        progress.setStage('relief');
        expect(progress.getState()).toEqual({ stage: 'relief', loaded: 10, total: 10 });
        expect(listener).toHaveBeenCalledTimes(3);
    });

});
