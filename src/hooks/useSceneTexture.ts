import { useTexture } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { SRGBColorSpace, type Texture } from 'three';

/** 이미지 한 장을 불러와 장면에 필요한 설정을 적용한다. */
export function useConfiguredTexture(url: string, configure: (texture: Texture) => void) {
  const source = useTexture(url);
  return useTextureConfiguration(source, configure);
}

/** 이미 로드한 텍스처를 복제해 공유 캐시를 건드리지 않고, 복제본은 사용이 끝나면 해제한다. */
export function useTextureConfiguration(source: Texture, configure: (texture: Texture) => void) {
  const texture = useMemo(() => {
    const configured = source.clone();
    configure(configured);
    configured.needsUpdate = true;
    return configured;
  }, [source, configure]);

  useEffect(() => () => texture.dispose(), [texture]);

  return texture;
}

/** 이동 지점 표시가 기존 색과 방향으로 보이도록 설정한다. */
function configureSpotTexture(texture: Texture) {
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 16;
  texture.flipY = false;
}

/** 이동 지점 이미지들을 같은 텍스처 설정으로 표시한다. */
export function useSpotTexture(url: string) {
  return useConfiguredTexture(url, configureSpotTexture);
}
