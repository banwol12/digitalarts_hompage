/* 미리보기(local) 모드의 시연 자료 — 이 브라우저에 회원이 하나도 없을 때 한 번 채운다 (siteGlobals.js 의 seed, 표시는 pf-seeded).
   이름과 회사는 한눈에 지어낸 것임을 알 수 있게 (하나 · 두리 · 세이 …, '(예시) …'). 시연 계정은 <이름>@demo.local, 비밀번호는 모두 demo.
   조교 화면은 admin@ 으로 시작하는 아무 이메일로 들어간다 (portfolioApi.js 의 local) */

/* 명단의 열쇠: 학번은 소문자 영숫자만, 이름은 NFC 로 맞추고 빈칸을 없앤다 (schema.sql 의 private.roster_key 와 같은 규칙).
   미리보기는 이 브라우저 안에서만 맞춰 보면 되므로 sha256 대신 가벼운 해시를 쓴다 */
export function rosterKey(no, name) {
  const s = String(no || '').toLowerCase().replace(/[^a-z0-9]/g, '') + '|' + String(name || '').normalize('NFC').replace(/\s+/g, '');
  let a = 0x811c9dc5, b = 0x9e3779b9;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b) + a | 0; }
  return ('0000000' + (a >>> 0).toString(16)).slice(-8) + ('0000000' + (b >>> 0).toString(16)).slice(-8);
}

const id = (n) => '00000000-0000-4000-8000-' + ('00000000000' + n).slice(-12);
const SITE = 'https://example.com/';

/* 사람: n 이 곧 id. 6 · 7 은 확인 대기, 8 은 교수·조교 (받은 건의를 교수진 자리에서 보려고 — 포트폴리오는 기본이 비공개) */
const PEOPLE = [
  { n: 1, key: 'hana', name: '김하나', kind: 'student', no: '2412345', headline: '빛과 공간으로 이야기를 만듭니다', fields: ['설치', '인터랙션'],
    bio: '관객이 지나간 자리에 무엇이 남는지에 관심이 있습니다.\n센서와 조명으로 공간을 다루는 작업을 합니다.', links: [{ label: 'Instagram', url: SITE + 'hana' }] },
  { n: 2, key: 'duri', name: '이두리', kind: 'student', no: '2412346', roles: ['council'], headline: '매핑과 게임을 오갑니다', fields: ['매핑', '게임', '프로그래밍'],
    bio: '화면 밖으로 나온 영상과 손으로 만지는 놀이를 만듭니다.', links: [{ label: 'GitHub', url: SITE + 'duri' }, { label: 'Vimeo', url: SITE + 'duri-reel' }] },
  { n: 3, key: 'sei', name: '박세이', kind: 'student', no: '2312347', open: false, headline: '느린 그림을 그립니다', fields: ['애니메이션', '사운드'],
    bio: '손그림 애니메이션과 소리를 함께 만듭니다.' },
  { n: 4, key: 'nemo', name: '최네모', kind: 'alumni', year: '2023', org: '(예시) 스튜디오 가나다', mail: 'nemo@example.com', headline: '전시 공간의 인터랙션을 설계합니다', fields: ['설치', '하드웨어'],
    bio: '졸업한 뒤 전시 제작 스튜디오에서 일하고 있습니다.\n재학생과 함께할 일이 있으면 알려 주세요.', links: [{ label: 'Portfolio', url: SITE + 'nemo' }] },
  { n: 5, key: 'daseot', name: '정다섯', kind: 'alumni', year: '2022', headline: '프리랜서 애니메이터', fields: ['애니메이션'], bio: '단편 애니메이션을 만들고 있습니다.' },
  { n: 6, key: 'yeoseot', name: '강여섯', kind: 'alumni', year: '2021', wait: true, note: '2021년에 졸업했습니다. 졸업 작품을 올리고 싶습니다.' },
  { n: 7, key: 'ilgop', name: '조일곱', kind: 'student', no: '2512999', wait: true, note: '편입해서 명단에 아직 없습니다.' },
  { n: 8, key: 'yeodeol', name: '윤여덟', kind: 'faculty', headline: '디지털아트전공 교수', bio: '' }
];

