export interface IMoon2Input {
    // num: number;
    instant: number;
}

export interface IMoon2Output {
    daynumber: number;
    julday: number;
    SunDistance: number;
    SunRa: number;
    SunDec: number;
    MoonDist: number;
    MoonRa: number;
    MoonDec: number;
    librationLat: number;
    librationLon: number;
    SelLatSun: number;
    SelLongSun: number;
    SelColongSun: number;
    SelLongTerm: number;
    SelIlum: number;
    SelPaBl: number;
    poleAngle: number;
}


export class MoonUtil2 {

    // http://www.lunar-occultations.com/rlo/ephemeris.htm

    //
    // This page works out some values of interest to lunar-tics
    // like me. The central formula for Moon position is approximate.
    // Finer details like physical (as opposed to optical)
    // libration and the nutation have been neglected. Formulas have
    // been simplified from Meeus 'Astronomical Algorithms' (1st Ed)
    // Chapter 51 (sub-earth and sub-solar points, PA of pole and
    // Bright Limb, Illuminated fraction). The libration figures
    // are usually 0.05 to 0.2 degree different from the results
    // given by Harry Jamieson's 'Lunar Observer's Tool Kit' DOS
    // program. Some of the code is adapted from a BASIC program
    // by George Rosenberg (ALPO).
    //
    // I have coded this page in a 'BASIC like' way - I intend to make
    // far more use of appropriately defined global objects when I
    // understand how they work!
    //
    // Written while using Netscape Gold 3.04 to keep cross-platform,
    // Tested on Navigator Gold 2.02, Communicator 4.6, MSIE 5
    //
    // Round doesn't seem to work on Navigator 2 - and if you use
    // too many nested tables, you get the text boxes not showing
    // up in Netscape 3, and you get 'undefined' errors for formbox
    // names on Netscape 2. Current layout seems OK.
    //
    // You must put all the form.name.value = variable statements
    // together at the _end_ of the function, as the order of these
    // statements seems to be significant.
    //
    // Keith Burnett
    // http://www.xylem.demon.co.uk/kepler/
    // kburnett@btinternet.com
    //

    //
    // doCalcs is written like a BASIC program - most of the calculation
    // occurs in this function, although a few things are split off into
    // separate functions. This function also reads the date, does some
    // basic error checking, and writes all the results!
    //

