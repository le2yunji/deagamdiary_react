# 시작 영상 MP4 용량 최적화

[이슈 #11](https://github.com/le2yunji/deagamdiary_react/issues/11)의 시작 영상 최적화다. 시작 화면은 WebM을 우선 재생하고, WebM을 재생할 수 없을 때 MP4를 사용한다. 기본 WebM은 1,963,274바이트이며, 아래 수치는 MP4를 받는 경우의 파일 크기다.

| MP4 | 원본 | 최적화 | 감소 |
| --- | ---: | ---: | ---: |
| 전체 크기 | 11,089,533 B | 2,077,514 B | 81.3% |

두 파일 모두 23.07초, 1920×1080, 30fps, H.264 High·AAC다. 오디오를 복사했고, 오디오 데이터 SHA-256이 원본과 일치한다. 전체 영상에서 3프레임마다 비교한 영상 품질 지표 VMAF는 평균 96.70, 최저 94.79였다. 2·7·10·18초에서 캐릭터, 배경 무늬와 제목을 원본과 나란히 확인했다.

## 브라우저 검증

로컬 Chrome 158에서 캐시를 끄고 WebM 요청을 실패시켜 MP4 대체 재생을 확인했다. 원본과 최적화본 각각에서 입장 버튼, 안내 두 단계와 3D 화면 진입이 동작했다. 최적화 빌드에서 기본 WebM으로 같은 흐름도 확인했다. 전체 앱 확인은 조건당 1회이며, 입장 타이밍은 환경 편차가 커 성능 개선 판단에 사용하지 않았다.

## 생성과 R2 게시

FFmpeg 9.0으로 원본 MP4의 비디오를 다시 인코딩하고 재생에 필요한 인덱스를 파일 앞에 배치했다. [FFmpeg 코덱 문서](https://ffmpeg.org/ffmpeg-codecs.html) · [MP4 컨테이너 문서](https://ffmpeg.org/ffmpeg-formats.html#mov_002fmp4_002f3gp)

```bash
ffmpeg -n -i start.mp4 -map 0:v:0 -map 0:a:0 \
  -c:v libx264 -preset medium -crf 19 -profile:v high -threads 3 \
  -pix_fmt yuv420p -fps_mode passthrough -c:a copy -movflags +faststart start-optimized-v1.mp4
shasum -a 256 start-optimized-v1.mp4
```

R2에 `assets/video/start-optimized-v1.mp4`로 게시한다. Content-Type은 `video/mp4`다. 검증한 파일의 SHA-256은 `bc20d341f8b951c12711dbb89b27bb1bdc238a03ca360f737c052d99d9f4720a`다. 이전 배포와 롤백은 기존 `start.mp4` 주소를 사용한다.

게시 후 파일 크기, Content-Type과 브라우저의 교차 출처 요청 허용(CORS)을 확인한다. 프리뷰에서 기본 WebM 재생을 확인한 다음, Chrome DevTools에서 `start.webm` 요청을 차단하고 새 MP4 재생과 입장 버튼을 확인한다.