/* 작품: [주인, 제목, 분야, 연도, 비율, 도구, 한 줄 소개, 설명, 규격, 전시, 만든 사람들 [사람 n 또는 이름, 맡은 역할]]. 그림은 비워 둔다 (portfolio.js 가 픽셀 자리표시를 그린다) */
const WORKS = [
  [1, '빛이 머무는 자리', 'installation', '2026', '16:10', ['TouchDesigner', 'Kinect', 'Arduino'], '사람이 머문 자리에 빛이 잠시 남는 방.',
    ['관객이 지나간 길을 천장의 조명이 따라가며 천천히 사라집니다.', '센서 값으로 빛의 세기와 머무는 시간을 정했습니다.'], '가변 설치, LED 바 24개', '(예시) 2026 졸업전시',
    [[1, '기획 · 연출'], [2, '인터랙션 프로그래밍'], [3, '사운드 디자인']]],
  [2, '접히는 도시', 'mapping', '2026', '16:9', ['After Effects', 'MadMapper', 'Blender'], '종이로 접은 도시 위에 하루의 빛을 입힌다.',
    ['종이 모형을 3D 로 옮긴 뒤 아침부터 밤까지의 빛을 영상으로 만들어 비췄습니다.'], '종이 모형 1200 × 800 mm, 프로젝터 2대', '(예시) 디지털아트페스티벌',
    [[2, '프로젝션 매핑 · 영상'], [1, '3D 모델링']]],
  [3, '느린 파도', 'animation', '2025', '16:9', ['Blender', 'Premiere Pro'], '밀려왔다 돌아가는 것들을 오래 바라본다.',
    ['한 장면을 길게 두고 물결만 움직이게 했습니다.'], '단채널 영상, 3분', '', [[3, '연출 · 애니메이션']]],
  [1, '기억 장치', 'vfx', '2026', '3:2', ['Nuke', 'Houdini'], '오래된 가족 영상에 지금의 방을 겹친다.',
    ['옛 영상의 인물을 떼어 내 지금의 공간에 다시 놓았습니다.'], '단채널 영상, 2분', '', [[1, '합성 · 컬러']]],
  [2, '골목 탐험대', 'game', '2025', '4:5', ['Unity', 'Aseprite'], '동네 골목을 걸으며 숨은 가게를 찾는 게임.',
    ['실제 골목을 걸으며 모은 사진을 바탕으로 지도를 만들었습니다.', '한 판은 십 분쯤 걸립니다.'], 'PC 게임', '(예시) 게임 전시회',
    [[2, '게임 디자인 · 프로그래밍'], [3, '캐릭터 · 배경 아트'], ['오아홉', '음악']]],
  [4, '숨 쉬는 벽', 'installation', '2023', '1:1', ['Arduino', 'Processing'], '가까이 가면 천천히 부풀었다 가라앉는 벽.',
    ['천 뒤에 놓은 팬과 거리 센서로 벽이 숨을 쉬는 것처럼 움직이게 했습니다.'], '천, 팬 12개, 2400 × 2400 mm', '(예시) 2023 졸업전시',
    [[4, '기획 · 제작'], [5, '하드웨어 · 센서']]],
  [5, '한낮의 꿈', 'animation', '2022', '16:10', ['TVPaint'], '낮잠에서 깨기 직전의 몇 초.', ['손으로 그린 그림 이천 장으로 만들었습니다.'], '단채널 영상, 4분', '', [[5, '연출']]]
];

