# 에너지와 지속가능 경영의 기초

서울대학교 산업공학과 26학번 김예준이 만든 개인 복습 사이트입니다. 에너지 시장, 기후변화협약, 탄소시장, 지속가능경영 등 **10개 주제의 50문항**을 풀고, **200개 선지**의 해설을 확인할 수 있습니다. [학습 사이트 열기](https://fundamentals-of-energy-and-sustainable-management.vercel.app/)

## 문제 풀기

1. **학습 주제**에서 복습할 단원을 고르세요. **전체 문제 섞기**를 누르면 단원 구분 없이 50문제가 무작위로 나옵니다.
2. 선지를 누르거나 숫자 키 `1`~`4`로 답하세요. 맞히면 다음 카드로 넘어가고, 틀리면 고른 선지의 해설이 열립니다.
3. **오답노트**에서 틀린 문제를 다시 풀어 보세요. 복습할 문제만 모아 풀거나, 이미 다시 맞힌 문제를 찾아볼 수 있습니다. **처음부터 다시 풀기**는 현재 선택한 문제 묶음의 진도를 초기화합니다.

## 정답 근거 확인하기

**해설과 정답 근거 보기**는 답을 고르기 전에도 열 수 있습니다. 강의를 인용한 문장에는 주제 번호, 강의자료 제목, PDF 쪽수가 표시됩니다. **자료 출처**를 펼치면 해당 문항에 쓰인 파일명이나 참고 링크를 확인할 수 있습니다. ‘예상 정답’은 퀴즈 해설집의 판단이며, ‘판단 보류’로 표시된 선지를 고르면 오답 수에서 제외합니다.

풀이 기록과 오답노트는 현재 브라우저에 저장됩니다. 기록 관리 화면에서 JSON 파일로 내려받거나 삭제할 수 있습니다. [학습 기록 관리](https://fundamentals-of-energy-and-sustainable-management.vercel.app/guide.html#records) / [개인정보처리방침](https://fundamentals-of-energy-and-sustainable-management.vercel.app/privacy.html)

## 디자인

[Campus 디자인 키트 9afb670](https://github.com/sprakids/campus-design-kit/tree/9afb670d8cfebda87a3c18a8009913ec59b8c3a7)의 CSS, JavaScript, 글꼴을 이 저장소의 `campus-ui/`에 함께 배포합니다. 학습 모드와 주제 목록은 이동하는 리퀴드 글래스를 사용하고, 답안 카드는 포인터 위치에서 물결이 퍼집니다. 휴대전화에서는 학습 주제를 눌러 같은 목록을 펼칩니다. 기기에서 동작 줄이기를 켜면 정적인 선택 표시를 사용합니다. 테마와 학습 기록은 기존 브라우저 저장 키를 그대로 사용합니다.

## 로컬에서 실행하기

Git과 Python 3가 설치된 환경에서 다음 명령을 실행하세요. HTML, CSS, JavaScript로 구성된 정적 사이트이므로 Python 기본 웹 서버로 실행할 수 있습니다.

```sh
git clone https://github.com/sprakids/fundamentals-of-energy-and-sustainable-management.git
cd fundamentals-of-energy-and-sustainable-management
python -m http.server 8000 --bind 127.0.0.1
```

브라우저에서 [로컬 학습 사이트](http://127.0.0.1:8000/)를 여세요. 서버는 터미널에서 `Ctrl+C`로 종료합니다. 문제, 선지별 해설, 정답 근거와 출처는 [questions.json](questions.json)에 있습니다.

## 자료와 문의

사용자 제공 퀴즈, 해설집과 강의자료를 바탕으로 구성했습니다. 자료와 로고의 권리는 각 권리자에게 있습니다. [자료 출처와 글꼴 이용 조건](https://fundamentals-of-energy-and-sustainable-management.vercel.app/guide.html#sources)

정답이나 해설에 오류가 있으면 **주제 번호, 문항 번호, 수정할 부분**을 적어 운영자에게 알려 주세요. [sprakids@snu.ac.kr](mailto:sprakids@snu.ac.kr)
