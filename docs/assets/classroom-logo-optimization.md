# 교실 GamSoong 텍스처 최적화

[이슈 #11](https://github.com/le2yunji/deagamdiary_react/issues/11)의 첫 대상은 교실 모델 안의 투명 로고 이미지다. 기존 교실 GLB는 그대로 보관한다. 새 배포는 별도 R2 객체 키로 2048×2048 로고가 들어 있는 GLB를 읽는다.

| 항목 | 원본 | 최적화 |
| --- | ---: | ---: |
| GamSoong 크기 | 9000×9000 | 2048×2048 |
| GamSoong PNG | 430,585 B | 99,854 B |
| 교실 GLB | 9,458,452 B | 9,127,708 B |
| 로컬 첫 방문의 GLB 전송량 | 9,458,661 B | 9,127,917 B |
| 로고를 GPU에 올리는 호출 | 1,605.3ms | 93.1ms |
| 시작 영상 최대 프레임 표시 간격 | 1,617ms | 933ms |
| 시작 영상 누락 프레임 수 | 17 | 5 |
| 입장 버튼 표시 | 11,005ms | 11,003ms |

로컬 데스크톱 Chrome 158.0.8127.109에서 캐시를 끄고 1280×800 화면으로 비교했다. 동일한 빌드에서 로고 해상도만 바꿔 각 조건을 3회 측정했다. 시간과 프레임 수는 회차별 중앙값이다. 파일 전송량은 교실 GLB 한 요청의 전송량이다. 운영과 모바일 실기기 성능은 배포 후 측정한다.

원본과 결과 GLB에서 로고 이외의 이미지 다섯 장, Meshopt 압축 데이터, 애니메이션·재질 설정이 같은지 대조했다. [GLB 형식 사양](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#glb-file-format-specification)

원본과 최종 빌드에서 같은 교실 카메라 위치의 화면을 비교했다. 축소본에서도 연단 로고의 색, 형태, 투명 배경이 보인다. 최종 빌드는 새 URL로 GLB를 받아 교실 발표를 시작했고, 발표가 끝난 뒤 이동 조작으로 돌아왔다.

## R2 게시

기존 프로젝트의 Node 버전으로 GLB를 만든다. 원본은 기존 R2 객체에서 내려받거나 보관 중인 파일을 사용한다. 스크립트는 원본의 SHA-256을 확인하고, 결과가 이미 있는 경로에는 쓰지 않는다.

```bash
node scripts/pack-classroom-logo.mjs ./Classroomscene-draco.glb ./Classroomscene-draco-logo-2048.glb
shasum -a 256 ./Classroomscene-draco-logo-2048.glb
```

결과가 인벤토리의 9,127,708바이트와 SHA-256 `d124665755a41c599d92f9d2aa1b1eddc4222c78f438d664fdb9ca0d3fb75bd6`에 일치하면 새 객체를 생성한다. R2 쓰기 권한이 있는 환경에서 실행한다. [R2 조건부 쓰기 문서](https://developers.cloudflare.com/r2/api/s3/conditional-operations/)

```bash
aws s3api put-object \
  --endpoint-url "$R2_ENDPOINT_URL" \
  --region auto \
  --bucket "${R2_BUCKET_NAME:-i-am-talking-potato}" \
  --key assets/models/Classroomscene-draco-logo-2048.glb \
  --body ./Classroomscene-draco-logo-2048.glb \
  --content-type model/gltf-binary \
  --cache-control 'public, max-age=31536000, immutable' \
  --if-none-match '*'
```

공개 주소에서 200, 응답 크기, Content-Type과 Vercel 프리뷰의 CORS 헤더를 확인한다. 프리뷰에서 새 GLB를 받아 교실 발표가 시작되는 것을 확인한 뒤 병합한다.
