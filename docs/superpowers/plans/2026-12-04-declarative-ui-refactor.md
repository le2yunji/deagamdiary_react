# 대감다이어리 UI 리팩토링 계획서

작성일 2026-12-04 · 조사 기준 `codex/refactor-start-guide`, `bbfac12`와 데스크톱의 미커밋 변경

> 당시 설계와 적용 순서를 보존한 기록이다. 시작 화면, 안내, 소리, 대사, 포스터와 엔딩은 현재 `main`에 반영돼 있다. 현재 코드 위치와 남은 작업은 [프로젝트 인수인계](../../project-handoff.md)를 확인한다.

## 목표와 설계

버튼을 눌렀을 때 React 이벤트 핸들러가 상태를 바꾸고, 화면에 무엇이 보이는지는 그 상태에서 결정한다. 시작 안내, 시작 화면, 소리 버튼, 장면 대사, 포스터, 엔딩을 플레이 순서에 맞게 하나씩 옮긴다. 각 단계가 끝날 때 해당 구간을 처음부터 끝까지 재생해 확인한다.

`AppWithStartScreen`은 실제 HTML 화면과 3D 장면을 연결한다. 컴포넌트는 화면에 필요한 값과 콜백을 속성으로 받는다. React Three Fiber(R3F)의 `Canvas` 안에서 발생한 사용자 행동이나 장면 진입은 콜백으로 전달하고, 대사·포스터 같은 HTML 화면은 `Canvas` 바깥에서 렌더링한다.

