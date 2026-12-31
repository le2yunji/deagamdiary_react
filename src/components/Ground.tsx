import { useLoader, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { useTextureConfiguration } from '../hooks/useSceneTexture';
import originalRoadArrowUrl from '../images/road_arrow.webp?url';
import { getAssetUrl } from '../utils/assetUrl';

const ROAD_ARROW_TEXTURE_URL = getAssetUrl('/assets/images/road_arrow-trimmed-v1.webp');
const GROUND_TEXTURE_URLS = [getAssetUrl('/assets/images/floor.svg'), ROAD_ARROW_TEXTURE_URL];
const STREET_SVG_URL = getAssetUrl('/assets/images/street.svg');
const FLOOR_PLANE_SIZE = 1200;
const SHADOW_PLANE_SIZE = 800;
const ROAD_ARROW_ARTWORK = { left: 0, top: 0, width: 5000, height: 4167 };
const ROAD_ARROW_CROP = { left: 1230, top: 977, width: 2545, height: 2304 };
// 장면 표지를 놓을 때 사용한 지도 크기와 중심을 두 이미지에 공통으로 적용한다.
const ROAD_ARROW_MAP_SIZE = 400;
const ROAD_ARROW_MAP_CENTER_Z = 10;

type GroundProps = {
  onClickGround: (point: THREE.Vector3) => void;
};

/** 원본에서 가져온 픽셀 범위를 바닥 위의 크기와 중심 좌표로 환산한다. */
function getRoadArrowPlane({ left, top, width, height }: typeof ROAD_ARROW_ARTWORK): {
  size: [number, number];
  position: [number, number, number];
} {
  const scaleX = ROAD_ARROW_MAP_SIZE / ROAD_ARROW_ARTWORK.width;
  const scaleZ = ROAD_ARROW_MAP_SIZE / ROAD_ARROW_ARTWORK.height;

  return {
    size: [width * scaleX, height * scaleZ],
    position: [
      (left + width / 2 - ROAD_ARROW_ARTWORK.width / 2) * scaleX,
      0.002,
      ROAD_ARROW_MAP_CENTER_Z + (top + height / 2 - ROAD_ARROW_ARTWORK.height / 2) * scaleZ,
    ],
  };
}

const TRIMMED_ROAD_ARROW_PLANE = getRoadArrowPlane(ROAD_ARROW_CROP);
const ORIGINAL_ROAD_ARROW_PLANE = getRoadArrowPlane(ROAD_ARROW_ARTWORK);

class GroundTextureLoader extends THREE.TextureLoader {
  /** 화살표 요청이 실패하면 번들 원본을 사용하고, 두 요청이 실패하면 바닥만 그린다. */
  override load(
    url: string,
    onLoad?: (texture: THREE.Texture) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (error: unknown) => void,
  ): THREE.Texture {
    if (url !== ROAD_ARROW_TEXTURE_URL) {
      return super.load(url, onLoad, onProgress, onError);
    }

    return super.load(url, onLoad, onProgress, () => {
      super.load(originalRoadArrowUrl, (texture) => {
        texture.userData.isOriginalRoadArrow = true;
        onLoad?.(texture);
      }, onProgress, () => onLoad?.(new THREE.Texture()));
    });
  }
}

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
  const [floor, roadArrow] = useLoader(GroundTextureLoader, GROUND_TEXTURE_URLS);
  const floorTexture = useTextureConfiguration(floor, configureFloorTexture);
  const roadArrowPlane = roadArrow.userData.isOriginalRoadArrow === true
    ? ORIGINAL_ROAD_ARROW_PLANE
    : TRIMMED_ROAD_ARROW_PLANE;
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

     {roadArrow.image && (
       <mesh
         rotation={[-Math.PI / 2, 0, 0]}
         position={roadArrowPlane.position}
         onPointerDown={handlePointerDown}
         onPointerMove={handlePointerMove}
         onPointerUp={handlePointerUp}
       >
         <planeGeometry args={roadArrowPlane.size} />
         <meshBasicMaterial
           map={roadArrow}
           transparent={true}
           depthWrite={false}
           toneMapped={false}
           blending={THREE.NormalBlending}
           side={THREE.DoubleSide}
         />
       </mesh>
     )}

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
