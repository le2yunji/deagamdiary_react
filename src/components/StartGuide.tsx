import { preload } from "react-dom";
import { getAssetUrl } from "../utils/assetUrl";

const GUIDE_IMAGES = {
  1: getAssetUrl("/assets/images/guide1.webp"),
  2: getAssetUrl("/assets/images/guide2.webp"),
};

type StartGuideProps = {
  step: "preparing" | 1 | 2;
  onNext: () => void;
};

/** 시작 영상 중 안내 이미지를 미리 요청하고 현재 안내 한 장을 표시한다. */
export default function StartGuide({ step, onNext }: StartGuideProps) {
  if (step === "preparing") {
    preload(GUIDE_IMAGES[1], { as: "image", fetchPriority: "low" });
    preload(GUIDE_IMAGES[2], { as: "image", fetchPriority: "low" });
    return null;
  }

  return (
    <div id={`start-guide${step}`}>
      <img src={GUIDE_IMAGES[step]} alt={`시작 안내 ${step}`} />
      <button
        id={`start-guide-btn${step}`}
        type="button"
        aria-label={step === 1 ? "다음 안내 보기" : "안내 닫고 시작하기"}
        onClick={onNext}
      />
    </div>
  );
}
