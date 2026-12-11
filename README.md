# Parabola Shooter — 적분법의 정확도가 명중을 바꾸는가

바람과 공기저항이 있는 맵에서 각도·속도를 정해 목표물을 맞히는 브라우저 슈팅 게임입니다.
궤적은 오일러·반암시적 오일러·RK4 세 가지 수치 적분법으로 계산하며, 게임 안에서 적분법과 dt를 바꿔
"같은 샷이 적분법에 따라 맞기도 하고 빗나가기도 하는" 현상을 직접 보여 줍니다.
같은 코드로 6가지 정량 실험을 돌려 해석해·기준해와 비교합니다.

- 과목: EE370 소프트웨어랩 (2026-2학기) Term Project
- GitHub: https://github.com/yejun0715/parabola-shooter

## 연계 강의

| 강의 | 강의에서 한 것 | 이 프로젝트에서 새로 한 것 |
| --- | --- | --- |
| 3강 적분 (핵심) | 등가속도 낙하를 중점합으로 적분, 해석해(490 m)와 비교, dt·float 오차 | 항력·바람이 있어 해석해가 없는 운동을 연립 ODE로 세우고 Euler / Semi-implicit Euler / RK4로 적분, 오차 차수 검증 |
| 3강 미분 | 전진·중앙 차분, "How to hit? v0? θ?" | 착지 오차 e(θ)를 중앙차분으로 미분 → 뉴턴법(+이분법)으로 명중 각도를 찾는 컴퓨터 상대 |
| 3강 성능 | SNR(dB), 성능 = 정확도 / 계산 시간 | 세 적분법의 궤적 SNR vs 계산 시간 비교, float32 vs float64 반올림 오차 |
| 4-2강 LSM | 최소제곱 직선 맞춤 | log-log 오차 그래프의 기울기(오차 차수)를 최소제곱으로 추정 |
| 5강 랜덤 | 난수, 가우시안 분포 | 스테이지마다 바람을 Box–Muller 가우시안으로 생성, 시드 고정으로 실험 재현 |
| 12~14강 Git·바이브 코딩 | Git, fork, AI 코딩 | 기능 단위 커밋, AI 도구 활용(아래 기록) |

## 개발 환경

| 항목 | 버전 |
| --- | --- |
| OS (개발·테스트) | Ubuntu 24.04 (Linux) / 게임은 Windows·macOS 브라우저에서도 동작 |
| 게임 | JavaScript (ES2020 모듈) + HTML5 Canvas, Chrome 158에서 확인 |
| 실험 | Node.js 22 (20 이상 필요), 외부 패키지 없음 |
| 그래프 | Python 3.13 + matplotlib 3.11 (`requirements.txt`) |

물리 모델과 적분기는 외부 라이브러리 없이 직접 구현했습니다.

## 실행 방법

```bash
git clone https://github.com/yejun0715/parabola-shooter
cd parabola-shooter

# 1) 게임 실행: index.html을 더블클릭해 브라우저로 열면 바로 실행됩니다 (서버 불필요)
#    서버로 열고 싶다면: python serve.py → http://localhost:8000

# 2) 단위 테스트 (11개)
npm test

# 3) 실험 6종 실행 → results/csv/*.csv, results/summary.json (약 20초)
npm run experiments

# 4) 그래프 생성 → results/*.png
pip install -r requirements.txt
npm run plot
```

`npm run build`가 `src/`의 ES 모듈을 하나로 묶어(`dist/game.bundle.js`) index.html 안에 직접 넣습니다. 그래서 index.html 한 파일만으로 파일로 열어도, 어떤 서버로 열어도 동작합니다. `src/`를 고친 뒤에는 `npm run build`를 다시 실행해야 하며, `npm test`가 index.html의 코드가 최신인지 검사합니다. 스크립트 오류가 나면 화면 아래 안내 칸에 오류 내용이 표시됩니다.

실험 설정(시드, dt 목록, 샷 수 등)은 `data/experiment_config.json`에서 바꿀 수 있습니다.

### 게임 조작

- 각도·속도 슬라이더 또는 ←→(각도), ↑↓(속도), Space(발사)
- 적분법·dt를 바꿔 쏘면 점선(기준해: RK4, dt = 10⁻⁴ s)과 비교해 착지 오차와 판정 차이를 보여 줍니다
- "컴퓨터 차례": 선택한 적분법으로 명중 각도를 계산해 쏩니다
- 주소창 끝에 `?seed=1`을 붙이면 같은 스테이지가 재현됩니다 (발표 데모: seed 1, Euler dt 0.1 s, 26°, 32 m/s)

## 폴더 구조

```
index.html                 게임 페이지 (스타일·게임 코드 포함, 단독 실행)
dist/game.bundle.js        src/를 묶은 게임 코드 (npm run build로 생성, index.html에 인라인)
serve.py                   선택용 로컬 서버 (MIME 타입 고정)
src/core/                  물리·적분·판정·탐색 (게임과 실험이 공유)
  constants.js             물리 상수, 게임 범위
  physics.js               운동 방정식, 해석해
  integrators.js           Euler / Semi-implicit Euler / RK4, float32 래퍼
  simulate.js              궤적 시뮬레이션, Hermite 보간 착지점, 명중 판정
  solver.js                중앙차분 + 뉴턴법 명중 각도 탐색
  random.js                시드 난수, Box–Muller 가우시안
src/game/                  Canvas 렌더러, UI
src/build/bundle.js        번들 생성기
src/experiments/           실험 스크립트 (Node)
src/plot/plot_results.py   그래프 생성
tests/                     단위 테스트
data/experiment_config.json 실험 입력 설정
results/                   CSV, 그래프, 실행 화면 캡처, summary.json
slides/                    발표자료.pdf (원본 slides.html)
video/script.txt           발표 대본
```

