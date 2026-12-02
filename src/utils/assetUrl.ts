/**
 * 에셋 경로에 배포 환경의 외부 스토리지 기본 주소를 붙인다.
 * 기본 주소가 비어 있으면 현재 사이트의 루트 기준 경로를 반환한다.
 */
export const getAssetUrl = (
  path: string,
  baseUrl: string | undefined = import.meta.env.VITE_ASSET_BASE_URL,
) => {
  const normalizedPath = `/${path.replace(/^\/+/, "")}`;

  if (!baseUrl) {
    return normalizedPath;
  }

  return `${baseUrl.replace(/\/+$/, "")}${normalizedPath}`;
};
