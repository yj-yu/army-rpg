export const quotes=[
  {
    "npc": "rookie",
    "id": "boot",
    "ko": "군화 끈을 다 묶었다. 이제 반대쪽이 풀렸다.",
    "en": "My boots are finally tied. The other one just came undone."
  },
  {
    "npc": "rookie",
    "id": "weekend",
    "ko": "오늘 토요일인 줄 알았는데 달력만 토요일이었다.",
    "en": "I thought it was Saturday. Only the calendar got the day off."
  },
  {
    "npc": "senior",
    "id": "calendar",
    "ko": "전역 날짜는 줄어드는데 벽시계가 협조를 안 한다.",
    "en": "My discharge countdown shrinks, but the wall clock won't cooperate."
  },
  {
    "npc": "senior",
    "id": "dream",
    "ko": "꿈에서까지 점호를 했다. 꿈속의 나는 이미 전역했는데.",
    "en": "I attended roll call in a dream. Dream-me had already left the army."
  },
  {
    "npc": "shop",
    "id": "microwave",
    "ko": "전자레인지 1분 남았다는데 왜 시계는 3분째 그대로지?",
    "en": "One minute on the microwave, apparently the longest minute in history."
  },
  {
    "npc": "shop",
    "id": "stock",
    "ko": "냉동 하나 남았네. 소문이 나면 순식간에 전설이 된다.",
    "en": "One frozen snack left. As soon as word gets out, it'll become legend."
  },
  {
    "npc": "cook",
    "id": "burger",
    "ko": "군대리아 조합은 각자 다르지만 잼의 행방은 모두가 안다.",
    "en": "Everyone builds a different burger, but we all know where the jam went."
  },
  {
    "npc": "cook",
    "id": "tray",
    "ko": "식판을 닦았더니 식판에 비친 내가 더 피곤해 보인다.",
    "en": "I polished my tray. My reflection looks even more tired."
  },
  {
    "npc": "clerk",
    "id": "final",
    "ko": "최종.hwp, 최종_진짜.hwp, 최종_진짜_수정.hwp. 이제 시작이다.",
    "en": "Final, Final-really, Final-really-revised. Now the work begins."
  },
  {
    "npc": "clerk",
    "id": "printer",
    "ko": "프린터에 종이를 넣었더니 종이가 없다는 보고가 왔다.",
    "en": "I loaded paper. The printer officially reports that it has no paper."
  },
  {
    "npc": "coach",
    "id": "ball",
    "ko": "축구는 친선 경기인데 공만 진심으로 탈영하려고 한다.",
    "en": "It's a friendly match. Only the ball is seriously trying to escape."
  },
  {
    "npc": "coach",
    "id": "finish",
    "ko": "마지막 한 바퀴라더니 마지막이라는 말에도 복수형이 있더라.",
    "en": "One last lap, they said. Apparently 'last' has a plural."
  },
  {
    "npc": "caretaker",
    "id": "weed",
    "ko": "어제 뽑은 잡초가 오늘 친구를 데려왔다.",
    "en": "Yesterday's weeds brought friends today."
  },
  {
    "npc": "caretaker",
    "id": "snow",
    "ko": "제설 끝! 하늘이 그 말을 들었는지 다시 내린다.",
    "en": "Snow cleared! The sky must have heard us; here it comes again."
  },
  {
    "npc": "cat",
    "id": "rank",
    "ko": "짬타이거: 계급보다 햇볕 좋은 자리가 먼저다.",
    "en": "Camp cat: a sunny spot outranks everything."
  },
  {
    "npc": "cat",
    "id": "inspection",
    "ko": "짬타이거는 새로 갠 모포를 자기 검수용 침대로 지정했다.",
    "en": "The cat appointed the freshly folded blanket as its inspection bed."
  }
];
export const puzzles=[
  {
    "id": "blanket",
    "ko": "모포 각의 세계",
    "en": "The blanket angle",
    "intro": [
      "모포를 반듯하게 정리하자. 마지막에 고양이도 승인할까?",
      "Fold the blanket neatly. Will the cat approve?"
    ],
    "steps": [
      [
        "spread",
        "펼치기",
        "Spread"
      ],
      [
        "align",
        "모서리 맞추기",
        "Align edges"
      ],
      [
        "fold",
        "접기",
        "Fold"
      ]
    ],
    "win": [
      "각 잡았다! 짬타이거가 바로 위에 눕는다.",
      "Perfect fold! The cat immediately lies on it."
    ]
  },
  {
    "id": "microwave",
    "ko": "PX 냉동식품 기다리기",
    "en": "PX microwave time",
    "intro": [
      "냉동 간식을 기다리는 짧은 생활 퍼즐. 실제 조리 안내는 아니다.",
      "A fictional waiting puzzle, not cooking instructions."
    ],
    "steps": [
      [
        "queue",
        "순서 기다리기",
        "Wait your turn"
      ],
      [
        "heat",
        "게임 속 데우기",
        "Warm in game"
      ],
      [
        "share",
        "동기와 나누기",
        "Share"
      ]
    ],
    "win": [
      "띵! 기다린 시간만큼 맛있다. 동기가 한 입 달라고 한다.",
      "Ding! Worth the wait. Your buddy asks for a bite."
    ]
  },
  {
    "id": "paperwork",
    "ko": "최종_진짜_수정",
    "en": "Final-really-revised",
    "intro": [
      "가상의 축제 신청서가 또 돌아왔다. 오타를 수정해서 제출하자.",
      "A fictional festival form has returned. Fix the typo and submit it."
    ],
    "steps": [
      [
        "edit",
        "오타 수정",
        "Fix typo"
      ],
      [
        "review",
        "미리 보기",
        "Preview"
      ],
      [
        "submit",
        "제출",
        "Submit"
      ]
    ],
    "win": [
      "최종 파일 완성! 이번엔 파일명에 정말 최종을 붙였다.",
      "Final file complete! This time the filename REALLY says final."
    ]
  }
];
export function createMemes(quotes,puzzles,saved){
 const q=new Map(quotes.map(v=>[v.id,v])),p=new Map(puzzles.map(v=>[v.id,v]));
 const seen=new Set(Array.isArray(saved?.seen)?saved.seen.filter(id=>q.has(id)):[]),done=new Set(Array.isArray(saved?.done)?saved.done.filter(id=>p.has(id)):[]);
 let enabled=saved?.enabled!==false,active=null,index=0,offset={};
 return {snapshot:()=>({v:1,enabled,seen:[...seen],done:[...done]}),setEnabled(v){enabled=!!v},talk(npc){if(!enabled)return null;const list=quotes.filter(v=>v.npc===npc);if(!list.length)return null;const n=list.find(v=>!seen.has(v.id))||list[(offset[npc]||0)%list.length];offset[npc]=(offset[npc]||0)+1;seen.add(n.id);return n},start(id){if(!p.has(id))return false;active=id;index=0;return true},cancel(){active=null;index=0},progress(){return {active,index}},pick(id){if(!active)return "inactive";const v=p.get(active);if(v.steps[index][0]!==id){index=0;return "retry"}index++;if(index<v.steps.length)return "next";done.add(active);active=null;index=0;return "complete"}};
}
