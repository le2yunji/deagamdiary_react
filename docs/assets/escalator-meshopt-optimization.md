# 에스컬레이터 모델 Meshopt 압축

[이슈 #11](https://github.com/le2yunji/deagamdiary_react/issues/11)의 모델 용량 최적화다. 기존 `escalator.glb`는 7.66MB이며 내장 이미지는 약 0.36MB다. 모델 형태·인덱스·애니메이션 등 바이너리 구간 286개를 Meshopt로 무손실 압축했다. 복원한 전체 448개 구간의 바이트와 메시·재질·애니메이션 설정이 원본과 일치한다. [Meshopt 사양](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Vendor/EXT_meshopt_compression/README.md)

| 항목 | 원본 | Meshopt 압축 |
| --- | ---: | ---: |
| GLB 파일 | 7,660,500 B | 4,641,568 B |
| 접근부터 모델을 처음 그림 | 7.40초 | 4.68초 |
| GLB 요청부터 수신 완료 | 6.61초 | 4.43초 |
| 접근부터 첫 그림 · 전송 제한 없음 | 371ms | 368ms |

캐시를 끈 데스크톱 Chrome 158.0.8127.109의 같은 에스컬레이터 장면과 카메라에서 비교했다. 각 회차에서 플레이어를 `[43.5, 0.3, 118]`로 옮기고 모델이 카메라에 처음 그려질 때까지 잰다. 모델 요청에만 지연 700ms, 전송률 1.5MB/s를 적용했다. 제한을 켠 값은 각 조건 3회 중앙값이며, 제한을 끈 보조 측정은 각 1회다.

전체 앱에서도 원본과 압축본 모두 접근 전에 모델을 요청하지 않았고, 도착 후 카메라가 바뀌고 두 캐릭터가 움직였다. `Scene` 클립의 길이 7초, 106개 트랙, 재생 속도 0.3배가 일치했다. 최종 모델 경로로도 클립이 재생되는 것을 확인했다. 운영·모바일에서의 시간과 장면이 열린 뒤의 FPS는 별도 측정 대상이다.

## 생성과 R2 게시

저장소의 Node 버전과 고정된 Meshopt 인코더를 사용한다. 생성 도구는 원본 SHA-256을 확인하고, 압축한 구간을 풀었을 때 원본과 바이트가 다르면 실패한다.

```bash
node scripts/pack-escalator-meshopt.mjs ./escalator.glb ./escalator-meshopt-v1.glb
shasum -a 256 ./escalator-meshopt-v1.glb
```

검증한 결과는 4,641,568바이트이며 SHA-256은 `55683cab1e317a06a20c2ffc0a0ea7da51061b6d846b3d27e2a1cbcfb4949834`다. R2의 `assets/models/escalator-meshopt-v1.glb`에 게시한다. 기존 `escalator.glb`는 이전 배포와 롤백에 사용한다. 게시 후 공개 응답을 확인하고 Vercel 프리뷰에서 에스컬레이터 카메라와 캐릭터 연출을 확인한다.
