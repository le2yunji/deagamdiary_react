import type { AlbaPosterName } from "../albaPosters";
import type { SceneMusicProps } from "../sceneControls";
import AlbaScene from "./AlbaScene";
import BakeryScene from "./BakeryScene";
import CafeScene from "./CafeScene";
import ChatGPTScene from "./ChatGPTScene";
import ClassroomScene from "./ClassroomScene";
import EscalatorScene from "./EscalatorScene";
import MailScene from "./MailScene";
import MetroScene from "./MetroScene";
import NomoneyScene from "./NomoneyScene";

type StoryScenesProps = SceneMusicProps & {
  guideCompleted: boolean;
  albaPostersActive: boolean;
  selectedAlbaPoster: AlbaPosterName | null;
  onSelectAlbaPoster: (name: AlbaPosterName) => void;
  onAlbaPostersActiveChange: (active: boolean) => void;
  onEndingStart: () => void;
};

/** 스토리 장면을 기존 순서대로 구성하고 각 장면에 필요한 앱 상태와 콜백을 전달한다. */
export default function StoryScenes({
  playerRef,
  onPromptVisibilityChange,
  onBackgroundMusicChange,
  guideCompleted,
  albaPostersActive,
  selectedAlbaPoster,
  onSelectAlbaPoster,
  onAlbaPostersActiveChange,
  onEndingStart,
}: StoryScenesProps) {
  const interaction = { playerRef, onPromptVisibilityChange };
  const sceneMusicProps = { ...interaction, onBackgroundMusicChange };

  return (
    <>
      <MetroScene
        playerRef={playerRef}
        onBackgroundMusicChange={onBackgroundMusicChange}
      />
      <CafeScene {...sceneMusicProps} />
      <ClassroomScene {...sceneMusicProps} />
      <NomoneyScene {...sceneMusicProps} />
      <AlbaScene
        {...sceneMusicProps}
        postersActive={albaPostersActive}
        selectedPoster={selectedAlbaPoster}
        onSelectPoster={onSelectAlbaPoster}
        onPostersActiveChange={onAlbaPostersActiveChange}
      />
      <BakeryScene {...sceneMusicProps} guideCompleted={guideCompleted} />
      <ChatGPTScene {...sceneMusicProps} />
      <MailScene {...sceneMusicProps} />
      <EscalatorScene {...interaction} onEndingStart={onEndingStart} />
    </>
  );
}
