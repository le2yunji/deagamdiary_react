# 엔딩 영상 용량 최적화

[이슈 #11](https://github.com/le2yunji/deagamdiary_react/issues/11)의 영상 최적화 대상이다. 엔딩에 도달하면 WebM을 먼저 시도하고, 재생할 수 없는 경우 같은 편집본을 담은 MP4를 사용한다.

## 현재 배포 대상

두 파일 모두 `ending.webm` 원본을 사용한다. 지하철에서 두 캐릭터가 함께 등장하는 장면, 휴대폰 장면, 마지막 삽화의 순서와 길이가 같다.

| 형식 | 파일 | 해상도 · 프레임률 | 시간 | 크기 |
| --- | --- | --- | ---: | ---: |
| WebM (VP9·Opus) | `ending-optimized-v1.webm` | 1920×1080 · 29.97fps | 115.12초 | 19,065,571 B |
| MP4 (H.264·AAC) | `ending-webm-cut-v1.mp4` | 1920×1080 · 29.97fps | 115.10초 | 20,531,219 B |

다음 명령은 원본 WebM의 영상과 오디오를 MP4에서 사용할 수 있는 형식으로 인코딩한다. 편집, 속도 변경, 자르기와 음량 조정은 하지 않는다.

```bash
ffmpeg -n -threads 3 -i ending.webm -map 0:v:0 -map 0:a:0 \
  -c:v libx264 -preset fast -crf 22 -profile:v high -threads 4 \
  -pix_fmt yuv420p -fps_mode passthrough -c:a aac -b:a 192k \
  -movflags +faststart ending-webm-cut-v1.mp4
```

R2에 `assets/video/ending-webm-cut-v1.mp4`를 `video/mp4`로 올린다. 파일의 SHA-256은 `173d82440e851aebac4e74d51e9fee1347dfb98d5ea09e4701349c0fba02fb5a`다. 프리뷰에서 WebM 요청을 차단해 MP4의 재생, 장면과 길이를 확인한다.

원본 WebM과 새 MP4를 모두 끝까지 디코딩해 3,449프레임과 같은 영상 재생 시간을 확인했다. 로컬 Chrome에서는 기본 WebM 재생과 WebM 요청이 실패했을 때 새 MP4가 마지막 프레임까지 재생되는 것을 확인했다.

## 첫 최적화 기록

아래는 서로 다른 원본을 개별 최적화한 기록이다. `ending-optimized-v1.mp4`는 이전 배포용 파일이다.

| 형식 | 해상도 · 프레임률 | 원본 재생 시간 | 원본 | 최적화 | 감소 |
| --- | --- | ---: | ---: | ---: | ---: |
| WebM (VP9·Opus) | 1920×1080 · 29.97fps | 115.11초 | 38,352,651 B | 19,065,571 B | 50.3% |
| MP4 (H.264·AAC) | 1280×720 · 24fps | 86.51초 | 17,826,117 B | 6,818,270 B | 61.8% |

길이가 다른 두 원본을 각각 인코딩했다. 해상도, 프레임률, 코덱을 유지했다. WebM의 컨테이너 길이 표시는 115.12초로 0.01초 차이가 났다. 오디오를 복사하고 각 파일의 오디오 데이터 SHA-256이 원본과 같은지 확인했다.

WebM은 12·34·58·84·105·113초에서 각각 1초씩 원본과 비교했다. 영상 품질 지표 VMAF의 구간 평균은 94.09~96.19였다. MP4는 전체 영상의 네 번째 프레임마다 비교해 평균 95.89를 얻었다. 비교 화면에서 지하철 장면, 자막, 종이 배경, 마지막 삽화도 확인했다. 파일 용량은 영상 한 편 전체의 크기다.

격리된 데스크톱 Chrome에서 에스컬레이터에 도달하기 전까지 엔딩 영상 요청이 없었다. 도달 후 WebM이 재생됐고, 마지막 구간으로 이동해 끝까지 디코딩한 뒤 후일담이 표시됐다. 엔딩 컴포넌트와 전환 훅을 따로 띄워 WebM 요청을 404로 응답했을 때 MP4가 재생되고 끝까지 디코딩되는 것도 확인했다.

## 생성

아래 명령은 FFmpeg 9.0에서 실행했다. 기존 `ending.webm`과 `ending.mp4`를 입력으로 사용한다. 첫 번째 명령은 WebM 비디오를 재인코딩하고, 두 번째는 탐색 위치 정보를 파일 앞쪽에 배치한다. MP4는 재생 시작에 필요한 정보가 앞쪽에 오도록 내보낸다. [FFmpeg 코덱 문서](https://ffmpeg.org/ffmpeg-codecs.html) · [FFmpeg 컨테이너 문서](https://ffmpeg.org/ffmpeg-formats.html)

```bash
ffmpeg -n -i ending.webm -map 0:v:0 -map 0:a:0 \
  -c:v libvpx-vp9 -b:v 0 -crf 34 -deadline realtime -cpu-used 8 \
  -row-mt 1 -tile-columns 2 -threads 6 -lag-in-frames 0 \
  -pix_fmt yuv420p -fps_mode passthrough -c:a copy ending-webm-reencoded.webm

ffmpeg -n -i ending-webm-reencoded.webm -map 0:v:0 -map 0:a:0 \
  -c copy -cues_to_front 1 ending-optimized-v1.webm

ffmpeg -n -i ending.mp4 -map 0:v:0 -map 0:a:0 \
  -c:v libx264 -preset medium -crf 22 -profile:v baseline -threads 3 \
  -pix_fmt yuv420p -fps_mode passthrough -c:a copy -movflags +faststart ending-optimized-v1.mp4
```

## R2 게시

검증한 영상 두 개를 R2 버킷의 `assets/video/`에 올린다. 인벤토리의 크기·SHA-256과 일치하는 파일을 사용한다. FFmpeg 빌드나 컨테이너 메타데이터에 따라 다시 만든 파일의 해시가 달라질 수 있다.

| 객체 키 | Content-Type |
| --- | --- |
| `assets/video/ending-optimized-v1.webm` | `video/webm` |
| `assets/video/ending-optimized-v1.mp4` | `video/mp4` |

공개 주소에서 파일 응답과 CORS를 확인하고, 프리뷰에서 에스컬레이터 이후 엔딩 영상과 후일담을 확인한다. 원본 주소는 이전 배포와 롤백용이다. [Cloudflare R2 업로드 문서](https://developers.cloudflare.com/r2/objects/upload-objects/)
