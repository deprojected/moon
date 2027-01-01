import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { Color, FrontSide, Group, Mesh, MeshPhysicalMaterial, Object3D, Quaternion, Texture, TextureLoader } from "three";
import { IGlobeProps } from "../types/IGlobeProps";
import { IMoonViewProps } from "../types/ISceneProps";
import { TimeUtil } from "../utils/TimeUtil";
import { MoonViewUtil } from "../utils/MoonViewUtil";

function GlobeComponent(props: IGlobeProps & IMoonViewProps) {

    const { moonView, handleLabelAnchors } = { ...props };

    const meshRefMImbr = useRef<Mesh>(); // mare imbrium
    const meshRefOProc = useRef<Mesh>(); // oceanus procellarum
    const meshRefMFecu = useRef<Mesh>(); // mare fecundidatis
    const meshRefMCris = useRef<Mesh>(); // mare crisum
    const meshRefMTran = useRef<Mesh>(); // mare tranquillitatis
    const meshRefMSere = useRef<Mesh>(); // mare serenitatis
    const meshRefMHumo = useRef<Mesh>(); // mare humorum
    const meshRefMNect = useRef<Mesh>(); // mare nectaris
    const meshRefMNubi = useRef<Mesh>(); // mare nubium
    const meshRefMInge = useRef<Mesh>(); // mare ingenii
    const meshRefMMosc = useRef<Mesh>(); // mare moscoviense
    const meshRefMOrie = useRef<Mesh>(); // mare orientale
    const meshRefMAust = useRef<Mesh>(); // mare australe
    const meshRefPLowe = useRef<Mesh>(); // lowest point
    const meshRefPHigh = useRef<Mesh>(); // highest point

    const meshRefMHumb = useRef<Mesh>(); // mare humboldtianum

    const { camera } = useThree();

    const materialRefGroundB = useRef<MeshPhysicalMaterial>();
    const groupRef = useRef<Group>();

    const [colorMapGroundB, setColorMapGroundB] = useState<Texture>();
    const [bumpMapGroundB, setBumpMapGroundB] = useState<Texture>();

    const [scale, setScale] = useState<number>(1);

    useEffect(() => {

        console.log('✨ building globe component', props);

        new TextureLoader().load(
            '/images/map_bump_land.png',
            (t) => setBumpMapGroundB(t)
        );

        new TextureLoader().load(
            '/images/color_land.png',
            (t) => setColorMapGroundB(t)
        );

        // const planeX = new Plane(new Vector3(1, 0, 0), 0);
        // groupRef.current!.add(new PlaneHelper(planeX, 4, 0xff0000));

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {

        console.log('⚙ updating globe component (moonView)');

        let _scale = (TimeUtil.MOON_____DIST.min + TimeUtil.MOON_____DIST.max) / 2 / moonView.distanceKm;
        if (camera.position.x < 0) { // is it on the far side -> invert scale
            _scale = 1 / _scale;
        }
        setScale(_scale);

        const labelAnchors: Object3D[] = [];
        const applySpherical = (object: Object3D, phiGrad: number, thetaGrad: number, name: string) => {
            // the places are listed with longitudes positive to the west
            object.position.copy(MoonViewUtil.toPosition(phiGrad, -thetaGrad, 1.74));
            object.name = name;
            labelAnchors.push(object);
        };
        applySpherical(meshRefMImbr.current!, 32.80, 15.60, 'mare imbrium');
        applySpherical(meshRefOProc.current!, 20.67, 56.68, 'oceanus procellarum');
        applySpherical(meshRefMFecu.current!, -7.8, -51.3, 'mare fecundidatis');
        applySpherical(meshRefMCris.current!, 17.00, -59.1, 'mare crisum');
        applySpherical(meshRefMTran.current!, 8.35, -30.83, 'mare tranquillitatis');
        applySpherical(meshRefMSere.current!, 27.29, -18.36, 'mare serenitatis');
        applySpherical(meshRefMHumo.current!, -24.48, 38.57, 'mare humorum');
        applySpherical(meshRefMNect.current!, -15.90, -34.60, 'mare nectaris');
        applySpherical(meshRefMNubi.current!, -20.59, 17.29, 'mare nubium');

        // applySpherical(meshRefMHumb.current!, 56.90, -61.50, 'mare humboldtianum');
        // applySpherical(meshRefMInge.current!, -33.7, -163.50, 'mare ingenii');
        // applySpherical(meshRefMMosc.current!, 27.3, -147.90, 'mare moscoviense');
        // applySpherical(meshRefMAust.current!, -38.90, -93.00, 'mare australe');
        // applySpherical(meshRefMOrie.current!, -19.40, 92.8, 'mare orientale');

        // applySpherical(meshRefPLowe.current!, -69.7, 172.00, 'antoniadi crater - lowest');
        // applySpherical(meshRefPHigh.current!, 5.4125, 158.63, 'selenean summit - highest');



        handleLabelAnchors(labelAnchors);

        // setTimeout(() => {
        //     const worldPositionB: Vector3 = new Vector3();
        //     meshRefB.current?.getWorldPosition(worldPositionB);
        //     console.log('worldPositionB', worldPositionB);
        //     const projected = worldPositionB.project(camera);
        //     console.log('projected', projected);
        // }, 1000);

        // invalidate();


        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [moonView]);

    // 6, 5, 4, 3, 2, 1, 0
    // displacement scale 0.040
    // if a radius of 1 means 1737.4 km, and an elevation offset of 20km, effective base radius would be 1717.4km
    // according to https://svs.gsfc.nasa.gov/4720/ one unit corresponds to 0.5m
    // accorfing to ArcGIS Pro min: 2037, max: 41371 (dif: 39334), deoffset min: -17963, max: 21371, descaled min: -8981.5, max: 10685,5 <- this matches i.e. wikipedia

    const anchorVisibility = false;
    const anchorSize = 0.025;

    const quaternion = useMemo(() => new Quaternion().setFromRotationMatrix(moonView.rotation), [moonView]);

    return (
        <>

            <group ref={groupRef} visible={true} receiveShadow={true} quaternion={quaternion} scale={[scale, scale, scale]}>
                {/* <axesHelper scale={3} /> */}
                <mesh ref={meshRefMImbr} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefOProc} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefMFecu} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefMCris} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefMTran} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefMSere} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefMHumo} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefMNect} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefMNubi} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefMHumb} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefMInge} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefMMosc} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefMOrie} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefMAust} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefPLowe} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                <mesh ref={meshRefPHigh} visible={anchorVisibility}>
                    <sphereGeometry args={[anchorSize, 12, 6]} />
                    <meshPhysicalMaterial
                        color={new Color(0xff0000)}
                    />
                </mesh>
                {
                    colorMapGroundB && bumpMapGroundB ? <mesh rotation={[0, Math.PI, 0]} renderOrder={2} castShadow={true} receiveShadow={true} frustumCulled={false}>

                        <sphereGeometry args={[1.717, 4320, 2160]} />
                        {/* <icosahedronGeometry args={[1.717, 500]} /> */}
                        <meshPhysicalMaterial
                            visible={true}
                            ref={materialRefGroundB}
                            map={colorMapGroundB}
                            // bumpMap={bumpMapGroundB}
                            displacementMap={bumpMapGroundB}
                            // bumpScale={0.1}
                            transparent={false}
                            depthTest={true}
                            side={FrontSide}
                            color={new Color(0xffffff)}
                            specularIntensity={0.10}
                            roughness={0.75}
                            reflectivity={0.15}
                            wireframe={false}
                            displacementScale={0.10}
                        />
                    </mesh> : null // 0.084
                }

            </group>
        </>
    );

}

export default GlobeComponent;