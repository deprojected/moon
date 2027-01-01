export class AssetUtil {

    /**
     * address of a file in public/, with the base path the app is served from
     */
    static url(path: string): string {
        return `${import.meta.env.BASE_URL}${path}`;
    }

}