    static doCalcs(input: IMoon2Input): IMoon2Output {

        let C1;
        let Bm, Lm, W, X, Y, A;
        let Co, SLt;

        const date = new Date(input.instant);
        // console.log(date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes());
        //
        //	Get date and time code from user, isolate the year, month, day and hours
        //	and minutes, and do some basic error checking! This only works for AD years
        //
        // const g = input.num;
        // const y = Math.floor(g / 10000);
        // const m = Math.floor((g - y * 10000) / 100);
        // const d = Math.floor(g - y * 10000 - m * 100);
        // const bit = (g - Math.floor(g)) * 100;
        // const h = Math.floor(bit);
        // const min = Math.floor(bit * 100 - h * 100 + 0.5);
        const y = date.getFullYear();
        const m = date.getMonth() + 1;
        const d = date.getDate();
        // const bit = (g - Math.floor(g)) * 100;
        const h = date.getHours();
        const min = date.getMinutes();

        // console.log(y, m, d, h, min);
        //
        //	primative error checking - accounting for right number of
        //	days per month including leap years. Using bk variable to
        //	prevent multiple alerts. See functions isleap(y)
        //	and goodmonthday(y, m, d).
        //
        // bk = 0;
        // if (g < 16000000) {
        //     bk = 1;
        //     alert("Routines are not accurate enough to work back that" +
        //         " far - answers are meaningless!");
        // }
        // if (g > 23000000) {
        //     bk = 1;
        //     alert("Routines are not accurate enough to work far into the future" +
        //         " - answers are meaningless!");
        // }
        // if (((m < 1) || (m > 12)) && (bk != 1)) {
        //     bk = 1;
        //     alert("Months are not right - type date again");
        // }
        // if ((MoonUtil2.goodmonthday(y, m, d) == 0) && (bk != 1)) {
        //     bk = 1;
        //     alert("Wrong number of days for the month or not a leap year - type date again");
        // }
        // if ((h > 23) && (bk != 1)) {
        //     bk = 1;
        //     alert("Hours are not right - type date again");
        // }
        // if ((min > 59) && (bk != 1)) {
        //     alert("Minutes are not right - type date again");
        // }
        //
        //	Get the number of days since J2000.0 using day2000() function
        //
        const days = MoonUtil2.day2000(y, m, d, h + min / 60);
        const t = days / 36525;

        //
        //	Sun formulas
        //
        //	L1	- Mean longitude
        //	M1	- Mean anomaly
        //	C1	- Equation of centre
        //	V1	- True anomaly
        //	Ec1	- Eccentricity
        //	R1	- Sun distance
        //	Th1	- Theta (true longitude)
        //	Om1	- Long Asc Node (Omega)
        //	Lam1- Lambda (apparent longitude)
        //	Obl	- Obliquity of ecliptic
        //	Ra1	- Right Ascension
        //	Dec1- Declination
        //

        const L1 = MoonUtil2.range(280.466 + 36000.8 * t);
        const M1 = MoonUtil2.range(357.529 + 35999 * t - 0.0001536 * t * t + t * t * t / 24490000);
        C1 = (1.915 - 0.004817 * t - 0.000014 * t * t) * MoonUtil2.dsin(M1);
        C1 = C1 + (0.01999 - 0.000101 * t) * MoonUtil2.dsin(2 * M1);
        C1 = C1 + 0.00029 * MoonUtil2.dsin(3 * M1);
        const V1 = M1 + C1;
        const Ec1 = 0.01671 - 0.00004204 * t - 0.0000001236 * t * t;
        const R1 = 0.99972 / (1 + Ec1 * MoonUtil2.dcos(V1));
        const Th1 = L1 + C1;
        const Om1 = MoonUtil2.range(125.04 - 1934.1 * t);
        const Lam1 = Th1 - 0.00569 - 0.00478 * MoonUtil2.dsin(Om1);
        const Obl = (84381.448 - 46.815 * t) / 3600;
        const Ra1 = MoonUtil2.datan2(MoonUtil2.dsin(Th1) * MoonUtil2.dcos(Obl) - MoonUtil2.dtan(0) * MoonUtil2.dsin(Obl), MoonUtil2.dcos(Th1));
        const Dec1 = MoonUtil2.dasin(MoonUtil2.dsin(0) * MoonUtil2.dcos(Obl) + MoonUtil2.dcos(0) * MoonUtil2.dsin(Obl) * MoonUtil2.dsin(Th1));

        //
        //	Moon formulas
        //
        //	F 	- Argument of latitude (F)
        //	L2 	- Mean longitude (L')
        //	Om2 - Long. Asc. Node (Om')
        //	M2	- Mean anomaly (M')
        //	D	- Mean elongation (D)
        //	D2	- 2 * D
        //	R2	- Lunar distance (Earth - Moon distance)
        //	R3	- Distance ratio (Sun / Moon)
        //	Bm	- Geocentric Latitude of Moon
        //	Lm	- Geocentric Longitude of Moon
        //	HLm	- Heliocentric longitude
        //	HBm	- Heliocentric latitude
        //	Ra2	- Lunar Right Ascension
        //	Dec2- Declination
        //

        const F = MoonUtil2.range(93.2721 + 483202 * t - 0.003403 * t * t - t * t * t / 3526000);
        const L2 = MoonUtil2.range(218.316 + 481268 * t);
        const Om2 = MoonUtil2.range(125.045 - 1934.14 * t + 0.002071 * t * t + t * t * t / 450000);
        const M2 = MoonUtil2.range(134.963 + 477199 * t + 0.008997 * t * t + t * t * t / 69700);
        const D = MoonUtil2.range(297.85 + 445267 * t - 0.00163 * t * t + t * t * t / 545900);
        const D2 = 2 * D;
        const R2 = 1 + (-20954 * MoonUtil2.dcos(M2) - 3699 * MoonUtil2.dcos(D2 - M2) - 2956 * MoonUtil2.dcos(D2)) / 385000;
        const R3 = (R2 / R1) / 379.168831168831;
        Bm = 5.128 * MoonUtil2.dsin(F) + 0.2806 * MoonUtil2.dsin(M2 + F);
        Bm = Bm + 0.2777 * MoonUtil2.dsin(M2 - F) + 0.1732 * MoonUtil2.dsin(D2 - F);
        Lm = 6.289 * MoonUtil2.dsin(M2) + 1.274 * MoonUtil2.dsin(D2 - M2) + 0.6583 * MoonUtil2.dsin(D2);
        Lm = Lm + 0.2136 * MoonUtil2.dsin(2 * M2) - 0.1851 * MoonUtil2.dsin(M1) - 0.1143 * MoonUtil2.dsin(2 * F);
        Lm = Lm + 0.0588 * MoonUtil2.dsin(D2 - 2 * M2)
        Lm = Lm + 0.0572 * MoonUtil2.dsin(D2 - M1 - M2) + 0.0533 * MoonUtil2.dsin(D2 + M2);
        Lm = Lm + L2;
        const Ra2 = MoonUtil2.datan2(MoonUtil2.dsin(Lm) * MoonUtil2.dcos(Obl) - MoonUtil2.dtan(Bm) * MoonUtil2.dsin(Obl), MoonUtil2.dcos(Lm));
        const Dec2 = MoonUtil2.dasin(MoonUtil2.dsin(Bm) * MoonUtil2.dcos(Obl) + MoonUtil2.dcos(Bm) * MoonUtil2.dsin(Obl) * MoonUtil2.dsin(Lm));
        const HLm = MoonUtil2.range(Lam1 + 180 + (180 / Math.PI) * R3 * MoonUtil2.dcos(Bm) * MoonUtil2.dsin(Lam1 - Lm));
        const HBm = R3 * Bm;


        //
        //	Selenographic coords of the sub Earth point
        //	This gives you the (geocentric) libration
        //	approximating to that listed in most almanacs
        //	Topocentric libration can be up to a degree
        //	different either way
        //
        //	Physical libration ignored, as is nutation.
        //
        //	I	- Inclination of (mean) lunar orbit to ecliptic
        //	EL	- Selenographic longitude of sub Earth point
        //	EB	- Sel Lat of sub Earth point
        //	W	- angle variable
        //	X	- Rectangular coordinate
        //	Y	- Rectangular coordinate
        //	A	- Angle variable (see Meeus ch 51 for notation)
        //
        const I = 1.54242;
        W = Lm - Om2;
        Y = MoonUtil2.dcos(W) * MoonUtil2.dcos(Bm);
        X = MoonUtil2.dsin(W) * MoonUtil2.dcos(Bm) * MoonUtil2.dcos(I) - MoonUtil2.dsin(Bm) * MoonUtil2.dsin(I);
        A = MoonUtil2.datan2(X, Y);
        const EL = A - F;
        const EB = MoonUtil2.dasin(-MoonUtil2.dsin(W) * MoonUtil2.dcos(Bm) * MoonUtil2.dsin(I) - MoonUtil2.dsin(Bm) * MoonUtil2.dcos(I));

        //
        //	Selenographic coords of sub-solar point. This point is
        //	the 'pole' of the illuminated hemisphere of the Moon
        //  and so describes the position of the terminator on the
        //  lunar surface. The information is communicated through
        //	numbers like the colongitude, and the longitude of the
        //	terminator.
        //
        //	SL	- Sel Long of sub-solar point
        //	SB	- Sel Lat of sub-solar point
        //	W, Y, X, A	- temporary variables as for sub-Earth point
        //	Co	- Colongitude of the Sun
        //	SLt	- Selenographic longitude of terminator
        //	riset - Lunar sunrise or set
        //

        W = MoonUtil2.range(HLm - Om2);
        Y = MoonUtil2.dcos(W) * MoonUtil2.dcos(HBm);
        X = MoonUtil2.dsin(W) * MoonUtil2.dcos(HBm) * MoonUtil2.dcos(I) - MoonUtil2.dsin(HBm) * MoonUtil2.dsin(I);
        A = MoonUtil2.datan2(X, Y);
        const SL = MoonUtil2.range(A - F);
        const SB = MoonUtil2.dasin(-MoonUtil2.dsin(W) * MoonUtil2.dcos(HBm) * MoonUtil2.dsin(I) - MoonUtil2.dsin(HBm) * MoonUtil2.dcos(I));

        if (SL < 90) {
            Co = 90 - SL;
        }
        else {
            Co = 450 - SL;
        }

        if ((Co > 90) && (Co < 270)) {
            SLt = 180 - Co;
        }
        else {
            if (Co < 90) {
                SLt = 0 - Co;
            }
            else {
                SLt = 360 - Co;
            }
        }

        //
        //	Calculate the illuminated fraction, the position angle of the bright
        //	limb, and the position angle of the Moon's rotation axis. All position
        //	angles relate to the North Celestial Pole - you need to work out the
        //  'Parallactic angle' to calculate the orientation to your local zenith.
        //

        //	Iluminated fraction
        A = MoonUtil2.dcos(Bm) * MoonUtil2.dcos(Lm - Lam1);
        const Psi = 90 - MoonUtil2.datan(A / Math.sqrt(1 - A * A));
        X = R1 * MoonUtil2.dsin(Psi);
        Y = R3 - R1 * A;
        const Il = MoonUtil2.datan2(X, Y);
        const K = (1 + MoonUtil2.dcos(Il)) / 2;

        //	PA bright limb
        X = MoonUtil2.dsin(Dec1) * MoonUtil2.dcos(Dec2) - MoonUtil2.dcos(Dec1) * MoonUtil2.dsin(Dec2) * MoonUtil2.dcos(Ra1 - Ra2);
        Y = MoonUtil2.dcos(Dec1) * MoonUtil2.dsin(Ra1 - Ra2);
        const P1 = MoonUtil2.datan2(Y, X);

        //	PA Moon's rotation axis
        //	Neglects nutation and physical libration, so Meeus' angle
        //	V is just Om2
        X = MoonUtil2.dsin(I) * MoonUtil2.dsin(Om2);
        Y = MoonUtil2.dsin(I) * MoonUtil2.dcos(Om2) * MoonUtil2.dcos(Obl) - MoonUtil2.dcos(I) * MoonUtil2.dsin(Obl);
        W = MoonUtil2.datan2(X, Y);
        A = Math.sqrt(X * X + Y * Y) * MoonUtil2.dcos(Ra2 - W);
        const P2 = MoonUtil2.dasin(A / MoonUtil2.dcos(EB));

        const result: IMoon2Output = {
            //
            //	Write Sun numbers to form
            //
            daynumber: MoonUtil2.round(days, 4),
            julday: MoonUtil2.round(days + 2451545.0, 4),
            SunDistance: MoonUtil2.round(R1, 4),
            SunRa: MoonUtil2.round(Ra1 / 15, 3),
            SunDec: MoonUtil2.round(Dec1, 2),
            //
            //	Write Moon numbers to form
            //
            MoonDist: MoonUtil2.round(R2 * 60.268511, 2),
            MoonRa: Ra2 / 15,
            MoonDec: MoonUtil2.round(Dec2, 2),
            //
            //	Print the libration numbers
            //

            librationLat: EB, // MoonUtil2.round(EB, 1),
            librationLon: EL, // MoonUtil2.round(EL, 1),
            //
            //	Print the Sub-solar numbers
            //
            SelLatSun: MoonUtil2.round(SB, 1),
            SelLongSun: MoonUtil2.round(SL, 1),
            SelColongSun: Co,
            SelLongTerm: SLt,
            //
            //	Print the rest - position angles and illuminated fraction
            //
            SelIlum: MoonUtil2.round(K, 3),
            SelPaBl: MoonUtil2.round(P1, 1),
            poleAngle: MoonUtil2.round(P2, 1)
        }

        return result;






    }