## 결과 요약

모든 수치는 `results/summary.json`과 `results/csv/`에서 확인할 수 있습니다 (시드 42).

| 계획서 성공 기준 | 결과 | 판정 |
| --- | --- | --- |
| 항력 0일 때 RK4(dt = 0.01 s) 착지거리 상대오차 10⁻⁶ 이하 | 4.1 × 10⁻¹⁵ (해석해 90.44 m) | 달성 |
| 오차 차수: Euler 1 ± 0.1, RK4 4 ± 0.3 | Euler 1.00, Semi-implicit 1.00, RK4 4.02 | 달성 |
| RK4 dt = 0.02 s에서 판정 불일치 0% | 0% (1,000샷 모두 기준해와 같은 판정) | 달성 |
| 컴퓨터 상대 100 스테이지 중 95% 이상 명중, 평균 반복 10회 이하 | 98% (2개는 최대 속도로도 닿지 않음), 평균 3.7회 | 달성 |
| 40 dB를 얻는 계산 시간 비교 | RK4는 가장 큰 dt(0.1 s)에서 이미 149 dB | 아래 분석 |

| 그래프 | 내용 |
| --- | --- |
| `results/analytic_range_error.png` | 항력 0: 해석해 대비 착지 오차. RK4는 반올림 수준(10⁻¹¹ m 이하) |
| `results/order_of_accuracy.png` | 항력+바람: t = 2 s 위치 오차의 log-log 기울기 1 vs 4 |
| `results/hit_judgment_mismatch.png` | dt별 명중 판정이 기준해와 달라지는 비율 |
| `results/computer_player_hit_rate.png` | 컴퓨터 상대가 어떤 적분법으로 조준했느냐에 따른 실제 명중률 |
| `results/snr_vs_time.png` | 궤적 SNR(dB) vs 계산 시간 |
| `results/float32_vs_float64.png` | float32는 dt가 작을수록 오히려 오차가 커짐 |
| `results/screenshot_game_*.png` | 게임 실행 화면 (Euler dt = 0.2 s 플레이어 샷, RK4 컴퓨터 샷) |

### 분석

- **판정이 바뀐다**: Euler는 dt = 0.02 s(게임 기본값)에서도 1,000샷 중 5.5%의 판정이 기준해와 다르고, dt = 0.1 s에서는 28.6%가 다릅니다. RK4는 dt = 0.2 s에서도 0%입니다.
- **조준이 틀어진다**: 컴퓨터가 Euler dt = 0.1 s로 계산한 각도는 "자기 계산"으로는 명중이지만 실제(기준해)로는 40%만 맞습니다. 같은 Euler라도 dt = 0.02 s면 98%로 RK4와 같습니다. 평균 착지 오차(0.19 m)가 목표 반경(1.5 m)보다 충분히 작기 때문입니다.
- **반암시적 오일러가 더 나쁘다**: 에너지 보존 문제에 강한 방법이지만, 이 문제(항력으로 에너지가 빠져나가는 짧은 비행)에서는 오차 상수가 오히려 커서 판정 불일치가 Euler보다 많았습니다. "더 안정적인 방법 = 더 정확한 방법"은 아니라는 실패 사례입니다.
- **성능**: 같은 dt에서 RK4의 계산 시간은 Euler의 약 2~4배지만, 같은 정확도를 얻는 데 필요한 dt가 훨씬 커서 정확도/시간 기준으로 RK4가 압도적입니다.
- **float32 한계**: 강의 Example 2처럼 float32에서는 dt를 줄일수록 스텝 수가 늘어 반올림 오차가 누적되어, Euler float32는 dt ≈ 4 × 10⁻⁴ s 이하에서 오히려 오차가 커집니다. RK4 float32는 처음부터 반올림 오차가 지배합니다.
- **한계와 개선 방향**: 공기 밀도·항력계수를 상수로 가정했고, 공의 회전(마그누스 힘)과 고도에 따른 바람 변화는 넣지 않았습니다. 적응형 dt(RK45)를 넣으면 같은 정확도를 더 적은 스텝으로 얻을 수 있습니다.

## AI 활용 내역

| 도구 | 용도 | 검증 방법 |
| --- | --- | --- |
| Claude (Claude Code) | 주제 기획 정리, 프로젝트 구조 설계, 코드 초안(물리·적분기·UI·실험·그래프), README 초안 | 적분기는 항력 0 해석해와 비교(RK4 상대오차 10⁻¹⁵), 오차 차수가 이론값(1, 4)과 일치하는지 확인, 단위 테스트 11개, 브라우저에서 직접 플레이하며 동작 확인 |

AI가 작성한 코드는 모두 직접 읽고 설명할 수 있도록 확인했으며, 수정한 내용은 커밋 이력에 남아 있습니다.

## 참고 자료

- 소프트웨어랩 강의자료 3강(Integration and differentiation), 4-2강(Least Square Method), 5강(Random processing), 12~14강(Git, Fork·바이브 코딩)
- W. H. Press et al., *Numerical Recipes*, 3rd ed., Cambridge University Press, Ch. 17 (Integration of ODEs)
- NASA Glenn Research Center, "The Drag Equation" — 공기 밀도 1.225 kg/m³, 구의 항력계수 0.47
- Wikipedia, "Runge–Kutta methods", "Semi-implicit Euler method", "Box–Muller transform"
- MDN Web Docs, "Canvas API"
- Mulberry32 PRNG (Tommy Ettinger, public domain)
