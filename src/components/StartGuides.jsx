import { getAssetUrl } from "../utils/assetUrl";

const BUTTON_LAYOUT =
  "absolute left-1/2 z-[2] mx-auto my-0 size-[100px] -translate-x-1/2 p-[10px]";
const INITIALLY_HIDDEN = { display: "none" };

const guides = [
  {
    id: "start-guide1",
    imageUrl: getAssetUrl("/assets/images/guide1.png"),
    imageLabel: "시작 안내 1단계",
    buttonId: "start-guide-btn1",
    buttonLabel: "다음 안내",
    buttonPosition: "bottom-[8vh]",
  },
  {
    id: "start-guide2",
    imageUrl: getAssetUrl("/assets/images/guide2.png"),
    imageLabel: "시작 안내 2단계",
    buttonId: "start-guide-btn2",
    buttonLabel: "안내 닫기",
    buttonPosition: "top-[78vh]",
  },
];

/** 두 시작 안내 화면과 진행 버튼의 공통 배치를 한곳에서 정의한다. */
export default function StartGuides() {
  return guides.map((guide) => (
    <div key={guide.id} id={guide.id} style={INITIALLY_HIDDEN}>
      <img src={guide.imageUrl} alt={guide.imageLabel} />
      <button
        type="button"
        id={guide.buttonId}
        aria-label={guide.buttonLabel}
        className={["start-guide-button", BUTTON_LAYOUT, guide.buttonPosition].join(" ")}
        style={INITIALLY_HIDDEN}
      />
    </div>
  ));
}
