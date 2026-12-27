import { useTexture } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { useTextureConfiguration } from '../hooks/useSceneTexture';
import { getAssetUrl } from '../utils/assetUrl';

const GROUND_TEXTURE_URLS = {
  floor: getAssetUrl('/assets/images/floor.svg'),
  roadArrow: getAssetUrl('/assets/images/road_arrow-trimmed-v1.webp'),
};
const STREET_SVG_URL = getAssetUrl('/assets/images/street.svg');
const FLOOR_PLANE_SIZE = 1200;
// 원본에서 잘라낸 범위를 바닥 좌표로 환산해 화살표 그림의 위치와 크기를 유지한다.
const ROAD_ARROW_ARTWORK_WIDTH = 5000;
const ROAD_ARROW_ARTWORK_HEIGHT = 4167;
const ROAD_ARROW_CROP = { left: 1230, top: 977, width: 2545, height: 2304 };
const ROAD_ARROW_WORLD_UNITS_PER_PIXEL = 800 / ROAD_ARROW_ARTWORK_WIDTH;
const ROAD_ARROW_PLANE_WIDTH = ROAD_ARROW_CROP.width * ROAD_ARROW_WORLD_UNITS_PER_PIXEL;
const ROAD_ARROW_PLANE_HEIGHT = ROAD_ARROW_CROP.height * ROAD_ARROW_WORLD_UNITS_PER_PIXEL;
const ROAD_ARROW_POSITION: [number, number, number] = [
  (ROAD_ARROW_CROP.left + ROAD_ARROW_CROP.width / 2 - ROAD_ARROW_ARTWORK_WIDTH / 2) * ROAD_ARROW_WORLD_UNITS_PER_PIXEL,
  0.002,
  10 + (ROAD_ARROW_CROP.top + ROAD_ARROW_CROP.height / 2 - ROAD_ARROW_ARTWORK_HEIGHT / 2) * ROAD_ARROW_WORLD_UNITS_PER_PIXEL,
];
const SHADOW_PLANE_SIZE = 800;

type GroundProps = {
  onClickGround: (point: THREE.Vector3) => void;
};

/** 넓은 바닥에 타일이 이어지도록 반복과 투명도 처리를 설정한다. */
function configureFloorTexture(texture: THREE.Texture) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(200, 200);
  texture.premultiplyAlpha = true;
}

/** 바닥과 이동 경로의 이미지를 함께 불러오고 바닥 이동 입력을 처리한다. */
export default function Ground({ onClickGround }: GroundProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { floor, roadArrow } = useTexture(GROUND_TEXTURE_URLS);
  const floorTexture = useTextureConfiguration(floor, configureFloorTexture);
  const isDragging = useRef(false);

  /** 바닥을 누르면 그 지점을 목적지로 삼고 드래그 입력도 받는다. */
  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    isDragging.current = true;
    handleMove(event);
  };

  /** 왼쪽 버튼을 누른 채 바닥을 움직일 때 목적지를 갱신한다. */
  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (isDragging.current && event.buttons === 1) {
      handleMove(event);
    }
  };

  const handlePointerUp = () => {
    isDragging.current = false;
  };

  /** 바닥의 서로 다른 표시 레이어를 눌러도 같은 높이로 이동하도록 좌표를 맞춘다. */
  const handleMove = (event: ThreeEvent<PointerEvent>) => {
    const point = event.point.clone();
    point.y = 0.3;
    onClickGround(point);
  };





// ✅ SVG를 geometry로 변환
useEffect(() => {
  const svgLoader = new SVGLoader();
  svgLoader.load(STREET_SVG_URL, (data) => {
    const paths = data.paths;
    const svgGroup = new THREE.Group();

    for (const path of paths) {
      const material = new THREE.MeshBasicMaterial({
        color: path.color || '#000000',
        side: THREE.DoubleSide,
        toneMapped: false,
        depthWrite: false,
      });

      const shapes = SVGLoader.createShapes(path);
      for (const shape of shapes) {
        const geometry = new THREE.ShapeGeometry(shape);
        const mesh = new THREE.Mesh(geometry, material);
        svgGroup.add(mesh);
      }
    }

    svgGroup.scale.set(0.1, 0.1, 0.1);       // 사이즈 조정
    svgGroup.rotation.x = -Math.PI / 2;      // 바닥에 눕히기
    svgGroup.position.set(0, 0.01, 0);        // 살짝 띄우기
    if (groupRef.current) groupRef.current.add(svgGroup);
  });
}, []);


 return (
   <group>
     {/* 🟦 바닥 메쉬 */}
     <mesh
       rotation={[-Math.PI / 2, 0, 0]}
       position={[0, 0.001, 0]}
      //  receiveShadow
       onPointerDown={handlePointerDown}
       onPointerMove={handlePointerMove}
       onPointerUp={handlePointerUp}
     >
       <planeGeometry args={[FLOOR_PLANE_SIZE, FLOOR_PLANE_SIZE]} />
       <meshBasicMaterial 
        map={floorTexture}
        transparent={true}        // ✨ PNG 알파 반영
        depthWrite={false}          // ✅ 테두리 겹침 방지
        toneMapped={false}        // ✨ 색 왜곡 방지
        blending={THREE.NormalBlending} // 또는 Additive, CustomBlending 실험 가능
        side={THREE.DoubleSide}
        opacity={0.2} // ✅ 실제 투명도 설정은 여기서!
        color={'#edd3bb'}
       />
     </mesh>

     <mesh
       rotation={[-Math.PI / 2, 0, 0]}
       position={ROAD_ARROW_POSITION}
      //  receiveShadow
       onPointerDown={handlePointerDown}
       onPointerMove={handlePointerMove}
       onPointerUp={handlePointerUp}
     >
       <planeGeometry args={[ROAD_ARROW_PLANE_WIDTH, ROAD_ARROW_PLANE_HEIGHT]} />
       <meshBasicMaterial 
        map={roadArrow}
        transparent={true}        // 화살표 이미지의 투명도를 적용
        depthWrite={false}          // ✅ 테두리 겹침 방지
        toneMapped={false}        // ✨ 색 왜곡 방지
        blending={THREE.NormalBlending}
        side={THREE.DoubleSide}
        opacity={1} // ✅ 실제 투명도 설정은 여기서!
       />
     </mesh>

  {/* 🧱 2. 그림자만 받는 바닥 */}
  <mesh
    rotation={[-Math.PI / 2, 0, 0]}
    position={[0, 0, 0]}
    receiveShadow
  >
    <planeGeometry args={[SHADOW_PLANE_SIZE, SHADOW_PLANE_SIZE]} />
    <meshStandardMaterial 
 />
  </mesh>
   </group>
 );
}