버튼의 클릭에는 `onClick`, 화면 전환에는 상태와 조건부 렌더링을 쓴다. 영상·음악의 실제 재생은 미디어 요소의 ref, 전역 키보드 구독은 정리 함수가 있는 `useEffect`를 사용한다. 플레이어 좌표, 카메라 위치, GSAP 애니메이션은 Three.js 객체와 프레임 처리 코드에서 갱신한다. [React 이벤트와 Effect](https://react.dev/learn/separating-events-from-effects) · [React ref](https://react.dev/learn/manipulating-the-dom-with-refs) · [R3F 성능 가이드](https://r3f.docs.pmnd.rs/advanced/pitfalls)

스타일은 기존 CSS를 사용한다. 전체 성능 비교는 [운영 성능 기준선](https://github.com/le2yunji/deagamdiary_react/issues/9#issuecomment-7336946338)과 같은 조건으로 마지막에 수행한다.

새 UI 컴포넌트는 처음부터 `.tsx`로 만든다. 기존 JSX 파일은 해당 기능을 수정하는 단계에서 동작을 확인한 뒤 TypeScript로 옮긴다. 첫 대상은 `AppWithStartScreen.jsx`다. `SceneContent.jsx`, `PlayerController.jsx`와 개별 3D 장면의 타입은 해당 파일의 책임을 손보는 단계에서 맞춘다. 현재 `allowJs` 설정으로 JSX와 TSX가 공존한다. [TypeScript 설정](../../../tsconfig.json#L8)

## 변경 대상과 순서

| 순서 | 컴포넌트 또는 역할 | React로 옮길 상태 | 현재 코드 위치 |
| --- | --- | --- | --- |
| 1 | `StartGuide.tsx` 연결 마무리, 확인 후 `AppWithStartScreen.tsx` 전환 | 안내 준비, 1장, 2장, 완료 | [AppWithStartScreen.jsx, 가이드 상태와 이벤트](https://github.com/le2yunji/deagamdiary_react/blob/bbfac1286a200be1af5718bcbd626e5f2027e205/src/AppWithStartScreen.jsx#L11) · [SceneContent.jsx, 카메라 복귀](../../../src/SceneContent.jsx#L62) |
| 2 | `StartScreen.tsx` 추가 | 시작 전, 영상 재생, 입장 버튼 표시, 입장 | [index.html, 시작 버튼과 영상](../../../index.html#L43) · [AppWithStartScreen.jsx, 11초 타이머](https://github.com/le2yunji/deagamdiary_react/blob/bbfac1286a200be1af5718bcbd626e5f2027e205/src/AppWithStartScreen.jsx#L104) |
| 3 | `SoundControls.tsx` 추가, 배경음악 제어 정리 | 사용자의 소리 설정과 현재 배경음악 | [index.html, 오디오와 버튼](../../../index.html#L62) · [EscalatorScene.tsx, 엔딩 음악 선택](../../../src/scenes/EscalatorScene.tsx#L95) |
| 4 | `ScenePrompt.tsx` 추가 | 현재 표시할 장면 대사 | [ScenePrompt.tsx, 자막 표시](../../../src/components/ScenePrompt.tsx) · [CafeScene.tsx, 거리 감지](../../../src/scenes/CafeScene.tsx) |
| 5 | `PosterOverlay.tsx` 추가, `AlbaPosters.tsx` 연결 | 선택한 포스터와 포스터 클릭 안내 | [AlbaPosters.tsx, 포스터 클릭](../../../src/components/AlbaPosters.tsx) · [PosterOverlay.tsx, 포스터 표시와 닫기](../../../src/components/PosterOverlay.tsx) |
| 6 | `EndingScreen.tsx` 추가 | 로딩 준비, 암전, 페이드, 후일담 | [EndingScreen.tsx, 암전과 영상](../../../src/components/EndingScreen.tsx) · [EscalatorScene.tsx, 엔딩 시작](../../../src/scenes/EscalatorScene.tsx) |

줄 번호는 조사 시점 기준이다. 파일을 편집한 뒤에는 링크 옆에 적힌 함수, 요소 ID 또는 JSX 속성으로 위치를 찾는다.

## 1. 시작 가이드 연결 마무리

**현재 상태.** `StartGuide.tsx`에는 두 WebP 이미지와 `onNext`가 들어 있다. `AppWithStartScreen.jsx`의 JSX에 `<StartGuide>`와 완료 상태 전달도 추가됐다. 지금은 `onNext={handleGuideNext}`가 아직 정의되지 않은 함수를 참조한다. 도착 처리는 가이드의 예전 HTML 요소를 찾고 있으므로 두 지점을 먼저 연결한다.

- [x] [AppWithStartScreen.jsx, `return`](https://github.com/le2yunji/deagamdiary_react/blob/bbfac1286a200be1af5718bcbd626e5f2027e205/src/AppWithStartScreen.jsx#L140)에 현재 단계에 따라 `<StartGuide>`를 그리는 조건과 `<Scene>`으로 가이드 완료 상태를 넘기는 JSX를 추가했다.

```diff
- guideCompleted={guideCompleted}
+ guideCompleted={guideStep === "completed"}
```

- [ ] [AppWithStartScreen.jsx, `handlePlayerArrived`](https://github.com/le2yunji/deagamdiary_react/blob/bbfac1286a200be1af5718bcbd626e5f2027e205/src/AppWithStartScreen.jsx#L127)에서 안내 첫 장의 DOM을 찾고 표시하던 코드를 아래로 교체한다. 카메라 잠금을 풀고 기존과 같이 2초 뒤 첫 장을 띄운다. 기존 Effect의 `clearTimeout(guideTimerRef.current)`가 이 타이머를 정리한다.

```jsx
/** 첫 목적지에 도착하면 카메라 잠금을 풀고 2초 뒤 안내를 연다. */
const handlePlayerArrived = useCallback(() => {
  setLockCamera(false);
  clearTimeout(guideTimerRef.current);
  guideTimerRef.current = setTimeout(() => setGuideStep(1), 2000);
}, []);
```

- [ ] 같은 파일에서 `handlePlayerArrived` 바로 아래에 `handleGuideNext`를 정의한다. `guideStep === 1`이면 `2`로, `guideStep === 2`이면 `"completed"`로 바꾼다. 마지막 전환에서 현재 HTML의 `#sound-on`을 표시한다. 이 소리 버튼 연결은 3단계에서 React 상태로 옮긴다.
- [ ] [AppWithStartScreen.jsx, 기존 가이드 요소 조회와 구독](https://github.com/le2yunji/deagamdiary_react/blob/bbfac1286a200be1af5718bcbd626e5f2027e205/src/AppWithStartScreen.jsx#L21)에서 `startGuide1`, `startGuide2`, `startGuideBtn1`, `startGuideBtn2`의 선언을 삭제한다. 같은 Effect에서 `if (startGuideBtn1)` 블록부터 `startGuideBtn2?.addEventListener("click", handleGuideComplete)`까지 삭제한다. 가이드 버튼 클릭은 이제 `StartGuide.tsx`의 `onClick={onNext}`에서 받는다.
- [ ] [SceneContent.jsx, `start-guide-btn2`를 찾는 Effect](../../../src/SceneContent.jsx#L62) 전체를 아래로 교체한다. 기존 코드는 컴포넌트가 처음 뜰 때 버튼을 찾지만, 새 버튼은 두 번째 장에서 렌더링된다. `guideCompleted`는 `Scene.jsx`를 통해 이미 전달된다.

```jsx
useEffect(() => {
  if (!guideCompleted || !hasArrived.current) return;
  restoreMainCamera(setCameraActive, setUseSceneCamera);
}, [guideCompleted, restoreMainCamera]);
```

- [ ] [가이드 이미지 설정](../../../config/r2-assets.json#L309)과 [R2 에셋 목록](../../../docs/assets/r2-asset-inventory.json#L619)을 `StartGuide.tsx`의 실제 WebP 참조에 맞춘다. 두 WebP 파일은 확인 시점에 HTTP 200으로 응답했다. [guide1.webp](https://pub-8f16ad22f2904f4fa68a2f18fd268daa.r2.dev/assets/images/guide1.webp) · [guide2.webp](https://pub-8f16ad22f2904f4fa68a2f18fd268daa.r2.dev/assets/images/guide2.webp) 목록의 `sourcePath`는 WebP 원본이 있는 실제 경로를 넣고, 파일 크기와 해시는 원본으로 다시 계산한다.
- [ ] **완료 기준** 새로고침 직후 `Bakery.glb` 요청 0건. 시작 영상 중 안내 이미지 준비. 감자 도착 2초 뒤 1장 표시. 다음 클릭에서 2장 표시. 마지막 클릭에서 소리 버튼 표시, 메인 카메라 복귀, `Bakery.glb` 요청 시작.

### 1-1. 가이드가 동작하면 `AppWithStartScreen.tsx`로 옮기기

- [ ] 1단계의 가이드 동작을 확인한 뒤 `src/AppWithStartScreen.jsx`의 이름을 `src/AppWithStartScreen.tsx`로 바꾼다. 아래 단계에서 `AppWithStartScreen`을 손보는 위치는 새 `.tsx` 파일이다. [`index.jsx`의 앱 import](../../../src/index.jsx#L3)는 확장자 없이 되어 있으므로 그대로 쓴다.
- [ ] `AppWithStartScreen.tsx`의 컴포넌트 선언 바로 위에 `GuideStep` 타입을 추가하고, 컴포넌트 안의 `destination`, `guideStep`, `guideTimerRef` 선언을 아래처럼 바꾼다. 기존 선언은 초기값만 넘긴다. 타입을 붙이면 의도한 안내 단계와 목적지 값을 검사할 수 있고, 타이머 ref에 타이머 ID를 저장할 수 있다. [현재 선언 위치](https://github.com/le2yunji/deagamdiary_react/blob/bbfac1286a200be1af5718bcbd626e5f2027e205/src/AppWithStartScreen.jsx#L8)

```diff
+ type GuideStep = "hidden" | "preparing" | 1 | 2 | "completed";
  // AppWithStartScreen 함수 안
- const [destination, setDestination] = useState(null);
- const [guideStep, setGuideStep] = useState("hidden");
- const guideTimerRef = useRef(null);
+ const [destination, setDestination] = useState<THREE.Vector3 | null>(null);
+ const [guideStep, setGuideStep] = useState<GuideStep>("hidden");
+ const guideTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
```

- [ ] 현재 `useEffect`에서 `start-video`, `ending-video`, `bg-audio`의 `play()`, `pause()`와 미디어 속성을 쓰는 부분은 `instanceof HTMLVideoElement` 또는 `instanceof HTMLAudioElement`로 요소를 확인한다. `getElementById`는 요소가 없을 수 있고, 찾아온 요소의 타입이 영상이나 오디오인지도 알 수 없다. `startBtn`, `soundPlayBtn`처럼 일부 화면에 없을 수 있는 버튼은 각 사용 위치에서 존재 여부를 확인한다. 참고로 [플레이어 ref가 받는 값](https://github.com/le2yunji/deagamdiary_react/blob/bbfac1286a200be1af5718bcbd626e5f2027e205/src/components/PlayerController.jsx#L44)은 `useImperativeHandle`에서 일부 속성을 넘기는 객체다. 그 형태에 맞춰 `playerRef` 타입과 `null` 초기값을 지정한다.
- [ ] **전환 완료 기준** `npm run typecheck`, `npm run lint`, `npm run build`가 통과한다. 시작 가이드 두 장, 마지막 클릭의 카메라 복귀와 빵집 모델 요청이 전환 전과 같은 시점에 일어난다.

## 2. 시작 화면을 `StartScreen.tsx`로 옮기기

- [ ] [index.html, `#start-screen-button`과 `#start-screen`](../../../index.html#L44)의 두 버튼, 영상, WebM·MP4 소스를 `src/components/StartScreen.tsx`로 옮긴다. 기존 CSS가 쓰는 요소 ID와 깜빡임 클래스는 이어서 사용한다. JSX에서 `playsinline`은 `playsInline`으로 적고, 영상 주소는 `getAssetUrl()`로 만든다. React 화면이 연결된 뒤 HTML에서 해당 두 블록을 삭제한다.
- [ ] [AppWithStartScreen.jsx, `beforeStartBtn`과 `startBtn`의 클릭 처리](https://github.com/le2yunji/deagamdiary_react/blob/bbfac1286a200be1af5718bcbd626e5f2027e205/src/AppWithStartScreen.jsx#L28)에서 `getElementById`, `addEventListener`, 버튼의 `style.display`, `classList.add("blinking")`를 JSX와 상태로 옮긴다. `StartScreen`이 시작 전 버튼과 입장 버튼의 표시, 영상 ref, 11초 타이머를 맡고 `onIntroStart`와 `onEnter`를 받는다. 부모는 `onIntroStart`에서 가이드 이미지 준비를 시작하고, `onEnter`에서 기존 목적지 `new THREE.Vector3(8, 0, -112)`와 카메라 잠금을 설정한다.
- [ ] 아래 JSX를 `StartScreen.tsx`의 입장 버튼에 적용한다. 기존 코드에서 타이머가 `startBtn.style.display = "block"`과 `startBtn.classList.add("blinking")`를 실행하던 부분은 `setCanEnter(true)`로 바꾼다. 시작 영상에는 `loop`가 있으므로 입장 버튼이 열리는 기존 기준은 11초다.

```jsx
{canEnter && (
  <button
    id="start-button"
    className="blinking"
    type="button"
    aria-label="감자 만나기"
    onClick={onEnter}
  />
)}
```

- [ ] **완료 기준** 클릭으로 시작 영상이 재생되며, 11초 뒤 입장 버튼이 한 번 나타난다. 입장할 때 영상이 멈추고 감자가 기존 위치로 이동한다. 타이머는 화면이 사라질 때 정리된다.

## 3. 소리 버튼과 배경음악을 같은 상태에 연결하기

- [ ] [index.html, `#sound-on`과 `#sound-off`](../../../index.html#L75)의 SVG와 버튼을 `src/components/SoundControls.tsx`로 옮긴다. 이 컴포넌트는 `enabled: boolean`과 `onToggle: () => void`를 받는다. 가이드가 끝난 뒤 부모가 이 컴포넌트를 렌더링하고, `enabled`에 맞는 아이콘을 그린다. [AppWithStartScreen.jsx의 두 클릭 리스너](https://github.com/le2yunji/deagamdiary_react/blob/bbfac1286a200be1af5718bcbd626e5f2027e205/src/AppWithStartScreen.jsx#L89)와 1단계에서 연결한 소리 버튼의 `style.display`를 이때 정리한다.
- [ ] [EscalatorScene.tsx, `sound-off`를 읽는 분기](../../../src/scenes/EscalatorScene.tsx#L95)에서 아래의 판단 근거를 바꾼다. 버튼 표시 여부는 UI의 결과다. 플레이어가 저장한 소리 설정을 음악 재생 판단에 쓰면, 엘리베이터가 버튼의 위치나 마크업을 알아야 할 이유가 사라진다.

```diff
- if (soundPlayBtn?.style.display === "block") {
+ if (!soundEnabled) {
```

- [ ] `soundEnabled`와 배경음악의 재생·일시 정지·곡 전환은 앱 쪽에서 한곳에 둔다. 사용하는 장면은 `Scene.jsx`와 `SceneContent.jsx`를 거쳐 필요한 값이나 콜백을 받는다. `bg-audio`, `bg-audio2`를 React의 오디오 요소로 옮길 때 [엘리베이터](../../../src/scenes/EscalatorScene.tsx#L95), [우편함](../../../src/scenes/MailScene.tsx), [카페](../../../src/scenes/CafeScene.tsx), [알바](../../../src/scenes/AlbaScene.tsx)처럼 두 ID를 읽는 장면을 검색해 함께 연결한다. 실제 재생 상태와 사용자의 소리 설정은 별개 값이다. 장면 때문에 잠깐 멈춘 배경음악은 소리 설정을 끈 상태와 구별한다.
- [ ] **완료 기준** 토글 아이콘과 재생 상태가 맞는다. 소리를 끄고 엘리베이터에 타면 엔딩 쪽 배경음악도 조용하다. 소리를 켠 상태에서는 새 곡으로 전환되고, 일반 장면이 끝나면 사용자 설정에 맞춰 재개된다.

## 4. 카페부터 장면 대사를 `ScenePrompt.tsx`로 옮기기

- [x] 8개 장면 자막을 [ScenePrompt.tsx](../../../src/components/ScenePrompt.tsx)로 옮겼다. [자막 이미지와 이름 목록](../../../src/scenePrompts.ts)의 이미지를 앱이 열릴 때 요청하고, 표시 상태에 맞춰 기존 CSS를 적용한다.
- [x] 장면마다 [useScenePrompt](../../../src/hooks/useScenePrompt.ts)로 상태가 바뀔 때만 알린다. 앱은 각 장면의 상태를 받아 `Canvas` 바깥에서 자막을 표시한다.
- [x] 빵집 자막은 가이드 완료 후 15 미만에서 보인다. 플레이어가 연출 반경에 들어가면 준비해 둔 모델로 연출하고 자막을 숨긴다.

| 장면 | 기본 표시 거리 | 거리 감지 코드 |
| --- | --- | --- |
| 카페 | 3 이상 25 미만 | [CafeScene.tsx](../../../src/scenes/CafeScene.tsx) |
| 클래스룸 | 3 이상 25 미만 | [ClassroomScene.tsx](../../../src/scenes/ClassroomScene.tsx) |
| 노머니 | 3 이상 20 미만 | [NomoneyScene.tsx](../../../src/scenes/NomoneyScene.tsx) |
| 알바 | 2 이상 15 미만 | [AlbaScene.tsx](../../../src/scenes/AlbaScene.tsx) |
| 베이커리 | 3.5 이상 15 미만 | [BakeryScene.tsx](../../../src/scenes/BakeryScene.tsx) |
| 지피티 | 3 이상 25 미만 | [ChatGPTScene.tsx](../../../src/scenes/ChatGPTScene.tsx) |
| 메일 | 1.5 이상 15 미만 | [MailScene.tsx](../../../src/scenes/MailScene.tsx) |
| 하우스 | 3.5 이상 50 미만 | [EscalatorScene.tsx](../../../src/scenes/EscalatorScene.tsx) |

- [x] `gifOverlay2`는 [NomoneyScene.tsx](../../../src/scenes/NomoneyScene.tsx)에 조회 코드만 있고 활성 HTML 요소는 없다.
- **완료 기준** 가까이 가면 자막이 보이고, 물러나거나 연출이 시작되면 사라진다. 표시 상태가 바뀌는 순간에만 앱 상태를 갱신한다. 해당 장면의 카메라·이동·배경음악 연출도 끝까지 재생한다.

## 5. 알바 포스터는 선택 상태 하나로 표시하기

- [x] 앱이 알바 포스터 선택을 관리한다. [AlbaPosters.tsx](../../../src/components/AlbaPosters.tsx)는 3D 포스터가 클릭되면 이름을 전달하고, 앱은 같은 포스터를 다시 선택하면 닫고 다른 포스터를 고르면 선택을 바꾼다.
- [x] [PosterOverlay.tsx](../../../src/components/PosterOverlay.tsx)는 클릭 안내와 선택한 이미지 한 장을 표시한다. 포스터 이미지 다섯 장은 앱이 열릴 때 요청한다. 포스터 전체가 닫기 버튼이며 Enter와 스페이스로도 닫을 수 있다.
- [x] [AlbaScene.tsx](../../../src/scenes/AlbaScene.tsx)는 선택에 따라 기존 감자 애니메이션과 소리를 재생한다. 선택을 바꾸거나 닫으면 이전 애니메이션·소리·타이머를 정리한다. 장면 시작 0.5초 뒤에 포스터를 열 수 있고, 장면 종료 시 화면과 선택을 함께 닫는다.
- **완료 기준** 각 포스터에 해당하는 이미지와 감자 반응이 맞고, 선택 전환·닫기·장면 종료 때 화면과 반응이 함께 정리된다.

## 6. 엔딩을 `EndingScreen.tsx`로 옮기기

- [x] [EndingScreen.tsx](../../../src/components/EndingScreen.tsx)가 암전, 영상, 페이드와 후일담을 렌더링한다. 에스컬레이터에 진입할 때 WebM·MP4 주소를 연결하고 영상을 준비한다.
- [x] [useEndingSequence.ts](../../../src/hooks/useEndingSequence.ts)가 기존 시간대로 단계를 전환한다. 엔딩 진입 17초 뒤 암전, 2초 뒤 재생, 재생 단계 120초 뒤 페이드아웃, 1.5초 뒤 후일담을 표시한다. 단계가 끝나면 타이머를 정리한다.
- [x] 앱은 엔딩 진입 신호에 배경음악을 전환하고 암전이 시작되면 음악을 멈춘다. 영상은 후일담을 표시할 때 멈춘다.
- **완료 기준** 처음 로드할 때 엔딩 영상 요청이 0건이다. 에스컬레이터 진입 후 영상이 요청되고 암전, 재생, 페이드아웃, 후일담이 순서대로 표시된다.

## 7. 장면 전환에 기존 영상과 자막 사용하기

- 게임에 몰입할 수 있도록 모델 준비 상태는 내부에서 관리한다. 시작 영상은 입장 가능한 시점까지 이어지고, 이동 중에는 기존 장면 자막을 사용한다. [이슈 #10](https://github.com/le2yunji/deagamdiary_react/issues/10)
- 시작 영상 버튼을 누르면 플레이어·지하철 모델을 요청한다. 영상 재생과 첫 장면 준비 뒤 빵집·교실·카페 모델 8개를 요청한다. 입장 버튼은 영상 버튼 클릭 후 11초와 첫 장면 준비를 기준으로 나타난다. 그 외 후반 장면은 접근 시 모델을 요청한다.
- 모델이 준비되면 같은 Canvas에서 셰이더 제출과 텍스처 업로드를 나눠 진행한다. 시작 화면을 떠나면 남은 GPU 준비를 중단하고, 장면에서 쓰는 다운로드는 이어 간다. [GPU 준비 후속 계획](2026-12-09-intro-gpu-warmup-followup.md)
- 장면 모델을 기다리는 동안 이동할 수 있다. 필요한 모델과 애니메이션이 모두 준비된 뒤에 각 장면의 연출을 시작한다. 모델 요청이 실패하면 해당 장면만 비우고 이동과 현재 카메라를 유지한다.
- **완료 기준** 시작 영상 도중 또는 장면 접근 시 모델 응답을 늦춰 자연스럽게 진입하는지 확인한다. 모델 오류를 재현하고 기본 카메라와 키보드 이동이 유지되는지 확인한다.

## 공통 검증

각 작업 뒤에 아래 명령을 실행한다.

```bash
npm run lint
npm run typecheck
npm run test:ci
npm run assets:check
npm run build
```

- 브라우저에서는 캐시를 끄고 해당 작업의 완료 기준을 확인한다. 화면 중복과 콘솔 오류도 확인한다.
- 시작 화면부터 엔딩까지 검증할 때는 카메라 복귀, 이동 잠금 해제, 배경음악 전환을 함께 본다. 전역 입력은 [기존 키보드 구독 코드](../../../src/hooks/useKeyboardControls.jsx#L28), 프레임마다 바뀌는 좌표는 [PlayerController.jsx의 프레임 처리](https://github.com/le2yunji/deagamdiary_react/blob/bbfac1286a200be1af5718bcbd626e5f2027e205/src/components/PlayerController.jsx#L82)를 기준으로 확인한다.
- 최종 비교에는 [운영 성능 기준선](https://github.com/le2yunji/deagamdiary_react/issues/9#issuecomment-7336946338)에 기록된 초기 로딩 시간, 초당 프레임 수, 프레임 시간, 그리기 호출 수, 메모리 기준을 사용한다. 이번 계획의 직접적인 확인 항목은 UI 전환과 상태의 일관성이다.
