import { preload } from "react-dom";
import { albaPosters, type AlbaPosterName } from "../albaPosters";
import { getAssetUrl } from "../utils/assetUrl";

const POSTER_HINT_URL = getAssetUrl("/assets/images/click_poster.webp");

type PosterOverlayProps = {
  showHint: boolean;
  selectedPoster: AlbaPosterName | null;
  onClose: () => void;
};

/** 클릭 안내와 선택한 포스터를 표시하고 화면 전체를 닫기 버튼으로 제공한다. */
export default function PosterOverlay({
  showHint,
  selectedPoster,
  onClose,
}: PosterOverlayProps) {
  for (const { src } of albaPosters) {
    preload(src, { as: "image" });
  }

  const poster = albaPosters.find(({ name }) => name === selectedPoster);

  return (
    <>
      <div className="poster" style={{ display: showHint ? "block" : "none" }}>
        <img src={POSTER_HINT_URL} alt="포스터 클릭 안내" />
      </div>
      {poster && (
        <button
          className="alba-poster"
          type="button"
          aria-label={`${poster.alt} 닫기`}
          autoFocus
          onClick={onClose}
          onKeyDown={(event) => {
            if (event.key === " ") event.stopPropagation();
          }}
        >
          <img src={poster.src} alt={poster.alt} />
        </button>
      )}
    </>
  );
}
