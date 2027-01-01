/**
 * the color map comes first, the moon is shown with it, then the relief
 */
export type TLoadStage = 'color' | 'relief' | 'complete' | 'failed';

export interface ILoadState {
    stage: TLoadStage;
    /**
     * bytes of the current stage, total is 0 while unknown
     */
    loaded: number;
    total: number;
    /**
     * what went wrong, if the stage is failed
     */
    error?: string;
}

/**
 * least time between two reports of bytes, chunks arrive far more often than anyone can read
 */
const REPORT_INTERVAL = 100;

/**
 * how far the maps of the moon are loaded, for the panel and the loading card outside the canvas
 * subscribe and getState fit react's useSyncExternalStore
 *
 * @author deprojected
 * @since 01.01.2027
 */
export class LoadProgress {

    private state: ILoadState = { stage: 'color', loaded: 0, total: 0 };
    private reportedAt = 0;
    private readonly listeners = new Set<() => void>();

    readonly subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    readonly getState = (): ILoadState => this.state;

    setStage(stage: TLoadStage, error?: string): void {
        this.reportedAt = 0;
        this.set({ stage, loaded: 0, total: 0, error });
    }

    readonly setBytes = (loaded: number, total: number): void => {
        const now = Date.now();
        if (now - this.reportedAt >= REPORT_INTERVAL || loaded === total) {
            this.reportedAt = now;
            this.set({ ...this.state, loaded, total });
        }
    };

    private set(state: ILoadState): void {
        this.state = state;
        this.listeners.forEach(listener => listener());
    }

}