export function demoData(t0) {
  const ago = (days) => new Date((t0 || Date.now()) - days * 864e5).toISOString();
  const who = {}; PEOPLE.forEach((p) => { who[p.n] = p; });
  const users = [], members = [], profiles = [];
  PEOPLE.forEach((p) => {
    const on = !p.wait, at = ago(on ? 60 - p.n : p.n - 5), mail = p.key + '@demo.local';
    users.push({ id: id(p.n), email: mail, password: 'demo', confirmed_at: at, created_at: at });
    members.push({ id: id(p.n), kind: p.kind, status: on ? 'active' : 'pending', name: p.name, student_no: p.no || null, grad_year: p.year || null, note: p.note || null, roles: p.roles || [],
      how: !on ? null : p.kind === 'student' ? 'roster' : 'staff', reason: null, email: mail, decided_by: null, decided_at: on ? at : null, created_at: at, updated_at: at });
    profiles.push({ id: id(p.n), handle: on ? p.key : 'udemo0000' + p.n, name: p.name, kind: p.kind, live: on, published: p.kind !== 'faculty', headline: p.headline || '', bio: p.bio || '', org: p.org || '',
      fields: p.fields || [], links: p.links || [], avatar: null, open: p.open !== false, email: p.mail || null, created_at: at, updated_at: at });
  });
  const works = WORKS.map((w, i) => {
    const credits = w[10].map((c) => ({ name: typeof c[0] === 'number' ? who[c[0]].name : c[0], role: c[1], id: typeof c[0] === 'number' ? id(c[0]) : null })), at = ago(40 - i * 4);
    return { id: id(101 + i), sort: 0, slug: 'w-demo000' + (i + 1), title: w[1], student: credits.map((c) => c.name).join(' · '), category: w[2], zone: who[w[0]].kind === 'alumni' ? 'alumni' : 'current', year: w[3], tools: w[5],
      statement: w[6], paragraphs: w[7], dimensions: w[8] || null, exhibition: w[9] || null, ratio: w[4], image: '', video: '', video_url: null, published: true, status: 'approved',
      owner: id(w[0]), credits, submitter_email: null, submitter_note: null, created_at: at, updated_at: at };
  });
  const msg = (n, to, from, m) => ({ id: id(200 + n), to_id: id(to), from_id: from ? id(from) : null, proof: null, status: 'ok', read_at: null, ...m });
  return {
    'pf-users': users, 'pf-members': members, 'pf-profiles': profiles, 'pf-works': works,
    'pf-messages': [
      msg(1, 1, 0, { name: '한열', org: '(예시) 미디어랩 라마바', job: '아트 디렉터', email: 'yeol@example.com', proof: SITE + 'medialab', purpose: 'hire', work: 'w-demo0001', role: '기획 · 연출', created_at: ago(1),
        body: '졸업전시에서 작품을 보았습니다.\n저희 팀에서 여름 인턴을 찾고 있어 이야기를 나누고 싶습니다. 편한 때에 답장 부탁드립니다.' }),
      msg(2, 1, 4, { name: '최네모', org: '(예시) 스튜디오 가나다', job: '졸업생', email: 'nemo@demo.local', purpose: 'collab', work: 'w-demo0002', role: '3D 모델링', created_at: ago(5), read_at: ago(4),
        body: '다음 달 전시에 들어갈 모형 작업을 함께할 사람을 찾고 있습니다. 관심이 있으면 알려 주세요.' }),
      msg(3, 2, 0, { name: '임열하나', org: '(예시) 갤러리 사아자', job: '큐레이터', email: 'yeolhana@example.com', purpose: 'show', work: 'w-demo0002', role: '프로젝션 매핑 · 영상', created_at: ago(0.2), status: 'pending',
        body: '가을 기획전에 작품을 초대하고 싶습니다. 설치 조건을 여쭙니다.' })
    ],
    'pf-suggestions': [
      { id: id(301), author: id(1), to_whom: 'council', title: '실습실 야간 개방', body: '졸업전시를 준비하는 동안에는 실습실을 밤 10시까지 열어 주시면 좋겠습니다.', anonymous: false, status: 'new', reply: null, replied_at: null, created_at: ago(2) },
      { id: id(302), author: id(3), to_whom: 'faculty', title: '장비 대여 기간', body: '프로젝터를 빌릴 수 있는 기간이 사흘이라 설치 작품을 시험하기에 짧습니다. 일주일로 늘릴 수 있을지 여쭙니다.', anonymous: true, status: 'answered',
        reply: '다음 학기부터 설치 수업을 듣는 학생은 일주일까지 빌릴 수 있게 하겠습니다.', replied_at: ago(6), created_at: ago(9) }
    ],
    /* 명단: 앞의 셋은 시연 계정이 이미 쓴 줄, 뒤의 셋은 가입을 해 볼 때 쓰는 줄 (2512001 시험하나 …) */
    'pf-roster': [[1, '2412345', '김하나'], [2, '2412346', '이두리'], [3, '2312347', '박세이'], [0, '2512001', '시험하나'], [0, '2512002', '시험두리'], [0, '2512003', '시험세이']]
      .map((r) => ({ hash: rosterKey(r[1], r[2]), used_by: r[0] ? id(r[0]) : null, created_at: ago(70) })),
    'pf-site': { join: { auto: ['roster'], domains: ['student.seoularts.ac.kr'], review: false, screen: false } }
  };
}
