/**
 * a named place on the moon, degrees, north and east positive
 */
export interface IPlace {
    name: string;
    lat: number;
    lon: number;
    /**
     * whether its name is written into exported images
     */
    labelled: boolean;
}

export const PLACES: IPlace[] = [
    { name: 'mare imbrium', lat: 32.80, lon: -15.60, labelled: true },
    { name: 'oceanus procellarum', lat: 20.67, lon: -56.68, labelled: true },
    { name: 'mare fecundidatis', lat: -7.8, lon: 51.3, labelled: true },
    { name: 'mare crisium', lat: 17.00, lon: 59.1, labelled: true },
    { name: 'mare tranquillitatis', lat: 8.35, lon: 30.83, labelled: true },
    { name: 'mare serenitatis', lat: 27.29, lon: 18.36, labelled: true },
    { name: 'mare humorum', lat: -24.48, lon: -38.57, labelled: true },
    { name: 'mare nectaris', lat: -15.90, lon: 34.60, labelled: true },
    { name: 'mare nubium', lat: -20.59, lon: -17.29, labelled: true },
    { name: 'mare humboldtianum', lat: 56.90, lon: 61.50, labelled: false },
    { name: 'mare ingenii', lat: -33.7, lon: 163.50, labelled: false },
    { name: 'mare moscoviense', lat: 27.3, lon: 147.90, labelled: false },
    { name: 'mare australe', lat: -38.90, lon: 93.00, labelled: false },
    { name: 'mare orientale', lat: -19.40, lon: -92.8, labelled: false },
    { name: 'antoniadi crater - lowest', lat: -69.7, lon: -172.00, labelled: false },
    { name: 'selenean summit - highest', lat: 5.4125, lon: -158.63, labelled: false }
];