    //
    // this is the usual days since J2000 function
    //

    static day2000(y: number, m: number, d: number, h: number) {

        let b;
        const greg = y * 10000 + m * 100 + d;
        if (m == 1 || m == 2) {
            y = y - 1;
            m = m + 12;
        }
        //  reverts to Julian calendar before 4th Oct 1582
        //  no good for UK, America or Sweeden!

        if (greg > 15821004) {
            const a = Math.floor(y / 100);
            b = 2 - a + Math.floor(a / 4)
        }
        else {
            b = 0;
        }
        const c = Math.floor(365.25 * y);
        const d1 = Math.floor(30.6001 * (m + 1));
        return (b + c + d1 - 730550.5 + d + h / 24);
    }

    //
    //	Leap year detecting function (gregorian calendar)
    //  returns 1 for leap year and 0 for non-leap year
    //

    static isleap(y: number) {

        let a;
        //	assume not a leap year...
        a = 0;
        //	...flag leap year candidates...
        if (y % 4 == 0) a = 1;
        //	...if year is a century year then not leap...
        if (y % 100 == 0) a = 0;
        //	...except if century year divisible by 400...
        if (y % 400 == 0) a = 1;
        //	...and so done according to Gregory's wishes
        return a;
    }

    //
    //	Month and day number checking function
    //	This will work OK for Julian or Gregorian
    //	providing isleap() is defined appropriately
    //	Returns 1 if Month and Day combination OK,
    //	and 0 if month and day combination impossible
    //
    static goodmonthday(y: number, m: number, d: number) {

        let a;
        const leap = MoonUtil2.isleap(y);
        //	assume OK
        a = 1;
        //	first deal with zero day number!
        if (d == 0) a = 0;
        //	Sort Feburary next
        if ((m == 2) && (leap == 1) && (d > 29)) a = 0;
        if ((m == 2) && (d > 28) && (leap == 0)) a = 0;
        //	then the rest of the months - 30 days...
        if (((m == 4) || (m == 6) || (m == 9) || (m == 11)) && d > 30) a = 0;
        //	...31 days...
        if (d > 31) a = 0;
        //	...and so done
        return a;
    }

