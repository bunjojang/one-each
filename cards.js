// 카드 데이터. me = 내가 가질 때, foe = 도깨비에게 줄 때.
// f 는 도깨비 쪽 수치 보정(전부 더해진다). 내 쪽 효과는 game.js 에서 has('id') 로 처리한다.
const TIERS = { silver: '은', gold: '금', prism: '오색' };
// 라운드별 등급 확률 [은, 금, 오색]
const TIER_ODDS = [[60,35,5],[50,40,10],[40,45,15],[30,50,20],[25,50,25],[20,45,35],[10,45,45]];
const CARDS = [
  // 은
  { id:'dashcut', tier:'silver', name:'질풍참', me:'대시로 지나간 적에게 피해 15', foe:'적 이동 속도 +20%', f:{spd:.2} },
  { id:'plunge', tier:'silver', name:'내려찍기', me:'공중에서 S+칼: 내리꽂아 피해 16, 착지하면 양옆 충격파 피해 18', foe:'적이 밀려나는 거리 -50%', f:{heavy:.5} },
  { id:'cloud', tier:'silver', name:'구름신', me:'공중 점프 1회 → 2회, 공중에서 뛸 때마다 발밑에 피해 12', foe:'방마다 도깨비불 +1마리', f:{wisp:1} },
  { id:'ember', tier:'silver', name:'불씨 부적', me:'부적에 맞은 적이 4초 동안 0.5초마다 피해 4', foe:'적의 탄과 충격파 속도 +30%', f:{shot:.3} },
  { id:'reflect', tier:'silver', name:'되받아치기', me:'칼로 탄을 치면 되돌아가 피해 24 (패링처럼 때를 맞출 필요 없음)', foe:'도깨비불의 탄 1발 → 2발, 장승과 대장도 탄 +2발', f:{multi:1} },
  { id:'bundle', tier:'silver', name:'부적 묶음', me:'부적 최대 3장 → 5장, 1장을 쓰면 2발이 나감 (한 발 피해 16)', foe:'적이 몰려올 때마다 깨비 +1마리 (방마다 3번, 대장 방은 1번)', f:{count:1} },
  { id:'blood', tier:'silver', name:'피 냄새', me:'적을 쓰러뜨릴 때마다 체력 +3', foe:'적 체력 +20%', f:{hp:.2} },
  { id:'back', tier:'silver', name:'뒤통수', me:'등 뒤에서 벤 칼 피해 2배', foe:'적의 공격 준비 시간 -20%', f:{wind:.2} },
  { id:'sky', tier:'silver', name:'하늘걸음', me:'공중에서 칼을 쓰는 동안 안 떨어지고, 공중 칼 피해 +40%', foe:'적이 주는 피해 +20%', f:{dmg:.2} },
  // 금
  { id:'fourth', tier:'gold', name:'네 번째 칼', me:'3연타가 4연타로: 4타 피해 20, 적을 뚫는 검기 피해 22', foe:'적이 주는 피해 +30%', f:{dmg:.3} },
  { id:'shadow', tier:'gold', name:'그림자 분신', me:'대시를 시작한 자리에 분신이 남아 0.55초 뒤 양옆에 피해 18', foe:'적이 죽을 때 30% 확률로 도깨비불 1마리가 나옴', f:{split:.3} },
  { id:'chain', tier:'gold', name:'번개 부적', me:'부적이 맞으면 가까운 적 최대 3명에게 번개 피해 12', foe:'적이 죽은 자리가 0.9초 뒤 폭발, 피해 14', f:{boom:1} },
  { id:'parry', tier:'gold', name:'칼막기', me:'패링 판정 0.22초 → 0.32초, 성공하면 주변 적에게 피해 30, 신명 +6 → +12', foe:'적마다 첫 타격 1번을 무효로 함', f:{shield:1} },
  { id:'twodash', tier:'gold', name:'연속 질주', me:'연달아 쓰는 대시 1번 → 2번', foe:'적 이동 속도 +35%', f:{spd:.35} },
  { id:'frost', tier:'gold', name:'서릿길', me:'대시한 길이 3.5초 동안 얼고, 그 위의 적은 속도 -50%', foe:'내 대시 재사용 0.62초 → 0.81초', f:{dash:.3} },
  { id:'execute', tier:'gold', name:'목 베기', me:'칼에 맞고 체력이 25% 아래로 남는 적은 바로 쓰러짐 (대장은 10%)', foe:'체력이 40% 아래인 적은 이동과 공격이 35% 빨라짐', f:{rage:1} },
  { id:'orbit', tier:'gold', name:'맴도는 부적', me:'부적 3장이 몸 주위를 돌며 피해 8 (같은 적은 0.5초마다)', foe:'적이 매초 최대 체력의 3% 회복 (대장은 0.45%)', f:{regen:.03} },
  // 오색
  { id:'mirror', tier:'prism', name:'쌍칼잡이', me:'칼이 앞뒤로 함께 나가고 칼 피해 +25%', foe:'방마다 우두머리 깨비 +1마리 (체력 2.3배, 피해 1.3배)', f:{elite:1} },
  { id:'timecut', tier:'prism', name:'찰나', me:'대시로 공격을 피하면 1.5초 동안 적 속도 -85% (2.5초마다)', foe:'적 체력 +45%', f:{hp:.45} },
  { id:'storm', tier:'prism', name:'벼락 칼', me:'칼이 5번 맞을 때마다 보이는 모든 적에게 벼락 피해 20', foe:'4초마다 내 자리에 벼락 피해 14 (0.95초 전에 표시)', f:{bolt:1} },
  { id:'debt', tier:'prism', name:'저승 외상', me:'쓰러져도 한 판에 1번, 체력 50%로 일어남', foe:'적이 죽을 때 25% 확률로 1번, 체력 50%로 되살아남', f:{revive:.25} },
  { id:'glass', tier:'prism', name:'벼린 목숨', me:'최대 체력 100 → 50, 주는 피해 2배', foe:'적이 주는 피해 +50%, 적 체력 -15%', f:{dmg:.5,hp:-.15} },
  { id:'cloak', tier:'prism', name:'도깨비감투', me:'대시 뒤 1.5초 투명: 적이 새 공격을 못 하고, 첫 칼 피해 3배', foe:'멀리 있는 적은 13%만 비쳐 보임 (공격할 때는 다 보임)', f:{veil:1} },
];
const cardById = Object.fromEntries(CARDS.map(c => [c.id, c]));
