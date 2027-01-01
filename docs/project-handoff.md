# 대감다이어리 프로젝트 인수인계

이 저장소는 시작 영상과 안내를 거쳐 감자를 움직이고, 여러 3D 장면과 엔딩을 경험하는 웹 게임이다. [작업 규칙](../AGENTS.md)과 이 문서를 읽고 최신 `main`, 작업 중인 브랜치, [GitHub 이슈](https://github.com/le2yunji/deagamdiary_react/issues)와 [PR](https://github.com/le2yunji/deagamdiary_react/pulls)을 확인한다.

## 실행과 검증

`package.json`과 `.nvmrc`에 맞춰 Node.js 26을 사용한다. 현재 주요 구성은 React 19, React Three Fiber(R3F) 9, Drei 10, Three.js r175, Vite, TypeScript, GSAP다. `src/`의 앱 코드는 TypeScript를 사용한다. JSX가 있는 파일은 `.tsx`로, 나머지는 `.ts`로 관리한다. [패키지 설정](../package.json) · [TypeScript 설정](../tsconfig.json)

```bash
npm ci
npm run dev
```

개발 서버 주소는 Vite가 출력한 값을 사용한다.

바닥 화살표를 맞출 때는 개발 서버 주소 뒤에 `?topview=1`을 붙이고 가이드까지 닫는다. 지도를 위에서 내려다보는 고정 카메라가 열리고 캐릭터는 제자리에 머문다. `?topview=1`을 지우고 다시 열면 평소처럼 이동할 수 있다.

코드 변경은 아래 명령으로 확인하고, 해당 화면 흐름은 격리된 브라우저로 재현한다.

```bash
npm run lint
npm run typecheck
npm run test:ci
npm run assets:check
npm run build
```

## 코드 구조와 결정

| 영역 | 현재 위치와 동작 |
| --- | --- |
| 앱 진입과 화면 | [index.html](../index.html) → [src/index.tsx](../src/index.tsx) → [AppWithStartScreen.tsx](../src/AppWithStartScreen.tsx). 시작·가이드·소리·대사·포스터·엔딩은 React 컴포넌트에서 상태에 맞춰 표시한다. 스타일은 [index.css](../src/index.css)를 사용한다. Tailwind CSS 도입은 제외했다. |
| 첫 3D 입장 | 시작 영상 버튼을 누르면 [Scene.tsx](../src/Scene.tsx)의 Canvas가 시작된다. 입장 버튼은 클릭 후 11초가 지나고 첫 장면이 준비되면 보인다. [StartScreen.tsx](../src/components/StartScreen.tsx) |
| 모델 로딩 | 영상 재생과 첫 장면 준비가 확인되면 빵집·교실·카페 모델을 요청하고, 같은 Canvas에서 셰이더와 텍스처를 준비한다. 선택 모델 준비는 입장 조건과 분리돼 있고, 화면을 떠나면 남은 그래픽 처리 예약을 취소한다. 다른 후반 모델은 접근 시 요청한다. 진행률 UI는 제거됐다. [IntroGpuWarmup.tsx](../src/components/IntroGpuWarmup.tsx) · [warmIntroModels.ts](../src/utils/warmIntroModels.ts) |
| 장면 제어 | [SceneContent.tsx](../src/SceneContent.tsx)가 공통 카메라, 조명, 바닥과 플레이어를 구성한다. 개별 장면은 [scenes/index.tsx](../src/scenes/index.tsx)에 연결한다. [sceneControls.ts](../src/sceneControls.ts)가 카메라와 이동 제어를 공유한다. [PlayerController.tsx](../src/components/PlayerController.tsx)가 클릭·키보드 이동을 처리하고, 앱이 배경음악 전환을 관리한다. |
| 엔딩 | 에스컬레이터에 도착한 후 영상 주소를 연결한다. 기본 형식은 WebM이고, MP4가 대체 재생을 맡는다. 암전·재생·페이드·후일담은 [useEndingSequence.ts](../src/hooks/useEndingSequence.ts)의 타이머로 전환한다. [EndingScreen.tsx](../src/components/EndingScreen.tsx) |

장면 확장자를 옮긴 뒤 Vite가 예전 `.jsx` 경로를 요청해 404가 뜨면, 우선 실제 파일과 import를 확인하고 개발 서버를 재시작한 뒤 해당 화면을 다시 연다.

## 배포와 계정 이관

- Vercel은 Vite로 빌드하고 `dist`를 배포한다. 공개 R2 주소는 `VITE_ASSET_BASE_URL`에서 읽고, 코드에서 [getAssetUrl](../src/utils/assetUrl.ts)을 통해 붙인다. [vercel.json](../vercel.json) · [환경 변수 예시](../.env.example)
- 대형 모델·영상이 있는 `public/assets/`와 `src/assets/`는 Git에서 제외돼 있다. 새 클론은 R2의 공개 파일을 사용한다. 새 에셋이 필요하면 원본과 결과 파일을 보관하고 새 객체 키로 게시한 뒤 응답 코드, 크기·해시, Content-Type과 교차 출처 요청 허용(CORS)을 확인한다. 목록은 [R2 배포 설정](../config/r2-assets.json)과 [에셋 인벤토리](assets/r2-asset-inventory.json)에 있다.
- 새 계정에서 필요한 접근은 GitHub 저장소·PR, Vercel 프로젝트·프리뷰, Cloudflare R2 게시 권한이다. 계정 비밀값은 각 서비스에서 관리한다. 기존 로컬 `MEMORY.md`는 Git 밖에 있으므로 인수인계에는 이 문서와 아래 GitHub 기록을 사용한다.

## 진행 상태

2026-12-13에 `main`의 `3bdc08f`를 기준으로 확인했다. 교실 로고·빵집 텍스처, 엔딩 영상 압축, 에스컬레이터 무손실 압축은 PR #50~#53으로 반영됐다. 추가 작업은 해당 PR과 이슈를 열어 그 시점의 상태를 확인한다.

| 항목 | 남은 작업 |
| --- | --- |
| [PR #55](https://github.com/le2yunji/deagamdiary_react/pull/55) · 시작 MP4 축소 | 초안. 새 R2 객체가 200으로 응답했고 파일 크기·체크섬·CORS가 일치했다. 프리뷰에서 기본 WebM을 차단하고 MP4 재생과 입장을 확인한다. |
| [PR #56](https://github.com/le2yunji/deagamdiary_react/pull/56) · 엔딩 두 형식 내용 일치 | 초안. WebM과 같은 편집본을 사용한 `ending-webm-cut-v1.mp4`의 R2 게시 및 프리뷰 확인이 남았다. 파일은 PR 문서의 명령으로 만들 수 있으며, 이미 검증한 로컬 파일도 이관 전에 보관한다. 지하철 손잡이 기울기 수정은 별도 영상 작업으로 미완료다. |
| [이슈 #11](https://github.com/le2yunji/deagamdiary_react/issues/11) · 에셋 최적화 | 교실 캐릭터 GLB 두 개의 무손실 압축을 검토하고, 최적화 뒤 운영 첫 방문 전송량과 장면을 확인한다. |
| [이슈 #10](https://github.com/le2yunji/deagamdiary_react/issues/10) · 장면 로딩 | 최신 운영 빌드에서 가이드 종료 직후와 무거운 장면 첫 진입의 프레임 끊김을 재확인한다. 이슈의 예전 빵집 요청 시점은 당시 배포의 측정값이다. |
| [이슈 #6](https://github.com/le2yunji/deagamdiary_react/issues/6) · 장면 제어 | 공통 카메라·이동 Context는 이미 도입했다. 새 장면 추가 시 수정 범위와 전체 카메라·이동 흐름의 회귀 검증이 남았다. |

## 성능 기준선과 이전 기록

- [2026-12-30 성능 중간 보고](performance/2026-12-30-midpoint-report.md)에 초기 대비 운영 성능, 사용자 제보 6건과 후속 확인 순서를 기록했다.
- 최종 리팩토링 비교는 [2026-12-02 운영 기준선](https://github.com/le2yunji/deagamdiary_react/issues/9#issuecomment-7336946338)을 사용한다. 초기 전송량·로딩 시간, 첫 이동 구간의 FPS·프레임 시간·그리기 호출 수·JS 힙을 회차별로 기록하고 중앙값을 비교한다. 캐시, 화면 크기, 기기 픽셀 비율(해상도 배율), 진입 경로와 샘플 길이를 맞춘다.
- [선언형 UI 계획](superpowers/plans/2026-12-04-declarative-ui-refactor.md)은 작업 초기 설계와 당시 코드 위치를 보존한 기록이다. [GPU 준비 비교](superpowers/plans/2026-12-09-intro-gpu-warmup-followup.md)에는 시작 영상과 진입 프레임 사이의 선택 이유가 있다. 텍스처만 준비하는 실험은 [PR #49](https://github.com/le2yunji/deagamdiary_react/pull/49)에서 머지 없이 닫았다.