    //
    // Trigonometric functions working in degrees - this just
    // makes implementing the formulas in books easier at the
    // cost of some wasted multiplications.
    // The 'range' function brings angles into range 0 to 360,
    // and an atan2(x,y) function returns arctan in correct
    // quadrant. ipart(x) returns smallest integer nearest zero
    //

    static dsin(x: number) {
        return Math.sin(Math.PI / 180 * x)
    }

    static dcos(x: number) {
        return Math.cos(Math.PI / 180 * x)
    }

    static dtan(x: number) {
        return Math.tan(Math.PI / 180 * x)
    }

    static dasin(x: number) {
        return 180 / Math.PI * Math.asin(x)
    }

    static dacos(x: number) {
        return 180 / Math.PI * Math.acos(x)
    }

    static datan(x: number) {
        return 180 / Math.PI * Math.atan(x)
    }

    static datan2(y: number, x: number) {

        let a;
        if ((x == 0) && (y == 0)) {
            return 0;
        }
        else {
            a = MoonUtil2.datan(y / x);
            if (x < 0) {
                a = a + 180;
            }
            if (y < 0 && x > 0) {
                a = a + 360;
            }
            return a;
        }
    }

    static ipart(x: number) {
        let a;
        if (x > 0) {
            a = Math.floor(x);
        }
        else {
            a = Math.ceil(x);
        }
        return a;
    }

    static range(x: number) {

        let a;
        const b = x / 360;
        a = 360 * (b - MoonUtil2.ipart(b));
        if (a < 0) {
            a = a + 360
        }
        return a
    }

    //
    // round rounds the number num to dp decimal places
    // the second line is some C like jiggery pokery I
    // found in an O'Reilly book which means if dp is null
    // you get 2 decimal places.
    //
    static round(num: number, dp: number) {
        //   dp = (!dp ? 2: dp);
        return Math.round(num * Math.pow(10, dp)) / Math.pow(10, dp);
    }


}