import { FetchUtil } from "./FetchUtil";
import { PngUtil } from "./PngUtil";
import { ReliefUtil } from "./ReliefUtil";

/**
 * decodes the heightmap and computes its slopes off the main thread, which would stand still for a second or more otherwise
 */
const worker = self as unknown as Worker;

worker.onmessage = async (e: MessageEvent<string>) => {
    try {
        const blob = await FetchUtil.fetchBlob(e.data, (loaded, total) => worker.postMessage({ loaded, total }));
        const relief = ReliefUtil.toRelief(await PngUtil.decodeGray(await blob.arrayBuffer()));
        worker.postMessage({ relief }, [relief.heights.buffer, relief.slopes.buffer]);
    } catch (error) {
        worker.postMessage({ error: error instanceof Error ? error.message : String(error) });
    }
};
