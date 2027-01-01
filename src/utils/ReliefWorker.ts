import { PngUtil } from "./PngUtil";
import { ReliefUtil } from "./ReliefUtil";

/**
 * decodes the heightmap and computes its slopes off the main thread, which would stand still for a second or more otherwise
 */
const worker = self as unknown as Worker;

worker.onmessage = async (e: MessageEvent<string>) => {
    try {
        const response = await fetch(e.data);
        if (!response.ok) {
            throw new Error(`${e.data}: ${response.status}`);
        }
        const relief = ReliefUtil.toRelief(await PngUtil.decodeGray(await response.arrayBuffer()));
        worker.postMessage({ relief }, [relief.heights.buffer, relief.slopes.buffer]);
    } catch (error) {
        worker.postMessage({ error: String(error) });
    }
};
