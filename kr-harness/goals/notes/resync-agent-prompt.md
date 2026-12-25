# 재동기화 에이전트 공통 지시 (절 번호는 프롬프트로 받는다)

저장소 /home/claude/howtolivebetter-kr (브랜치 kr/resync-2026-12)에서 일한다. 한국어판(book-kr/)을 갱신된 중국어 원문(book/)에 맞춰 차분 반영한다.

금지: mcp__hearthbot__ 도구 사용, git commit/push/checkout/stash/add, book/·book-kr/·docs/·tools/·README.md·index.html·다른 절 파일 수정.

먼저 이 순서로 읽고 그대로 따른다.
1. kr-harness/goals/notes/resync-2026-12.md (주 지시)
2. KR-GUIDE.md (충돌하면 이것이 이긴다)
3. .claude/skills/kr-localize/SKILL.md 와 references(humanize-kr.md 문체, kr-sources.md 1차 출처)

파일 찾기: 원문은 `ls book/NN-*`, 한국어판은 `ls book-kr/NN-*`. 옛 원문 `git show fa92004:book/<원문 파일명>`. 차이 `git -c core.quotepath=off diff --word-diff=plain fa92004 2e42ee1 -- book/<원문 파일명>`. 원문의 모든 항목을 직접 대조한다.

네트워크: 셸 curl은 외부가 막혀 있다. WebSearch로 찾고 WebFetch로 연다(검색 결과로 나온 URL이 잘 열린다). 의료 근거(DOI, HR/RR/OR 수치)는 원문 그대로 옮긴다. 한국 법·기관·전화번호·가격만 한국 1차 출처로 확인한다. 숫자·URL·DOI·조문 번호를 지어내지 않는다. 확인 못 하면 절 끝 `## TODO 확인 필요`에 넣는다.

다른 절이 지금 함께 재동기화되고 있다. 다른 절의 새 항목을 가리키는 참조는 새 원문 번호를 따르되, 확인할 수 없으면 TODO에 적는다.

산출물(정확히 두 파일):
- kr-harness/chapters/NN/3-draft.md — 갱신된 절 전체, 합니다체, 공개본 형식에서 맨 위 `> **상태:` 배너 줄만 뺀 것.
- kr-harness/chapters/NN/resync-2026-12.md — 분류표, 연 출처와 확인일, TODO, 맨 아래 두 줄 `바뀜: …` 과 `S7: …`(새 항목 번호만).

마치기 전 자체 검사: `grep -c '^### ' kr-harness/chapters/NN/3-draft.md` 가 새 원문 항목 수 − kr-omit + kr-add 와 같은지. `node .claude/skills/kr-verify/scripts/kr-fit.mjs kr-harness/chapters/NN/3-draft.md` 를 돌려 새·바뀐 항목의 block을 고친다.

최종 보고(짧게): 항목 수(새 원문/초안), 새·바뀐 항목 번호, 쓴 한국 출처, 더한 TODO, 못 한 것.
